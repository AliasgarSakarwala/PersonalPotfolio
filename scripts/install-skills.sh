#!/usr/bin/env bash
# Reinstalls the design and security skills into .claude/, at the versions reviewed on 2026-12-24.
# They are kept out of Git because they are large and belong to other authors.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
root="$PWD"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p .claude/skills .claude/commands

fetch() { # owner/repo commit
  local dir="$tmp/${1##*/}"
  git init -q "$dir"
  git -C "$dir" fetch -q --depth 1 "https://github.com/$1" "$2"
  git -C "$dir" checkout -q FETCH_HEAD
}

fetch nextlevelbuilder/ui-ux-pro-max-skill 813772fca40395c162d07851e652ce9f01d1c0f1
fetch viettranx/3dviz-pro-max d077e0e68915c25be8e71d74684d3144fd1c2aca
fetch vercel-labs/web-interface-guidelines 434b7f91364665f2f733b310ec54809bf8f37937
fetch Leonxlnx/taste-skill bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb
fetch emilkowalski/skills 82d613b20ae1ef6e8c1951232d8f8edabf784f95
fetch usestrix/strix cd443cebc7be1518a30fdc8e0c7b17bbc0528449

dest="$root/.claude/skills"
cp -R "$tmp/ui-ux-pro-max-skill/.claude/skills/." "$dest/"
cp -R "$tmp/3dviz-pro-max/skills/." "$dest/"
mkdir -p "$dest/design-taste-frontend"
cp -R "$tmp/taste-skill/skills/taste-skill/." "$dest/design-taste-frontend/"
mkdir -p "$dest/taste-copywriting"
cp -R "$tmp/taste-skill/skills/taste-copywriting/." "$dest/taste-copywriting/"
cp -R "$tmp/skills/skills/." "$dest/"
cp -R "$tmp/strix/skills/." "$dest/"
cp "$tmp/web-interface-guidelines/command.md" "$root/.claude/commands/web-interface-guidelines.md"
echo "Skills installed."
