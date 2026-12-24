/// <reference types="vitest/config" />
import { writeFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import { PROBE_BOOTSTRAP } from './src/dev/probe/bootstrap.ts';
import { buildId } from './scripts/build-id.mjs';
import { atLoadScript } from './src/buildId.ts';

/**
 * Dev-only save endpoint for the config editors (the archetype editor in I4;
 * the layout editor inherits it in M5). The editors POST a formatted JSON
 * document to `/__save-config` and this writes it straight to the matching file
 * under `config/`, closing the copy-paste loop the dev-tooling ask was about.
 *
 * `apply: 'serve'` keeps it strictly on the dev server — it never runs during
 * `vite build`, so nothing ships in `dist/`. The write target is constrained to
 * a small ALLOWLIST of config filenames, and the resolved path is re-checked to
 * stay inside `config/` before any write — so a stray/hostile request can't
 * write elsewhere on a developer's machine. Validation that the *content* is a
 * well-formed archetype/layout config is the editor's job (it runs the real zod
 * schema client-side and disables Save when invalid); the server only guards the
 * destination + JSON-parseability.
 */
const SAVABLE_CONFIG_FILES = new Set([
  'units.json',
  'layouts.json',
  'sectors.json',
  'encounters.json',
  'abilities.json',
  'rewards.json', // 48e — the reward-table editor (the first economy-cluster file here)
  'packets.json', // 49g — the packet editor
  'prices.json', // 50f — the price editor (the port price book)
  'characters.json', // 63f — the character editor (the starting-character catalog)
  'events.json', // 74h — the event editor (the event catalog)
  'camps.json', // 75a — the camp catalog (its editor lands at 75i)
]);

function configSavePlugin(): Plugin {
  return {
    name: 'asciibattler-config-save',
    apply: 'serve',
    configureServer(server) {
      const configDir = join(server.config.root, 'config');
      server.middlewares.use(
        '/__save-config',
        (req: IncomingMessage, res: ServerResponse) => {
          const fail = (code: number, error: string): void => {
            res.statusCode = code;
            res.setHeader('content-type', 'application/json');
            res.end(JSON.stringify({ ok: false, error }));
          };
          if (req.method !== 'POST') {
            fail(405, 'POST only');
            return;
          }
          let body = '';
          req.on('data', (chunk) => {
            body += String(chunk);
          });
          req.on('end', () => {
            void (async () => {
              try {
                const { file, content } = JSON.parse(body) as {
                  file?: unknown;
                  content?: unknown;
                };
                if (typeof file !== 'string' || !SAVABLE_CONFIG_FILES.has(file)) {
                  fail(400, `file must be one of: ${[...SAVABLE_CONFIG_FILES].join(', ')}`);
                  return;
                }
                if (typeof content !== 'string') {
                  fail(400, 'content must be a string');
                  return;
                }
                // Defense in depth on top of the allowlist: confirm the resolved
                // path stays inside config/ before touching disk.
                const target = join(configDir, file);
                if (!target.startsWith(configDir + sep)) {
                  fail(400, 'resolved path escapes config/');
                  return;
                }
                JSON.parse(content); // reject a malformed document before writing
                await writeFile(target, content.endsWith('\n') ? content : `${content}\n`, 'utf8');
                res.statusCode = 200;
                res.setHeader('content-type', 'application/json');
                res.end(JSON.stringify({ ok: true, file }));
              } catch (err) {
                fail(400, err instanceof Error ? err.message : String(err));
              }
            })();
          });
        },
      );
    },
  };
}

/**
 * 112a — the probe kit's stand-in, inline at the top of the page on the dev
 * server only (`apply: 'serve'`; no build carries it, the recorder's
 * development-mode build included). It lets a pane session's first
 * `await __probe.ready()` wait while a fresh server holds the modules
 * (src/dev/probe/bootstrap.ts).
 */
function probeBootstrap(): Plugin {
  return {
    name: 'asciibattler-probe-bootstrap',
    apply: 'serve',
    transformIndexHtml(html) {
      return { html, tags: [{ tag: 'script', children: PROBE_BOOTSTRAP, injectTo: 'head-prepend' }] };
    },
  };
}

/**
 * 113f-post — the dev server's build ID, stamped at each page load. The
 * `define` below is computed once, when the server starts, and a dev server
 * outlives commits and edits, so its constant goes stale. This asks git again
 * for every HTML page served (two calls, about 90 ms) and sets the answer on
 * the page ahead of its modules; src/buildId.ts reads it first.
 * `apply: 'serve'`, so no build carries it.
 */
function buildIdAtLoad(): Plugin {
  return {
    name: 'asciibattler-build-id-at-load',
    apply: 'serve',
    transformIndexHtml(html) {
      const id = buildId({ cwd: process.cwd(), live: true });
      return { html, tags: [{ tag: 'script', children: atLoadScript(id), injectTo: 'head-prepend' }] };
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: [configSavePlugin(), probeBootstrap(), buildIdAtLoad()],
  // 113a — the build's ID, read through src/buildId.ts. A build bakes the
  // commit it was made from; the dev server and Vitest (`serve`) outlive
  // commits and edits, so theirs is marked live (scripts/build-id.mjs). On a
  // dev server's page the stamp above is read before this constant; Vitest
  // serves no page, so its ID stays the one its run started on.
  define: {
    __BUILD_ID__: JSON.stringify(buildId({ cwd: process.cwd(), live: command === 'serve' })),
  },
  // Relative asset paths in the built index.html / CSS so the same dist/
  // works under any subpath (GitHub Pages project sites, file://, etc.)
  // without needing a per-deploy `base` value.
  base: './',
  build: {
    // R3 — three.js is the bulk of the bundle. Split it into its own vendor
    // chunk (a long-cached file that app redeploys don't bust) and lift the
    // warning ceiling above three's minified size, so the build stays quiet
    // while still flagging genuine future app-code bloat.
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // Function form (the record form trips Vite's overload typing): route
        // everything under the `three` package into one vendor chunk.
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
          return undefined;
        },
      },
    },
  },
  server: {
    open: false,
    // The watcher sets up a watch per file at startup (fs.watch, a few ms
    // each on Windows), and the first stylesheet waits for it. The fuzz and
    // measurement output (about 33,000 files) made a cold dev server's first
    // page take 46 s; ignored, 0.4 s (WORKLOG §112, "The dev server's cold
    // start"). The gitignored scratch/ (about 9,000 files of agents'
    // probes and logs) is skipped for the same reason. Nothing the page
    // serves comes from these, and a fetch of a file there still works;
    // only a reload on change is lost.
    watch: {
      ignored: ['**/output/**', '**/tests/fuzz/output/**', '**/scratch/**'],
    },
  },
  test: {
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    // Fuzz harness lives under tests/fuzz/ — opt-in via `npm run fuzz`
    // (CLI) or `npm run fuzz:smoke` (a small vitest run that asserts
    // the harness still runs). Default `npm test` skips it to keep
    // pre-commit fast.
    exclude: ['node_modules/**', 'dist/**', 'tests/fuzz/**'],
    // Sim/core/run code is pure logic — no DOM needed. Render code is not
    // tested here (visual verification handles that).
    environment: 'node',
    // 73a — shared-worker module registry. Isolation was costing ~140s/run
    // re-importing the zod config graph per file (measured 2026-08-05: ~19s
    // of actual test CPU under 162s wall). Files still run ONE AT A TIME per
    // worker, so the standing discipline — mutate module state in
    // beforeAll/restore in afterAll (STATUS_DEFS / ALL_UNIT_DEFS / HEALTH:
    // the only five mutating files, all restoring) — is exactly the contract
    // this setting relies on. A NEW test that mutates module-level state
    // MUST restore it, or it leaks into workermates. Verified at the flip:
    // double run + shuffled file order + exact-count match (WORKLOG §73).
    isolate: false,
    // Holds each file to that for what `src/config` exports.
    setupFiles: ['tests/catalogs.setup.ts'],
    // Vitest gives a test 5 s. Beside the whole suite, one that spawns
    // processes, walks the tree or plays a run takes several times what it
    // takes alone, and passed that limit again and again with nothing
    // wrong. The cost of 30 s is that a hung test takes that long to say
    // so. A test that needs more carries its own limit, and so does one
    // that has to trip sooner.
    testTimeout: 30_000,
  },
}));
