#!/usr/bin/env python3
"""
Checks if Premier League data requires refreshing:
  1. Any match is currently live.
  2. Any match is scheduled today (UTC) or kicked off within the last 6 hours.
  3. Current gameweek is still pending FPL finalization (data_checked=False).
  4. Local visualizer_data.json is missing or out of sync with FPL GW state
     (e.g., GW finalized after the last live run — prevents the finalization catch-22).
  5. Local visualizer_data.json is older than 18 hours (daily freshness sync for
     player prices, injuries, ownership, and rankings).
"""

import json
import os
import time
import urllib.request
from datetime import datetime, timedelta, timezone

DAILY_REFRESH_HOURS = 18.0
RECENT_KICKOFF_HOURS = 6.0


def fetch_json(url, retries=3):
    for attempt in range(retries):
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"}
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as e:
            if attempt < retries - 1:
                wait = 1.5 * (attempt + 1)
                print(f"[!] Retry {attempt + 1}/{retries - 1} fetching {url}: {e}")
                time.sleep(wait)
            else:
                print(f"[!] Warning: error fetching {url}: {e}")
                return None


def load_local_state():
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    data_path = os.path.join(project_root, "visualizer_data.json")
    if not os.path.exists(data_path):
        return None
    try:
        with open(data_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return {
            "current_gw": data.get("current_gw"),
            "current_gw_finished": data.get("current_gw_finished"),
            "current_gw_data_checked": data.get("current_gw_data_checked"),
            "upcoming_gw": data.get("upcoming_gw"),
            "last_updated": data.get("last_updated"),
        }
    except Exception as e:
        print(f"[!] Warning: could not read local visualizer_data.json: {e}")
        return None


def parse_utc(ts):
    if not ts:
        return None
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except Exception:
        return None


def compute_api_gw_state(bootstrap):
    events = bootstrap.get("events", [])
    current_gw = 1
    current_gw_finished = False
    current_gw_data_checked = False
    next_gw = None
    finished_gws = []

    for event in events:
        if event.get("is_current"):
            current_gw = event["id"]
            current_gw_finished = bool(event.get("finished"))
            current_gw_data_checked = bool(event.get("data_checked"))
        if event.get("is_next"):
            next_gw = event["id"]
        if event.get("finished"):
            finished_gws.append(event["id"])

    max_gw = max(current_gw, max(finished_gws, default=1))
    if current_gw_finished and next_gw:
        upcoming_gw = next_gw
    elif current_gw_finished and max_gw < 38:
        upcoming_gw = max_gw + 1
    else:
        upcoming_gw = max_gw

    return {
        "current_gw": max_gw,
        "current_gw_finished": current_gw_finished,
        "current_gw_data_checked": current_gw_data_checked,
        "upcoming_gw": upcoming_gw,
    }


def is_match_day():
    now_utc = datetime.now(timezone.utc)
    today_str = now_utc.strftime("%Y-%m-%d")
    print(f"[*] Checking refresh status at {now_utc.strftime('%Y-%m-%dT%H:%M:%SZ')} (UTC date: {today_str})")

    # 1. Check all fixtures for live matches, today's fixtures, or recently kicked-off matches
    fixtures = fetch_json("https://fantasy.premierleague.com/api/fixtures/")
    if fixtures:
        live_fixtures = [
            f for f in fixtures
            if f.get("started") and not f.get("finished")
        ]
        if live_fixtures:
            print(f"[+] Found {len(live_fixtures)} matches currently live!")
            return True, f"{len(live_fixtures)} matches currently in progress"

        today_fixtures = [
            f for f in fixtures
            if f.get("kickoff_time") and f["kickoff_time"].startswith(today_str)
        ]
        if today_fixtures:
            print(f"[+] Found {len(today_fixtures)} fixtures scheduled for today ({today_str})")
            return True, f"{len(today_fixtures)} fixtures scheduled today"

        recent_cutoff = now_utc - timedelta(hours=RECENT_KICKOFF_HOURS)
        recent_fixtures = []
        for f in fixtures:
            ko = parse_utc(f.get("kickoff_time"))
            if ko and recent_cutoff <= ko <= now_utc:
                recent_fixtures.append(f)
        if recent_fixtures:
            print(f"[+] Found {len(recent_fixtures)} fixtures that kicked off within the last {RECENT_KICKOFF_HOURS:.0f}h")
            return True, f"{len(recent_fixtures)} recent fixtures still settling"

    # 2. Check bootstrap-static against current GW finalization & local visualizer_data.json
    local_state = load_local_state()
    if local_state is None:
        print("[+] Local visualizer_data.json missing or unreadable; forcing refresh.")
        return True, "Local visualizer_data.json missing"

    bootstrap = fetch_json("https://fantasy.premierleague.com/api/bootstrap-static/")
    if bootstrap:
        api_state = compute_api_gw_state(bootstrap)
        print(f"[*] FPL API GW state: {api_state}")
        print(f"[*] Local JSON state: {local_state}")

        if not api_state["current_gw_data_checked"]:
            print(f"[+] Gameweek {api_state['current_gw']} is current and not yet data_checked by FPL.")
            return True, f"GW {api_state['current_gw']} final points/auto-subs pending finalization"

        for field in ("current_gw", "current_gw_finished", "current_gw_data_checked", "upcoming_gw"):
            if local_state.get(field) != api_state.get(field):
                reason = (
                    f"Local state stale ({field}: local={local_state.get(field)} "
                    f"!= api={api_state.get(field)})"
                )
                print(f"[+] {reason}")
                return True, reason

    # 3. Daily freshness catch-up (prices, injuries, ownership, rankings)
    last_updated_dt = parse_utc(local_state.get("last_updated"))
    if last_updated_dt is None:
        print("[+] Local visualizer_data.json has no last_updated timestamp; forcing refresh.")
        return True, "Missing last_updated timestamp"

    age_hours = (now_utc - last_updated_dt).total_seconds() / 3600.0
    if age_hours >= DAILY_REFRESH_HOURS:
        reason = f"Daily freshness refresh (last_updated {age_hours:.1f}h ago >= {DAILY_REFRESH_HOURS:.0f}h)"
        print(f"[+] {reason}")
        return True, reason

    return (
        False,
        f"No live/today fixtures, GW state in sync, and data refreshed {age_hours:.1f}h ago"
    )


def main():
    should_run, reason = is_match_day()
    print(f"[*] Refresh evaluation: {should_run} ({reason})")

    # Set GitHub Actions output parameter if running in GitHub Actions
    github_output = os.environ.get("GITHUB_OUTPUT")
    if github_output and os.path.exists(github_output):
        with open(github_output, "a", encoding="utf-8") as f:
            f.write(f"should_run={'true' if should_run else 'false'}\n")
            f.write(f"reason={reason}\n")

    if not should_run:
        print("[*] Skipping live FPL update (already up to date).")


if __name__ == "__main__":
    main()
