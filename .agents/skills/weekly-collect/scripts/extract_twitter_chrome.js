(() => {
  const selectedTab = document.querySelector('[role="tab"][aria-selected="true"]');
  const latestSelected = selectedTab?.innerText.trim().toLowerCase() === "latest";
  const articles = latestSelected
    ? Array.from(document.querySelectorAll("main article"))
        .filter(article => article.parentElement?.parentElement?.tagName === "LI")
    : [];
  const items = articles.map(article => {
    const articleLinks = Array.from(article.querySelectorAll("a[href]"))
      .filter(link => link.closest("article") === article);
    const post = articleLinks.find(link => /\/status\/\d+$/.test(new URL(link.href).pathname));
    if (!post) return null;

    const id = post.href.match(/\/status\/(\d+)$/)?.[1];
    if (!id) return null;

    // X status IDs are Snowflake IDs whose upper bits encode creation time.
    const publishedDate = new Date(Number((BigInt(id) >> 22n) + 1288834974657n)).toISOString();
    const profile = articleLinks.find(link => /^https:\/\/x\.com\/[^/]+\/?$/.test(link.href) && link.innerText.trim());
    const author = profile?.innerText.trim() || "";
    const handle = article.innerText.match(/(?:^|\n)(@[A-Za-z0-9_]+)/)?.[1] || "";
    const text = Array.from(article.querySelectorAll("div[lang]"))
      .filter(node => node.closest("article") === article)
      .map(node => node.innerText.trim())
      .filter(Boolean)
      .join("\n");
    const links = articleLinks
      .map(link => link.href)
      .filter(href => href && !href.includes("x.com") && !href.includes("twitter.com"));

    return {
      author,
      handle,
      text,
      url: post.href,
      publishedDate,
      likes: 0,
      retweets: 0,
      isRetweet: false,
      hasLinks: links.length > 0,
      links: [...new Set(links)],
    };
  }).filter(Boolean);

  const accumulated = window.__fsharpWeeklyTwitterItems ??= new Map();
  if (latestSelected && window.__fsharpWeeklyTwitterCaptureMode !== "latest") accumulated.clear();
  window.__fsharpWeeklyTwitterCaptureMode = latestSelected ? "latest" : "top";
  for (const item of items) accumulated.set(item.url, item);

  const buttonId = "pi-weekly-capture-download";
  const button = document.getElementById(buttonId) || document.createElement("button");
  button.id = buttonId;
  button.textContent = "Download X capture";
  button.disabled = !latestSelected;
  button.title = latestSelected ? "Download accumulated posts from the Latest feed" : "Select Latest before capturing";
  button.style.cssText = "position:fixed;z-index:2147483647;top:10px;right:10px;padding:12px;background:#075;color:white;border:0;border-radius:6px;cursor:pointer";
  button.onclick = () => {
    const payload = {
      source: "twitter-x",
      sortMode: latestSelected ? "latest" : "top",
      captureMethod: "pi-chrome",
      capturedAt: new Date().toISOString(),
      pageUrl: location.href,
      items: Array.from(accumulated.values()).slice(0, 100),
    };
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    anchor.download = "weekly-twitter-capture.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 10000);
  };
  if (!button.isConnected) document.body.appendChild(button);

  const dates = Array.from(accumulated.values()).map(item => item.publishedDate).sort();
  return {
    source: "twitter-x",
    sortMode: latestSelected ? "latest" : "top",
    visible: items.length,
    accumulated: accumulated.size,
    oldest: dates[0] || null,
    newest: dates.at(-1) || null,
    downloadButtonId: buttonId,
  };
})()
