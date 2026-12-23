#!/usr/bin/env bash
set -euo pipefail

owner="@ArthurBELLOC"

usage() {
  echo "usage: $0 codeowners <ref> | $0 paths <base> <head>" >&2
  exit 2
}

human_only_paths() {
  git show "$1:.github/human-only-paths" | grep -v '^[[:space:]]*$'
}

check_codeowners() {
  local ref=$1 codeowners pattern expected line last_include=0 failed=0
  codeowners=$(git show "$ref:.github/CODEOWNERS")
  while IFS= read -r pattern; do
    if [[ $pattern == !* ]]; then
      expected="/${pattern#!}"
    elif [[ $pattern == */\*\* ]]; then
      expected="/${pattern%\*\*} $owner"
    else
      expected="/$pattern $owner"
    fi
    line=$(grep -nxF -- "$expected" <<<"$codeowners" | head -n1 | cut -d: -f1 || true)
    if [[ -z $line ]]; then
      echo "CODEOWNERS has no line '$expected' for human-only path '$pattern'. Add it to .github/CODEOWNERS, or remove the path from .github/human-only-paths." >&2
      failed=1
    elif [[ $pattern == !* ]]; then
      if (( line < last_include )); then
        echo "CODEOWNERS line '$expected' comes before an owned human-only line, so the owned line wins. Move it below every owned human-only line." >&2
        failed=1
      fi
    elif (( line > last_include )); then
      last_include=$line
    fi
  done < <(human_only_paths "$ref")
  return $failed
}

check_paths() {
  local base=$1 head=$2 pattern changed
  local -a pathspecs=()
  while IFS= read -r pattern; do
    if [[ $pattern == !* ]]; then
      pathspecs+=(":(glob,exclude)${pattern#!}")
    else
      pathspecs+=(":(glob)$pattern")
    fi
  done < <(human_only_paths "$base")
  changed=$(git diff --no-renames --name-only "$base...$head" -- "${pathspecs[@]}")
  if [[ -n $changed ]]; then
    echo "This pull request from fwriend-bot changes human-only paths (ADR 0009):" >&2
    echo "$changed" >&2
    echo "Drop these changes from the branch. On these paths, agents mentor and Arthur writes the code." >&2
    return 1
  fi
}

case ${1:-} in
  codeowners) [[ $# -eq 2 ]] || usage; check_codeowners "$2" ;;
  paths) [[ $# -eq 3 ]] || usage; check_paths "$2" "$3" ;;
  *) usage ;;
esac
