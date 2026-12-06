#!/usr/bin/env bash
# Copies fixtures/ into each repo's pinned copy. Pass one target folder to refresh only that one.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
parent="$(dirname "$root")"

if [ $# -gt 1 ]; then
  echo "usage: $0 [target-folder]" >&2
  exit 2
elif [ $# -eq 1 ]; then
  targets=("$1")
else
  targets=(
    "$parent/Plugin/theme-fixtures"
    "$parent/Moonfin-Core/packages/design/test/fixtures/themes"
    "$parent/Smart-TV/src/theme/fixtures"
    "$parent/Roku/test/fixtures/themes"
  )
fi

for target in "${targets[@]}"; do
  mkdir -p "$target"
  resolved="$(cd "$target" && pwd -P)"
  if [ "$resolved" = "$root/fixtures" ]; then
    echo "Refusing to sync fixtures/ into itself." >&2
    exit 1
  fi
  # The old contents get deleted, so refuse a folder that holds anything but fixtures.
  extra="$(find "$resolved" -mindepth 1 -maxdepth 1 ! -name good ! -name bad ! -name warn)"
  if [ -n "$extra" ]; then
    echo "Refusing to replace $target, it holds files that aren't fixtures:" >&2
    echo "$extra" >&2
    exit 1
  fi
  rm -rf "$resolved/good" "$resolved/bad" "$resolved/warn"
  cp -R "$root/fixtures/." "$resolved/"
  echo "Synced $target"
done
