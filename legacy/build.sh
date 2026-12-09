#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
output="${1:-$PWD/InkDeck-Legacy-1.0-beta1-unsigned.ipa}"
[[ "$output" = /* ]] || output="$PWD/$output"
sdk="${LEGACY_SDK:-$(xcrun --sdk iphoneos --show-sdk-path)}"
compiler="${LEGACY_CLANG:-clang}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
app="$work/Payload/InkDeckLegacy.app"
mkdir -p "$app"
node legacy/prepare.js "$app/Web"
cp legacy/Info.plist "$app/Info.plist"
logo="$app/Web/assets/inkdeck-logo.png"
convert "$logo" -resize 76x76! "$app/AppIcon76.png"
for item in Portrait:768x1024 Landscape:1024x768; do
  convert -size "${item#*:}" xc:'#ffffff' \( "$logo" -resize 180x180 \) -gravity center -composite "$app/Launch${item%:*}.png"
done

flags=(-target armv7-apple-ios9.0 -isysroot "$sdk" -fobjc-arc -Wno-deprecated-declarations -Os)
if [[ -n "${LEGACY_LD:-}" ]]; then
  "$compiler" "${flags[@]}" -c legacy/main.m -o "$work/main.o"
  python3 legacy/link-stubs.py "$sdk" "$work" "$compiler" "$LEGACY_LD" "${LEGACY_NM:?Set LEGACY_NM to the cctools nm}" "$work/main.o"
  mv "$work/InkDeckLegacy" "$app/InkDeckLegacy"
else
  "$compiler" "${flags[@]}" legacy/main.m -framework UIKit -framework Foundation -o "$app/InkDeckLegacy"
fi
mkdir -p "$(dirname "$output")"
rm -f -- "$output"
(cd "$work"; zip -qr "$output" Payload)
python3 legacy/verify.py "$output"
