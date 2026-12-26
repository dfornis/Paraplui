#!/bin/zsh
# Builds "Paraplui.app" in the project folder. Needed again only when mac/ changes.
# With the folder of a Python to take along, as in release.sh, the app needs nothing else on the Mac: mac/build.sh PYTHON
set -eu
python=${1:+${1:A}}
cd -- "${0:A:h}/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
app="$work/Paraplui.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" "$work/icon.iconset"
clang -O2 -fobjc-arc -Wall -mmacosx-version-min=12.0 -arch arm64 -arch x86_64 -framework Cocoa -framework WebKit -framework EventKit -framework Security \
  -o "$app/Contents/MacOS/Paraplui" mac/App.m mac/Calendar.m
clang -fobjc-arc -framework Cocoa -o "$work/icon" mac/Icon.m
"$work/icon" "$work/icon.png"
for size in 16 32 128 256 512; do
  sips -z $size $size "$work/icon.png" --out "$work/icon.iconset/icon_${size}x${size}.png" >/dev/null
  sips -z $((size*2)) $((size*2)) "$work/icon.png" --out "$work/icon.iconset/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns -o "$app/Contents/Resources/icon.icns" "$work/icon.iconset"
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<!-- The identifier is older than the name. A new one would lose the settings in apps that are in use. -->
<key>CFBundleName</key><string>Paraplui</string>
<key>CFBundleIdentifier</key><string>local.phd-organizer</string>
<key>CFBundleExecutable</key><string>Paraplui</string>
<key>CFBundleIconFile</key><string>icon</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.0</string>
<key>CFBundleDevelopmentRegion</key><string>en</string>
<key>CFBundleLocalizations</key><array><string>en</string><string>sv</string></array>
<key>LSMinimumSystemVersion</key><string>12.0</string>
<key>NSHighResolutionCapable</key><true/>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
<key>NSDocumentsFolderUsageDescription</key><string>The app may lie in the folder Documents, and so may the files you link to.</string>
<key>NSCalendarsFullAccessUsageDescription</key><string>Paraplui keeps a calendar of its own with the dates you choose. It does not read your other calendars.</string>
<key>NSCalendarsUsageDescription</key><string>Paraplui keeps a calendar of its own with the dates you choose. It does not read your other calendars.</string>
</dict></plist>
PLIST
plutil -replace CFBundleShortVersionString -string "${PARAPLUI_VERSION:-1.0}" "$app/Contents/Info.plist"
[[ -n "$python" ]] && ditto "$python" "$app/Contents/Resources/python"
codesign --force --sign - "$app"
rm -rf "Paraplui.app"
mv "$app" .
echo "Done: $PWD/Paraplui.app"
