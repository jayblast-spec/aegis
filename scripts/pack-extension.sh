#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/aegis-trust-guard" "$root/public/downloads"
cp -R "$root/extension/." "$stage/aegis-trust-guard/"
rm -f "$root/public/downloads/aegis-chrome-extension.zip"
(cd "$stage" && zip -qr "$root/public/downloads/aegis-chrome-extension.zip" aegis-trust-guard)
