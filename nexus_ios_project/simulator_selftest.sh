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
# then the same check at other addresses, in a hidden window (from 0.8)
for i in $(seq 1 50); do
  if grep -q "NEXUS_SELFTEST ORIGINS" selftest.log 2>/dev/null; then break; fi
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
oline=$(grep "NEXUS_SELFTEST ORIGINS" selftest.log | tail -1)
export NX_ORIGINS="${oline#*NEXUS_SELFTEST ORIGINS }"
echo "$json" | python3 -c '
import json, sys
r = json.loads(sys.stdin.read().strip())
import os
c = r.get("crypto") or {}
need = ("secure", "subtle", "storage", "aes", "raw", "ecdsa", "pkcs8", "reimport", "spki")
yes = lambda o, k: "yes" if o.get(k) is True else "NO"
def needs(o):
    return ("a secure context %s; the browser\x27s cryptography %s; storage %s; PBKDF2 and AES-GCM %s (100,000 rounds in %s ms); "
            "a key of 32 bytes %s; ECDSA P-256 %s, its key exported %s, taken back %s, its public half %s%s"
            % (yes(o, "secure"), yes(o, "subtle"), yes(o, "storage"), yes(o, "aes"), o.get("ms", "?"), yes(o, "raw"), yes(o, "ecdsa"),
               yes(o, "pkcs8"), yes(o, "reimport"), yes(o, "spki"), ("; error: " + o["error"]) if o.get("error") else ""))
cok = all(c.get(k) is True for k in need)
ok = r.get("title") == "Nexus" and r.get("sound") and r.get("drawing") and r.get("app") == "ios" and cok
print("### iPhone simulator test %s" % ("passed: the page loaded inside the app, with what the sign-in needs" if ok else "FAILED"))
print("* Title %s; sounds %s; drawings %s; told it is in the app: %s; %s characters" % (r.get("title"), r.get("sound"), r.get("drawing"), r.get("app"), r.get("chars")))
print("* What the sign-in needs, at %s: %s" % (c.get("href", "?"), needs(c)))
try:
    for o in json.loads(os.environ.get("NX_ORIGINS") or "[]"):
        print("* The same on a blank page at %s: %s" % (o.get("href", "?"), needs(o)))
except Exception as e:
    print("* The other addresses were not read: %s" % e)
if r.get("errors"): print("* Script errors the page met: %s" % "; ".join(r["errors"]))
sys.exit(0 if ok else 1)' >> "$SUMMARY" || { echo "::error::the page in the simulator did not hold what it should: $json"; exit 1; }
exit 0
