# Collection Sources

| Source | Method |
|---|---|
| Microsoft | .NET Blog RSS |
| Published issues | F# Weekly category RSS, latest three full entries |
| NuGet | V3 search and registration APIs |
| GitHub | Authenticated `gh api` repository search and release endpoints |
| Mastodon | Public Hachyderm hashtag timeline API |
| YouTube | Official .NET Atom feed plus bounded public browser search |
| Bluesky | Signed-in Chrome capture via pi-chrome; use Latest; imported from `FSHARP_WEEKLY_BLUESKY_JSON` |
| X/Twitter | Signed-in Chrome capture via pi-chrome; use Latest/live; imported from `FSHARP_WEEKLY_TWITTER_JSON` |

All sources use the same rolling 14-day window computed by `collect.py`. The week identifies the output folder; it does not change the date window.

Bluesky and X/Twitter use the user's signed-in Chrome profile through pi-chrome, not a separate automation profile. Their extractor scripts accumulate posts while scrolling and add a Download button for the JSON capture. The collector requires `sortMode: "latest"`, deduplicates URLs, filters to the rolling window, and sorts newest first. Pass both capture paths when running the all-source command. Missing captures do not prevent API/RSS collectors from running, but leave the social source blocked; do not prepare a newsletter until the manifest has no blocked, failed, or partial sources.
