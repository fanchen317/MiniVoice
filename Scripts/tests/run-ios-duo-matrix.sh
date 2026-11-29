#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
device="${1:?专用模拟器UUID}"
pose="${2:?姿态标签}"
[[ "$pose" =~ ^[a-z0-9-]+$ ]] || exit 2
xcrun simctl list devices -j | python3 -c 'import json,sys; d=[v for rows in json.load(sys.stdin)["devices"].values() for v in rows if v["udid"]==sys.argv[1]]; assert d and d[0]["name"].startswith("MiniVoice Shared iOS"), "只允许专用模拟器"' "$device"
container="$(xcrun simctl get_app_container "$device" com.xcosmos.MiniVoice.ios data)"
output="$root/.build/reports/ios/duo-matrix/$pose"
mkdir -p "$output"
marker="$container/Documents/.duo-matrix-marker"
touch "$marker"
rm -f "$container/Documents/shared-host-smoke.json"
xcrun simctl terminate "$device" com.xcosmos.MiniVoice.ios 2>/dev/null || true
args=(--mv-ui-fixture --mv-ui-smoke --mv-duo-matrix-smoke)
if [[ "${3:-}" == sidebar ]]; then args+=(--mv-duo-sidebar-smoke); fi
xcrun simctl launch "$device" com.xcosmos.MiniVoice.ios "${args[@]}"
for attempt in {1..160}; do
 [[ -f "$container/Documents/shared-host-smoke.json" ]] && break
 sleep 1
done
cp "$container/Documents/shared-host-smoke.json" "$output/report.json"
for file in "$container/Documents/"matrix-*.png; do
 [[ -f "$file" && "$file" -nt "$marker" ]] && cp "$file" "$output/"
done
rm -f "$marker"
python3 - "$output/report.json" "$pose" "${3:-}" <<'PY'
import json,sys
r=json.load(open(sys.argv[1]));print(json.dumps({'ok':r.get('ok'),'error':r.get('error'),'rows':len(r.get('rows',[])),'failures':len(r.get('failures',[]))}));assert r.get('ok'), r.get('error') or str(r.get('failures',[])[:1])[:1000]
if sys.argv[3] == "sidebar":
    posture, orientation = sys.argv[2].removeprefix("sidebar-").split("-")
    assert posture in ("closed", "half", "open") and orientation in ("portrait", "landscape")
    for style in ("simple", "library"):
        for theme in ("light", "dark"):
            pages = {row["page"] for row in r["rows"] if row["style"] == style and row["theme"] == theme}
            expected = {"main", "drawer", "settings", "search", "player", "queue", "section-0", "section-1"}
            if orientation == "portrait" and posture != "half":
                expected.add("lyrics")
            if style == "library":
                expected.update(("section-2", "section-3", "section-4", "create-playlist"))
            assert pages == expected, (style, theme, pages ^ expected)
    for row in r["rows"]:
        width, height, fold = row["width"], row["height"], row["fold"]
        assert (width > height) == (orientation == "landscape"), "unexpected system orientation"
        # The dedicated Duo's outer short edge is 466pt and its inner short edge is 669pt.
        assert min(width, height) == (466 if posture == "closed" else 669), "unexpected active display"
        assert (fold["top"] > 0) == (posture == "half" and orientation == "portrait")
        assert (fold["left"] > 0) == (posture == "half" and orientation == "landscape")

PY
