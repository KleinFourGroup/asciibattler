#!/usr/bin/env bash
# 85g5-post — the sanctioned overnight box driver (the v2 queue shape,
# promoted from the 83c/83d/83e/83f queue-file drivers, the 84d stand-down
# watcher, and the 85f/85g5 v2 scratch drivers).
#
# One cohort, one box, one HEAD: create the box → for each queue line,
# launch → short-poll → artifact-verified fetch → next → destroy the box.
# Any anomaly HOLDs (box kept, loud exit) instead of standing down — no
# cohort bills past its last fetch, and no fetch is trusted without its
# artifacts (the gotcha-#126 ghost-driver class: a driver's logged exit
# code can record a REFUSAL as success; the `fetched →` line + exit-code
# sentinel + a non-empty artifact are the only completion signals).
#
# Mechanized guards (previously remembered, now enforced):
#   - push-before-launch: refuses a dirty tree, or a HEAD origin/main does
#     not hold, up front (the 68f lesson — the box checks out the local
#     HEAD from GitHub at launch). A HEAD behind main's tip is a cohort at an
#     older commit: run this script by its path from a detached worktree at
#     that commit; it calls its sibling scripts from its own directory.
#   - ONE HEAD PER COHORT: re-checks HEAD + tree before EVERY launch and
#     refuses on a flip, instead of silently rerunning the rest of the
#     queue at the new HEAD. No commits, no doc edits, until the last
#     launch has fired.
#
# Usage:
#   scripts/box-drive.sh <queue-file> [--poll=900] [--est-hours=N] [--artifact=<file>] [--carry=<file>] [--resume=<abox-name>] [--plan]
#   scripts/box-drive.sh [flags] -- <fuzz args…>       # single-batch shorthand
#
#   Queue file: one batch per line = its fuzz args; blank lines and
#   #-comments are skipped. Each fetched batch must hold a non-empty
#   artifact for stand-down to proceed: by default the batch's own, so a
#   queue may mix kinds (a `--search` line writes best-strategy.json, a
#   `lab …` line lab.tgz, every other line summary.csv); --artifact=<file> names one file for
#   every batch instead. --plan prints each batch with the artifact its
#   fetch will check, and exits before the pre-flight and the box.
#   --carry=<file> hands one local file to every launch (box-batch.sh says
#   where it lands); like HEAD, it is one per cohort, so a change to its
#   bytes mid-queue holds.
#   --est-hours arms the 68h in-flight hatch: past 2× the estimate the
#   driver flags loudly every poll (still polling — killing is a human
#   call, and determinism makes a restart free).
#   --resume=<abox-name> takes the live box a dead driver left, in place of
#   creating one: run it with the same queue, flags and HEAD, from the same
#   folder. Each batch on the box is matched to its queue line by its args,
#   in launch order; a line fetched here already is skipped, a finished one
#   fetched, a running one waited for (before anything launches), and the
#   rest launched on that box, which is destroyed when the queue drains. A
#   box batch at another HEAD or with another carry, a failed one, or one
#   with no exit code on a box that runs no batch holds before anything
#   acts. With --plan it prints each line's part and exits.
set -uo pipefail

# The sibling scripts, from this script's own directory rather than the
# working tree's, which may be a worktree at an older commit.
SCRIPTS=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
POLL=900
EST_HOURS=""
ARTIFACT=""
CARRY=""
RESUME=""
PLAN=""
QUEUE_FILE=""
INLINE_ARGS=""

usage() {
  sed -n '/^# Usage:/,/^set -uo/p' "$0" | sed '$d' | sed 's/^# \{0,1\}//'
  exit 1
}

while [ $# -gt 0 ]; do
  case "$1" in
    --poll=*) POLL=${1#--poll=} ;;
    --est-hours=*) EST_HOURS=${1#--est-hours=} ;;
    --artifact=*) ARTIFACT=${1#--artifact=} ;;
    --carry=*) CARRY=${1#--carry=} ;;
    --resume=?*) RESUME=${1#--resume=} ;;
    --plan) PLAN=1 ;;
    --)
      shift
      [ $# -ge 1 ] || usage
      INLINE_ARGS=$(printf '%s ' "$@")
      break
      ;;
    -*) usage ;;
    *)
      [ -z "$QUEUE_FILE" ] || usage
      QUEUE_FILE=$1
      ;;
  esac
  shift
