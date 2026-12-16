#!/usr/bin/env bash
# Copies builtin/ into each app's pinned copy. Pass one target folder to refresh only that one.
# Moonfin-Core and Smart-TV embed their copies through a generator, so run it there afterwards:
#   (cd packages/design && dart run tool/generate_builtin_themes.dart)
#   node scripts/builtinThemes.mjs
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
parent="$(dirname "$root")"

if [ $# -gt 1 ]; then
  echo "usage: $0 [target-folder]" >&2
  exit 2
elif [ $# -eq 1 ]; then
  targets=("$1")
else
  targets=("$parent/Moonfin-Core/packages/design/builtin_themes" "$parent/Smart-TV/src/theme/builtin")
fi

for target in "${targets[@]}"; do
  mkdir -p "$target"
  resolved="$(cd "$target" && pwd -P)"
  if [ "$resolved" = "$root/builtin" ]; then
    echo "Refusing to sync builtin/ into itself." >&2
    exit 1
  fi
  # The old contents get deleted, so refuse a folder that holds anything but themes.
  extra="$(find "$resolved" -mindepth 1 -maxdepth 1 ! -name '*.theme.json')"
  if [ -n "$extra" ]; then
    echo "Refusing to replace $target, it holds files that aren't themes:" >&2
    echo "$extra" >&2
    exit 1
  fi
  find "$resolved" -mindepth 1 -maxdepth 1 -name '*.theme.json' -delete
  cp "$root"/builtin/*.theme.json "$resolved/"
  echo "Synced $target"
done
