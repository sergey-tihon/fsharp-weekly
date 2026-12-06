(() => {
  const latestTab = Array.from(document.querySelectorAll('[role="tab"]'))
    .find(tab => tab.innerText.trim() === "Latest");
  const latestSelected = !!latestTab?.querySelector('[style*="background-color"]');
  const items = latestSelected
    ? Array.from(document.querySelectorAll('[data-testid="postText"]')).map(postText => {
        let root = postText;
        while (root && !root.querySelector('a[href*="/post/"]')) root = root.parentElement;
        if (!root) return null;

        const post = root.querySelector('a[href*="/post/"]');
        const publishedLabel = post?.getAttribute('aria-label') || post?.getAttribute('data-tooltip') || "";
        const publishedTimestamp = Date.parse(publishedLabel.replace(" at ", " "));
        const publishedDate = Number.isFinite(publishedTimestamp) ? new Date(publishedTimestamp).toISOString() : null;
        const links = Array.from(root.querySelectorAll('a[href]'))
          .map(link => link.href)
          .filter(href => href && !href.includes('bsky.app/profile') && !href.includes('bsky.app/hashtag'));
        const profile = Array.from(root.querySelectorAll('a[href*="/profile/"]'))
          .find(link => link.innerText.trim() && !link.innerText.trim().startsWith('@'));
        const handle = root.innerText.match(/@[A-Za-z0-9._-]+/)?.[0] || "";

        return {
          author: profile?.innerText.trim() || "",
          handle,
          text: postText.innerText.trim(),
          url: post?.href || null,
          embedUrl: post?.href || null,
          publishedDate,
          likes: 0,
          reposts: 0,
          hasLinks: links.length > 0,
          links: [...new Set(links)],
          hasImages: !!root.querySelector('img[src*="cdn.bsky.app"]'),
        };
      }).filter(item => item?.url && item.publishedDate)
    : [];

  const accumulated = window.__fsharpWeeklyBlueskyItems ??= new Map();
  if (latestSelected && window.__fsharpWeeklyBlueskyCaptureMode !== "latest") accumulated.clear();
  window.__fsharpWeeklyBlueskyCaptureMode = latestSelected ? "latest" : "top";
  for (const item of items) accumulated.set(item.url, item);

  const buttonId = "pi-weekly-capture-download";
  const button = document.getElementById(buttonId) || document.createElement("button");
  button.id = buttonId;
  button.textContent = "Download Bluesky capture";
  button.disabled = !latestSelected;
  button.title = latestSelected ? "Download accumulated posts from the Latest feed" : "Select Latest before capturing";
  button.style.cssText = "position:fixed;z-index:2147483647;top:10px;right:10px;padding:12px;background:#075;color:white;border:0;border-radius:6px;cursor:pointer";
  button.onclick = () => {
    const payload = {
      source: "bluesky",
      sortMode: latestSelected ? "latest" : "top",
      captureMethod: "pi-chrome",
      capturedAt: new Date().toISOString(),
      pageUrl: location.href,
      items: Array.from(accumulated.values()).slice(0, 100),
    };
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    anchor.download = "weekly-bluesky-capture.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 10000);
  };
  if (!button.isConnected) document.body.appendChild(button);

  const dates = Array.from(accumulated.values()).map(item => item.publishedDate).sort();
  return {
    source: "bluesky",
    sortMode: latestSelected ? "latest" : "top",
    visible: items.length,
    accumulated: accumulated.size,
    oldest: dates[0] || null,
    newest: dates.at(-1) || null,
    downloadButtonId: buttonId,
  };
})()