done

# Exactly one source of batches: a queue file XOR inline args.
if [ -n "$INLINE_ARGS" ]; then
  [ -z "$QUEUE_FILE" ] || usage
elif [ -z "$QUEUE_FILE" ]; then
  usage
elif [ ! -f "$QUEUE_FILE" ]; then
  echo "no such queue file: $QUEUE_FILE" >&2
  exit 1
fi

# The stand-down destroys the box it resumed on, so only a measurement box.
case "$RESUME" in
  "" | abox-*) ;;
  *)
    echo "--resume takes an abox-* server name, not '$RESUME'" >&2
    exit 1
    ;;
esac

ts() { date -u +%FT%TZ; }

# The queue, as an array of arg-lines.
QUEUE=()
if [ -n "$INLINE_ARGS" ]; then
  QUEUE=("$INLINE_ARGS")
else
  while IFS= read -r line; do
    line="${line%%#*}"
    [ -n "${line//[[:space:]]/}" ] && QUEUE+=("$line")
  done < "$QUEUE_FILE"
  if [ ${#QUEUE[@]} -eq 0 ]; then
    echo "queue file $QUEUE_FILE holds no batches" >&2
    exit 1
  fi
fi

# The artifact a batch's fetch must find: --artifact for every batch when
# given, else the batch's own (a search writes best-strategy.json and no
# summary.csv, tests/fuzz/commands/search.ts; a line that begins with `lab`
# runs the fight lab, box-batch.sh).
artifact_for() {
  if [ -n "$ARTIFACT" ]; then
    echo "$ARTIFACT"
    return
  fi
  case " $1 " in
    " lab "*) echo lab.tgz ;;
    *" --search "*) echo best-strategy.json ;;
    *) echo summary.csv ;;
  esac
}

CARRY_SUM=""
if [ -n "$CARRY" ]; then
  [ -f "$CARRY" ] || { echo "no such carry file: $CARRY" >&2; exit 1; }
  CARRY_SUM=$(sha256sum "$CARRY" | cut -d' ' -f1)
  echo "carry: $CARRY (sha256 ${CARRY_SUM:0:8})"
fi

if [ -n "$PLAN" ] && [ -z "$RESUME" ]; then
  N=0
  for LINE in "${QUEUE[@]}"; do
    N=$((N + 1))
    echo "batch $N/${#QUEUE[@]}: $(artifact_for "$LINE") <- $LINE"
  done
  exit 0
fi

# --- pre-flight: push-before-launch, and pin the cohort HEAD -----------------
# The friction log is left out of both dirty checks (scripts/build-id.mjs,
# TREE_PATHSPEC, says why). A resume's plan acts on nothing, so it reads
# HEAD alone.
if [ -z "$PLAN" ]; then
  if [ -n "$(git status --porcelain -- ':/' ':(top,exclude)retro/papercuts.jsonl')" ]; then
    echo "[$(ts)] REFUSED: dirty tree — commit and push before a cohort launches" >&2
    exit 1
  fi
  if ! git fetch -q origin; then
    echo "[$(ts)] REFUSED: git fetch failed — can't verify push parity offline" >&2
    exit 1
  fi
fi
COHORT_HEAD=$(git rev-parse HEAD)
ORIGIN_MAIN=$(git rev-parse origin/main)
if [ -z "$PLAN" ] && ! git merge-base --is-ancestor "$COHORT_HEAD" origin/main; then
  echo "[$(ts)] REFUSED: HEAD ${COHORT_HEAD:0:7} is not on origin/main (${ORIGIN_MAIN:0:7}) — push first" >&2
  exit 1
fi
BEHIND=""
[ "$COHORT_HEAD" = "$ORIGIN_MAIN" ] || BEHIND=" · $(git rev-list --count "$COHORT_HEAD..origin/main") commit(s) behind main's tip"
echo "[$(ts)] cohort HEAD ${COHORT_HEAD:0:7}${BEHIND} · ${#QUEUE[@]} batch(es) · poll ${POLL}s · artifact ${ARTIFACT:-per batch}${EST_HOURS:+ · est ${EST_HOURS}h}"

