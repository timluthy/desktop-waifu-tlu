#!/bin/bash
# Builds the Windows app from any system: tools/build.sh <output folder>
set -e; here=$(cd "$(dirname "$0")/.." && pwd); st=$(mktemp -d); mkdir "$st/app"
cp "$here"/{main.js,windows.js,media.js,claude.js,package.json,package-lock.json} "$st"; cp "$here"/app/*.{js,html} "$st/app"; rm -f "$st/app/preview.js"; echo > "$st/app/preview.js"
node "$here/tools/sdk.js"; cp -r "$here/vendor" "$st/vendor"
(cd "$st" && npm ci --ignore-scripts --omit=dev --os=win32 --cpu=x64 --no-audit --no-fund >/dev/null 2>&1); find "$st/node_modules" \( -name doc -o -name vendor -o -name "*.md" \) -prune -exec rm -rf {} +
ls "$st"/node_modules/@koromix
"$here"/node_modules/.bin/electron-packager "$st" DesktopGirl --platform=win32 --arch=x64 --out="$1" --overwrite --no-prune --asar.unpack="**/*.node" --electron-version=$(node -p "require('$here/node_modules/electron/package.json').version") >/dev/null
node -e "require(process.argv[1])" "$st/node_modules/koffi" 2>&1 | grep -q "Cannot find module .\./" && { echo "koffi unvollständig"; exit 1; }
rm -rf "$st"; du -sh "$1"/DesktopGirl-win32-x64
