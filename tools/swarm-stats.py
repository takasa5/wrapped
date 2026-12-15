"""Swarm のチェックイン（swarm-export の書き出しを復号した JSON）から、wrapped の数字を出して swarm.json に書く。

使い方: WRAPPED_HOME_CITY=<住んでいる市区町村> python3 -I tools/swarm-stats.py <年> <最後の日 YYYY-MM-DD> <checkins.json> <出力の swarm.json>
  住んでいる市区町村はリポジトリに書かない（環境変数で渡す）。家の位置は、その市区町村でのチェックインの中心で代わりにする。
  far.note（一番遠くの日に添える一言）は、出したあとで手で書く。
"""
import datetime, json, math, os, sys

year, last, src, out = sys.argv[1:5]
city = os.environ.get("WRAPPED_HOME_CITY")
if not city:
    sys.exit("WRAPPED_HOME_CITY（住んでいる市区町村）を渡してください")
NEAR_KM = 2

items = json.load(open(src))
for c in items:
    c["date"] = datetime.datetime.fromtimestamp(c["t"] + (c.get("tz") or 0) * 60, datetime.timezone.utc).strftime("%Y-%m-%d")
first = f"{year}-01-01"
items = [c for c in items if first <= c["date"] <= last]
home = [c for c in items if c.get("city") == city and c.get("lat") is not None]
if not home:
    sys.exit(f"{city} でのチェックインがない。WRAPPED_HOME_CITY を確かめてください")
hlat = sum(c["lat"] for c in home) / len(home)
hlng = sum(c["lng"] for c in home) / len(home)


def km(lat, lng):
    p = math.radians
    x = math.sin(p(lat - hlat) / 2) ** 2 + math.cos(p(hlat)) * math.cos(p(lat)) * math.sin(p(lng - hlng) / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))


by_day = {}
for c in items:
    by_day.setdefault(c["date"], []).append(km(c["lat"], c["lng"]) if c.get("lat") is not None else float("inf"))

start = datetime.date.fromisoformat(first)
n = (datetime.date.fromisoformat(last) - start).days + 1
days = [(start + datetime.timedelta(i)).isoformat() for i in range(n)]
flags = "".join("0" if d in by_day else "1" for d in days)
near = sum(1 for v in by_day.values() if max(v) <= NEAR_KM)

# 家にいた日がいちばん長く続いた期間
best, cur, end = 0, 0, None
for i, f in enumerate(flags):
    cur = cur + 1 if f == "1" else 0
    if cur > best:
        best, end = cur, i
md = lambda d: f"{int(d[5:7])}.{int(d[8:])}"

far = max((c for c in items if c.get("lat") is not None), key=lambda c: km(c["lat"], c["lng"]))
out_json = {
    "homeDays": flags.count("1"),
    "nearDays": near,
    "nearKm": NEAR_KM,
    "homeFlags": flags,
    "streak": {"from": md(days[end - best + 1]), "to": md(days[end]), "days": best} if best else {"from": "-", "to": "-", "days": 0},
    "range": f"{md(first)}〜{md(last)}",
    "far": {"km": round(km(far["lat"], far["lng"])), "name": far["name"], "place": f'{far.get("state", "")} {far.get("city", "")}'.strip(), "date": far["date"], "note": ""},
}
json.dump(out_json, open(out, "w"), ensure_ascii=False, indent=1)
print(f'家 {out_json["homeDays"]} 日 / 近所だけ {near} 日 / 一番遠く {out_json["far"]["km"]} km（{far["name"]}）')
