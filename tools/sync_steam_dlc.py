"""Keep clash/dlc.json and defy/dlc.json in step with the live Steam store.

Run daily by .github/workflows/sync-steam-dlc.yml (and by hand: python tools/sync_steam_dlc.py).
For each game it reads the base app's DLC list from the public Steam store API, then:
  - flips status between "soon" and "available" from Steam's coming_soon flag,
  - sets price to the list price (sale prices are ignored) or "Free",
  - adds any DLC Steam lists that the feed does not have yet (Steam name, short description, header art).
Copy written by hand (titles, blurbs, card art) is never overwritten. Nothing changes if Steam is unreachable.
"""
import html
import json
import re
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GAMES = [
    # feed file, base app, prefix Steam puts before DLC names that the feed drops (None keeps Steam's name)
    ("defy/dlc.json", "5339620", None),
    ("clash/dlc.json", "4600990", "Clash of Crests - "),
]


def appdetails(appid):
    url = f"https://store.steampowered.com/api/appdetails?appids={appid}&cc=us&l=en"
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "therealzstudios-feed-sync"})
            with urllib.request.urlopen(req, timeout=30) as r:
                d = json.load(r)[str(appid)]
            return d["data"] if d.get("success") else None
        except Exception as e:  # network hiccup or rate limit: back off and retry
            print(f"  {appid}: {e}; retrying", file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"Steam unreachable for app {appid}")


def list_price(d):
    if d.get("is_free"):
        return "Free"
    p = d.get("price_overview")
    if not p:
        return "Free" if not d["release_date"]["coming_soon"] else ""
    return p.get("initial_formatted") or p.get("final_formatted") or ""


def slug(name):
    return re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")[:40]


def sync(path, base, prefix):
    f = ROOT / path
    doc = json.loads(f.read_text(encoding="utf-8"))
    game = doc["games"][0]
    products = game["products"]
    before = json.dumps(products, ensure_ascii=False)
    by_app = {p.get("steamAppId"): p for p in products}

    base_d = appdetails(base)
    if not base_d:
        raise RuntimeError(f"no store data for base app {base}")
    ids = [base] + [str(x) for x in base_d.get("dlc", [])]
    for appid in ids:
        d = base_d if appid == base else appdetails(appid)
        time.sleep(0.5)
        if not d or d.get("type") not in ("game", "dlc"):
            continue  # demos, soundtracks listed oddly, or pages Steam hides
        soon = bool(d["release_date"]["coming_soon"])
        p = by_app.get(appid)
        if p is None:
            name = d["name"]
            if prefix and name.startswith(prefix):
                name = name[len(prefix):]
            p = {
                "id": slug(name),
                "kind": "dlc",
                "title": name,
                "blurb": html.unescape(d.get("short_description", "")),
                "status": "soon",
                "price": "",
                "steamAppId": appid,
                "storeUrl": f"https://store.steampowered.com/app/{appid}/",
                "gogUrl": "",
                "card": d.get("header_image"),
                "header": None,
            }
            products.append(p)
            print(f"  + new DLC {appid} {name}")
        p["status"] = "soon" if soon else "available"
        p["price"] = "" if soon else list_price(d)
        if not p.get("storeUrl"):
            p["storeUrl"] = f"https://store.steampowered.com/app/{appid}/"

    if json.dumps(products, ensure_ascii=False) == before:
        print(f"{path}: up to date")
        return False
    doc["updated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    f.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(f"{path}: updated")
    return True


if __name__ == "__main__":
    changed = False
    for path, base, prefix in GAMES:
        changed |= sync(path, base, prefix)
    print("changed" if changed else "no changes")
