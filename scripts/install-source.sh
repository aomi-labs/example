#!/usr/bin/env bash
set -euo pipefail

src=$(mktemp -d)
trap 'rm -rf "$src"' EXIT
sha=53f2e3c4a008a576ad325326969d4f4a7e8fd25d
curl -fsSL "https://codeload.github.com/aomi-labs/aomi/tar.gz/$sha" |
  tar xz -C "$src" --strip-components=3 "aomi-$sha/packages/client"
pnpm --dir "$src" add -D tsup@8.5.1 typescript@5.9.3 @types/node@24 --ignore-scripts
mkdir -p .local
pnpm --dir "$src" pack --pack-destination "$PWD/.local"

# Keep the release pin unchanged when exercising a pre-release tarball.
cp package.json "$src/original.json"
trap 'cp "$src/original.json" package.json; rm -rf "$src"' EXIT
pnpm pkg set "dependencies.@aomi-labs/client=file:.local/aomi-labs-client-5.0.0.tgz"
pnpm install --no-frozen-lockfile --lockfile=false
