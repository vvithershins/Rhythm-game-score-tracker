#!/usr/bin/env bash
# Builds downloads/Rhythm-Score-Tracker-Setup.exe from the official Electron runtime.
# Needs the nsis system package (makensis).
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(cd ../.. && pwd)"

VERSION=${ELECTRON_VERSION:?set ELECTRON_VERSION, e.g. 44.0.0}
ASSET="electron-v${VERSION}-win32-x64.zip"
BASE="https://github.com/electron/electron/releases/download/v${VERSION}"
CACHE="$ROOT/.cache/electron"
STAGE="$CACHE/stage/Rhythm Score Tracker"
OUT="$ROOT/downloads/Rhythm-Score-Tracker-Setup.exe"

mkdir -p "$CACHE" "$ROOT/downloads"
[ -f "$CACHE/$ASSET" ] || curl -fsSL -o "$CACHE/$ASSET" "$BASE/$ASSET"
curl -fsSL "$BASE/SHASUMS256.txt" | grep -F "*$ASSET" | (cd "$CACHE" && sha256sum -c -)

SERVER_URL=${SERVER_URL:-https://scoretrax.replit.app}

VITE_SERVER_URL="$SERVER_URL" VITE_DESKTOP=1 PORT=1 BASE_PATH=/ NODE_ENV=production pnpm run build

rm -rf "$CACHE/stage"
mkdir -p "$STAGE"
unzip -q "$CACHE/$ASSET" -d "$STAGE"
mv "$STAGE/electron.exe" "$STAGE/Rhythm Score Tracker.exe"
rm -f "$STAGE/resources/default_app.asar"
# Keep the download small: English only, and no WebGPU shader compiler (unused).
find "$STAGE/locales" -name '*.pak' ! -name 'en-US.pak' -delete
rm -f "$STAGE/dxcompiler.dll" "$STAGE/dxil.dll"
mkdir -p "$STAGE/resources/app"
cp electron/main.cjs "$STAGE/resources/app/"
cp -r dist/public "$STAGE/resources/app/web"
printf '{"name":"rhythm-score-tracker","productName":"Rhythm Score Tracker","version":"1.1.0","main":"main.cjs","server":"%s"}\n' "$SERVER_URL" \
  > "$STAGE/resources/app/package.json"

rm -f "$OUT"
makensis -V2 -DSTAGE="$STAGE" -DOUTFILE="$OUT" electron/installer.nsi
ls -lh "$OUT"
