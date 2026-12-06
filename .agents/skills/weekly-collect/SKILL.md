---
name: weekly-collect
description: Collects F# Weekly source data. Use when running /weekly, retrying a failed source, or diagnosing newsletter collection.
---

# Weekly Collect

Run from the repository root. Omit `--week` when no argument was supplied. Accepted values: `38`, `week-38`, `2026-38`, `2026/38`.

## Authenticated social sources: Chrome extension

Bluesky and X/Twitter are captured from the user's signed-in Chrome profile using the `pi-chrome` tools. Do not use Playwright profiles or ask the user to enter credentials into a separate browser.

1. If Chrome is not connected, use `/chrome doctor` and follow its setup instructions. Check tabs with `chrome_tab` and open these pages in the Pi Chrome automation tab if needed:
   - Bluesky: `https://bsky.app/hashtag/fsharp`
   - X: `https://x.com/hashtag/fsharp?src=hashtag_click&f=live`
2. Select **Latest** explicitly on each site. X's `f=live` URL is not sufficient by itself; verify the Latest tab is selected. If Chrome is locked, ask the user to run `/chrome authorize`. If scrolling is blocked because the tab is inactive, ask the user to run `/chrome background off`.
3. Read and evaluate the matching extractor in the authenticated tab with `chrome_evaluate`:
   - `.agents/skills/weekly-collect/scripts/extract_bluesky_chrome.js`
   - `.agents/skills/weekly-collect/scripts/extract_twitter_chrome.js`
4. Scroll the feed toward older posts with `chrome_scroll`, re-evaluating the extractor after each scroll. It accumulates visible posts in that page session. Continue until the oldest captured timestamp reaches the collection window start (the rolling 14-day window reported by `collect.py`), or the 100-item cap is reached. Confirm the extractor reports `sortMode: latest` and the date bounds cover the window.
5. Use `chrome_snapshot` to find the extractor's **Download … capture** button, then click it with `chrome_click`. The JSON is saved in Chrome's Downloads folder. Keep the two captures separate.

The collector rejects captures not marked `sortMode: "latest"`, deduplicates by post URL, filters to the rolling 14-day window, and sorts newest first. It reads captures using these environment variables:

- `FSHARP_WEEKLY_BLUESKY_JSON=/path/to/weekly-bluesky-capture.json`
- `FSHARP_WEEKLY_TWITTER_JSON=/path/to/weekly-twitter-capture.json`

## Collect sources

For a **new weekly run**, first capture both authenticated feeds as above, then collect all sources in one run. Do not use `--source` for a new week:

```bash
FSHARP_WEEKLY_BLUESKY_JSON="$HOME/Downloads/weekly-bluesky-capture.json" \
FSHARP_WEEKLY_TWITTER_JSON="$HOME/Downloads/weekly-twitter-capture.json" \
python3 .agents/skills/weekly-collect/scripts/collect.py --week "$ARGUMENTS"
```

Omit `--week` when no argument was supplied. The all-source run collects Microsoft DevBlogs, published issues, NuGet, GitHub, Mastodon, YouTube, Bluesky, and X/Twitter. Check `data/{year}/week-{NN}/manifest.json` and confirm all eight sources have entries with no `blocked`, `failed`, or `partial` status before preparing a newsletter. If retrying only one source, pass `--source bluesky` or `--source twitter` and its matching capture variable:

```bash
FSHARP_WEEKLY_BLUESKY_JSON="$HOME/Downloads/weekly-bluesky-capture.json" python3 .agents/skills/weekly-collect/scripts/collect.py --source bluesky
FSHARP_WEEKLY_TWITTER_JSON="$HOME/Downloads/weekly-twitter-capture.json" python3 .agents/skills/weekly-collect/scripts/collect.py --source twitter
```

Other useful options:

```bash
python3 .agents/skills/weekly-collect/scripts/collect.py --source nuget
FSHARP_WEEKLY_DATA_DIR=/tmp/fsharp-weekly python3 .agents/skills/weekly-collect/scripts/collect.py --dry-run
```

The command writes source JSON and `manifest.json` under `data/{year}/week-{NN}/`. Exit code 0 means the run finished; individual sources may still be `blocked`, `partial`, or `failed`, so always inspect the manifest. `--dry-run` is diagnostic and overwrites its target; use `FSHARP_WEEKLY_DATA_DIR=/tmp/fsharp-weekly` when testing an existing week.
