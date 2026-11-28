#!/usr/bin/env bash
# AthenaCare: puts the made-up sample reports (fixtures/athenacare/device) where a mother's files would be,
# so a tester can pick them in the app's document picker. Unlike the framework's own tools, which must leave
# nothing the app can see, these files are test inputs: the app is meant to see them.
# Usage: bash scripts/athenacare/device-files.sh android
#        bash scripts/athenacare/device-files.sh ios <simulator UDID>
set -uo pipefail
DIR=fixtures/athenacare/device
[ -d "$DIR" ] || exit 0
case "${1:-}" in
  android)
    # Downloads, then a media scan so the system picker lists them
    for f in "$DIR"/*; do adb push "$f" /sdcard/Download/ >/dev/null; done
    adb shell content call --uri content://media --method scan_volume --arg external_primary >/dev/null 2>&1 \
      || adb shell 'for f in /sdcard/Download/*; do am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d "file://$f"; done' >/dev/null 2>&1 || true
    echo "Sample files in Downloads: $(adb shell ls /sdcard/Download | tr -d '\r' | wc -l | tr -d ' ')" ;;
  ios)
    UDID=${2:?simulator UDID}
    # The scans in Photos, and every file in Files > On My iPhone > Reports
    for f in "$DIR"/*.jpg "$DIR"/*.png; do [ -f "$f" ] && xcrun simctl addmedia "$UDID" "$f"; done
    FILES=$(xcrun simctl get_app_container "$UDID" com.apple.DocumentsApp groups 2>/dev/null | awk '/LocalStorage/ {print $2; exit}')
    if [ -n "$FILES" ]; then
      mkdir -p "$FILES/File Provider Storage/Reports" && cp "$DIR"/* "$FILES/File Provider Storage/Reports/"
      echo "Sample files in Files > On My iPhone > Reports: $(ls "$FILES/File Provider Storage/Reports" | wc -l | tr -d ' ')"
    else
      echo "::warning::Could not find the Files app's local storage: the sample files are only in Photos"
    fi ;;
  *) echo "Usage: device-files.sh android | ios <UDID>"; exit 2 ;;
esac
