#!/bin/bash
# NEXUS  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# Run by the cloud build on a Mac: build the app for the iPhone simulator,
# start it in a test mode, and wait for its page to report what it holds.
set -uo pipefail
cd "$(dirname "$0")"
APP_ID="$(python3 -c "import json;print(json.load(open('../app.json')).get('app_id','com.yannieforest.nexus'))" 2>/dev/null || echo com.yannieforest.nexus)"
SUMMARY="${GITHUB_STEP_SUMMARY:-/dev/null}"
xcodebuild -project Nexus.xcodeproj -scheme Nexus -configuration Release \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath build-sim \
  ARCHS=arm64 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO build > sim-build.log 2>&1
if [ $? -ne 0 ]; then
  grep -E "error:" sim-build.log | sort -u | head -8 | while IFS= read -r l; do echo "::error::$l"; done
  tail -40 sim-build.log
  exit 1
fi
APP=build-sim/Build/Products/Release-iphonesimulator/Nexus.app
UDID=$(xcrun simctl list devices available -j | python3 -c '
import json, sys
devs = json.load(sys.stdin)["devices"]
best = None
for runtime, items in devs.items():
    if "iOS" not in runtime:
        continue
    for d in items:
        if d.get("isAvailable") and d["name"].startswith("iPhone"):
            best = d["udid"]
print(best or "")')
[ -n "$UDID" ] || { echo "::error::no iPhone simulator is available on this runner"; exit 1; }
echo "Simulator: $UDID"
xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b
xcrun simctl install "$UDID" "$APP" || { echo "::error::the app did not install in the simulator"; exit 1; }
xcrun simctl launch --console-pty "$UDID" "$APP_ID" -nexus_selftest > selftest.log 2>&1 &
LAUNCH=$!
for i in $(seq 1 60); do
  if grep -q "NEXUS_SELFTEST PAGE" selftest.log 2>/dev/null; then break; fi
  sleep 3
done
kill $LAUNCH 2>/dev/null || true
xcrun simctl terminate "$UDID" "$APP_ID" 2>/dev/null || true
echo "---------------- what the app said ----------------"
grep -v "^\s*$" selftest.log | tail -30
echo "---------------------------------------------------"
line=$(grep "NEXUS_SELFTEST PAGE" selftest.log | tail -1)
[ -n "$line" ] || { echo "::error::the app's page did not load in the simulator"; exit 1; }
json="${line#*NEXUS_SELFTEST PAGE }"
echo "$json" | python3 -c '
import json, sys
r = json.loads(sys.stdin.read().strip())
ok = r.get("title") == "Nexus" and r.get("sound") and r.get("drawing") and r.get("app") == "ios"
print("### iPhone simulator test %s" % ("passed: the page loaded inside the app" if ok else "FAILED"))
print("* Title %s; sounds %s; drawings %s; told it is in the app: %s; %s characters" % (r.get("title"), r.get("sound"), r.get("drawing"), r.get("app"), r.get("chars")))
if r.get("errors"): print("* Script errors the page met: %s" % "; ".join(r["errors"]))
sys.exit(0 if ok else 1)' >> "$SUMMARY" || { echo "::error::the page in the simulator did not hold what it should: $json"; exit 1; }
exit 0
