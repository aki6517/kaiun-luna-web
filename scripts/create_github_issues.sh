#!/usr/bin/env bash
set -euo pipefail

PLAN_FILE="06_implementation_plan.md"
REPO=""
EXECUTE=0

usage() {
  cat <<USAGE
Usage:
  $(basename "$0") --repo <owner/repo> [--plan <path>] [--execute]

Options:
  --repo     GitHub repository (required), e.g. aki6517/kaiun-calendar-web
  --plan     Issue source markdown file (default: 06_implementation_plan.md)
  --execute  Actually create issues. Without this flag, dry-run only.
USAGE
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --repo)
      REPO="${2:-}"
      shift 2
      ;;
    --plan)
      PLAN_FILE="${2:-}"
      shift 2
      ;;
    --execute)
      EXECUTE=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage
      exit 1
      ;;
  esac
done

if [[ -z "$REPO" ]]; then
  echo "--repo is required" >&2
  usage
  exit 1
fi

if [[ ! -f "$PLAN_FILE" ]]; then
  echo "Plan file not found: $PLAN_FILE" >&2
  exit 1
fi

tmpdir="$(mktemp -d)"
trap 'rm -rf "$tmpdir"' EXIT

# Extract each issue block from the markdown plan.
awk -v outdir="$tmpdir" '
BEGIN {
  in_issue = 0
  issue_num = 0
}
/^## Issue [0-9]+: / {
  if (in_issue == 1) {
    close(body_file)
  }

  line = $0
  sub(/^## Issue /, "", line)
  split(line, parts, ": ")

  issue_num = parts[1] + 0
  title = parts[2]

  title_file = sprintf("%s/issue_%02d.title", outdir, issue_num)
  body_file = sprintf("%s/issue_%02d.md", outdir, issue_num)

  print title > title_file
  in_issue = 1
  next
}

/^## 5\. 実装順/ {
  if (in_issue == 1) {
    close(body_file)
  }
  in_issue = 0
  next
}

{
  if (in_issue == 1) {
    print $0 >> body_file
  }
}
' "$PLAN_FILE"

label_for_type() {
  local title="$1"
  case "$title" in
    *"[基盤]"*|*"[課金運用]"*)
      echo "type:infra"
      ;;
    *"[DB]"*|*"[認証]"*|*"[Tarot]"*|*"[同期]"*|*"[課金API]"*|*"[暦]"*)
      echo "type:backend"
      ;;
    *"[UI]"*|*"[UI基盤]"*)
      echo "type:frontend"
      ;;
    *"[品質]"*)
      echo "type:qa"
      ;;
    *)
      echo "type:feature"
      ;;
  esac
}

label_for_priority() {
  local num="$1"
  if (( num <= 5 )); then
    echo "priority:p0"
  elif (( num <= 12 )); then
    echo "priority:p1"
  else
    echo "priority:p2"
  fi
}

echo "Plan: $PLAN_FILE"
echo "Repo: $REPO"
if (( EXECUTE == 1 )); then
  echo "Mode: EXECUTE"
else
  echo "Mode: DRY-RUN"
fi

echo

for title_path in "$tmpdir"/issue_*.title; do
  [[ -f "$title_path" ]] || continue

  base="$(basename "$title_path" .title)"
  num="${base#issue_}"
  num="$((10#$num))"

  title="$(cat "$title_path")"
  body_path="$tmpdir/${base}.md"

  type_label="$(label_for_type "$title")"
  priority_label="$(label_for_priority "$num")"

  cmd=(gh issue create --repo "$REPO" --title "$title" --body-file "$body_path" --label "$type_label" --label "$priority_label")

  echo "[$(printf "%02d" "$num")] $title"
  echo "  labels: $type_label, $priority_label"

  if (( EXECUTE == 1 )); then
    "${cmd[@]}"
  else
    echo "  command: gh issue create --repo \"$REPO\" --title \"$title\" --body-file <generated> --label \"$type_label\" --label \"$priority_label\""
  fi

  echo
done