hold() {
  echo "[$(ts)] $1 — HOLDING BOX $BOXNAME ($BOX; billing until destroyed)" >&2
  exit 1
}

# Each line's part: launch, wait (running on the box), fetch (done there),
# or verified (fetched here already); BID holds its batch id once it has one.
ACTION=()
BID=()
for i in "${!QUEUE[@]}"; do
  ACTION[i]=launch
  BID[i]=""
done

# The args a launch writes on the box: box-batch.sh's own printf '%q ', on
# the words this driver passes it, trailing blanks off.
trim() {
  local s=$1
  s="${s%"${s##*[![:space:]]}"}"
  printf '%s' "$s"
}
box_args() {
  local -a words
  read -r -a words <<< "$1"
  trim "$(printf '%q ' "${words[@]}")"
}

# A fetch verified here: exit 0 and a non-empty artifact in its folder.
verified_here() {
  local dest=output/box-batches/$1
  [ "$(cat "$dest/exit-code" 2>/dev/null)" = "0" ] && [ -s "$dest/$2" ]
}

if [ -n "$RESUME" ]; then
  # --- resume: take the live box, and match its batches to the queue -------
  BOXNAME=$RESUME
  BOX=$(bash "$SCRIPTS/box-launch.sh" address "$BOXNAME" 2>&1 | tail -1)
  if ! echo "$BOX" | grep -qE '^root@[0-9.]+$'; then
    echo "[$(ts)] RESUME FAILED: no address for $BOXNAME — $BOX" >&2
    exit 1
  fi
  LIST_OUT=$(bash "$SCRIPTS/box-batch.sh" "$BOX" list 2>&1) || {
    echo "$LIST_OUT"
    hold "resume: could not list the box's batches"
  }
  QARGS=()
  for i in "${!QUEUE[@]}"; do
    QARGS[i]=$(box_args "${QUEUE[$i]}")
  done
  PROCS=""
  RUNNING=""
  ANOMALIES=()
  OTHERS=()
  while IFS=$'\t' read -r tag id state code carry args; do
    case "$tag" in
      procs) PROCS=$id; continue ;;
      batch) ;;
      *) continue ;;
    esac
    args=$(trim "$args")
    # The first queue line with these args and no batch yet: a queue may
    # hold a line twice, and the box's batches come in launch order.
    match=""
    for i in "${!QUEUE[@]}"; do
      if [ -z "${BID[$i]}" ] && [ "${QARGS[$i]}" = "$args" ]; then
        match=$i
        break
      fi
    done
    if [ -z "$match" ]; then
      OTHERS+=("$id ($state) is no line of this queue left unmatched: left alone")
      continue
    fi
    n=$((match + 1))
    # An id ends with the short HEAD the launch ran at.
    if [[ "$COHORT_HEAD" != "${id##*-}"* ]]; then
      ANOMALIES+=("$id ran line $n at ${id##*-}, not at the cohort HEAD ${COHORT_HEAD:0:7}: resume from a tree at that commit")
      continue
    fi
    want=${CARRY_SUM:--}
    if [ "$carry" != "$want" ]; then
      ANOMALIES+=("$id (line $n) carried ${carry:0:8}, this resume ${want:0:8}")
      continue
    fi
    BID[match]=$id
    if [ "$state" = "running" ]; then
      if [ -n "$RUNNING" ]; then
        ANOMALIES+=("$id (line $n) runs beside ${BID[$RUNNING]} (line $((RUNNING + 1)))")
      fi
      RUNNING=$match
      ACTION[match]=wait
    elif [ "$code" != "0" ]; then
      ANOMALIES+=("$id (line $n) exited $code on the box")
    elif verified_here "$id" "$(artifact_for "${QUEUE[$match]}")"; then
      ACTION[match]=verified
    else
      ACTION[match]=fetch
    fi
  done <<< "$LIST_OUT"
  if [ -z "$PROCS" ]; then
    echo "$LIST_OUT"
    hold "resume: the box's list came back without its process count"
  fi
  if [ -n "$RUNNING" ] && [ "$PROCS" = "0" ]; then
    ANOMALIES+=("${BID[$RUNNING]} (line $((RUNNING + 1))) has no exit code, and the box runs no batch: it died there")
  fi

  echo "[$(ts)] resuming on box $BOX ($BOXNAME), ${PROCS} CLI process(es) running there:"
  for i in "${!QUEUE[@]}"; do
    echo "  line $((i + 1))/${#QUEUE[@]}: ${ACTION[$i]}${BID[$i]:+ ${BID[$i]}} · $(artifact_for "${QUEUE[$i]}") <- ${QUEUE[$i]}"
  done
  for o in "${OTHERS[@]}"; do
    echo "  box batch $o"
  done
  if [ ${#ANOMALIES[@]} -gt 0 ]; then
    for a in "${ANOMALIES[@]}"; do
      echo "  ✗ $a" >&2
    done
    hold "resume: ${#ANOMALIES[@]} batch(es) on the box this queue can't take as they stand"
  fi
  [ -z "$PLAN" ] || exit 0
else
  # --- create the box --------------------------------------------------------
  echo "[$(ts)] creating the box"
  CREATE_OUT=$(bash "$SCRIPTS/box-launch.sh" create 2>&1 | tail -5)
  echo "$CREATE_OUT"
  BOX=$(echo "$CREATE_OUT" | grep -oE 'root@[0-9.]+' | tail -1)
  BOXNAME=$(echo "$CREATE_OUT" | grep -oE 'abox-[0-9-]+' | tail -1)
  if [ -z "$BOX" ] || [ -z "$BOXNAME" ]; then
    echo "[$(ts)] BOX CREATE FAILED — nothing launched" >&2
    exit 1
  fi
  echo "[$(ts)] box $BOX ($BOXNAME)"
fi

# A batch's launch time, from its id (YYYYMMDD-HHMMSS-<sha>), so a resumed
# batch's elapsed time counts from its launch, not from this driver's start.
batch_start() {
  local id=$1
  date -u -d "${id:0:4}-${id:4:2}-${id:6:2} ${id:9:2}:${id:11:2}:${id:13:2}" +%s 2>/dev/null || date +%s
}

# Poll a batch until its exit-code sentinel lands.
poll_done() {
  local id=$1 start elapsed status
  start=$(batch_start "$id")
  while true; do
    sleep "$POLL"
    status=$(bash "$SCRIPTS/box-batch.sh" "$BOX" status "$id" 2>&1 | head -1)
    elapsed=$(( ($(date +%s) - start) / 60 ))
    echo "[$(ts)] +${elapsed}m: $status"
    echo "$status" | grep -q 'DONE' && break
    # awk, not $(( )) — --est-hours takes decimals (the §59f anchor is 8.85).
    if [ -n "$EST_HOURS" ] && awk -v e="$elapsed" -v h="$EST_HOURS" 'BEGIN { exit !(e > h * 120) }'; then
      echo "[$(ts)] ⚠ past 2× the ${EST_HOURS}h estimate — the 68h hatch: still polling, flag for the user"
    fi
  done
}

# Fetch a finished batch and check it: the `fetched →` line, exit 0, and a
# non-empty artifact. Holds on any miss.
fetch_verified() {
  local n=$1 id=$2 artifact=$3 fetch_out exit_code dest=output/box-batches/$2
  echo "[$(ts)] batch $id DONE — fetching"
  fetch_out=$(bash "$SCRIPTS/box-batch.sh" "$BOX" fetch "$id" 2>&1) || {
    echo "$fetch_out"
    sleep 60
    fetch_out=$(bash "$SCRIPTS/box-batch.sh" "$BOX" fetch "$id" 2>&1) || {
      echo "$fetch_out"
      hold "batch $id: FETCH FAILED TWICE"
    }
  }
  echo "$fetch_out"
  if ! echo "$fetch_out" | grep -q 'fetched →'; then
    hold "batch $id: no 'fetched →' line"
  fi
  exit_code=$(cat "$dest/exit-code" 2>/dev/null || echo MISSING)
  if [ "$exit_code" != "0" ]; then
    hold "batch $id: exit-code=$exit_code"
  fi
  if [ ! -s "$dest/$artifact" ]; then
    hold "batch $id: $artifact missing/empty in $dest"
  fi
  echo "[$(ts)] batch $n/${#QUEUE[@]} verified: exit 0, $artifact present → $dest"
}

# --- drain the queue ---------------------------------------------------------
# A batch a resume found running goes first, so two never run side by side.
ORDER=()
for i in "${!QUEUE[@]}"; do
  [ "${ACTION[$i]}" = "wait" ] && ORDER+=("$i")
done
for i in "${!QUEUE[@]}"; do
  [ "${ACTION[$i]}" = "wait" ] || ORDER+=("$i")
done

FETCHED=()
for i in "${ORDER[@]}"; do
  N=$((i + 1))
  LINE=${QUEUE[$i]}
  BATCH_ID=${BID[$i]}
  BATCH_ARTIFACT=$(artifact_for "$LINE")

  case "${ACTION[$i]}" in
    verified)
      echo "[$(ts)] batch $N/${#QUEUE[@]}: $BATCH_ID fetched and verified here already"
      FETCHED[i]="output/box-batches/$BATCH_ID"
      continue
      ;;
    wait)
      echo "[$(ts)] batch $N/${#QUEUE[@]}: $BATCH_ID running on the box — polling every ${POLL}s"
      poll_done "$BATCH_ID"
      ;;
    fetch)
      echo "[$(ts)] batch $N/${#QUEUE[@]}: $BATCH_ID finished on the box"
      ;;
    launch)
      # ONE HEAD PER COHORT — refuse a mid-queue flip instead of silently
      # rerunning the remainder at the new HEAD.
      if [ -n "$(git status --porcelain -- ':/' ':(top,exclude)retro/papercuts.jsonl')" ]; then
        hold "batch $N/${#QUEUE[@]}: tree went DIRTY mid-cohort"
      fi
      if [ "$(git rev-parse HEAD)" != "$COHORT_HEAD" ]; then
        hold "batch $N/${#QUEUE[@]}: HEAD flipped off cohort ${COHORT_HEAD:0:7} mid-queue"
      fi
      if [ -n "$CARRY" ] && [ "$(sha256sum "$CARRY" 2>/dev/null | cut -d' ' -f1)" != "$CARRY_SUM" ]; then
        hold "batch $N/${#QUEUE[@]}: the carry file changed mid-cohort"
      fi

      read -r -a ARGS <<< "$LINE"
      echo "[$(ts)] batch $N/${#QUEUE[@]}: launching — ${ARGS[*]}"
      LAUNCH_OUT=$(bash "$SCRIPTS/box-batch.sh" "$BOX" launch ${CARRY:+"--carry=$CARRY"} -- "${ARGS[@]}" 2>&1)
      echo "$LAUNCH_OUT"
      BATCH_ID=$(echo "$LAUNCH_OUT" | grep -oE 'launched [0-9]{8}-[0-9]{6}-[0-9a-f]+' | awk '{print $2}')
      if [ -z "$BATCH_ID" ]; then
        hold "batch $N/${#QUEUE[@]}: LAUNCH FAILED (no batch id in the launch output)"
      fi
      echo "[$(ts)] batch id: $BATCH_ID — polling every ${POLL}s"
      poll_done "$BATCH_ID"
      ;;
  esac

  fetch_verified "$N" "$BATCH_ID" "$BATCH_ARTIFACT"
  FETCHED[i]="output/box-batches/$BATCH_ID"
done

# --- stand down --------------------------------------------------------------
echo "[$(ts)] queue drained (${#FETCHED[@]}/${#QUEUE[@]} verified) — standing the box down"
bash "$SCRIPTS/box-launch.sh" destroy "$BOXNAME" 2>&1 | tail -2
echo "[$(ts)] cohort complete at ${COHORT_HEAD:0:7}:"
printf '  %s\n' "${FETCHED[@]}"
