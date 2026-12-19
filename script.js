/*
  Add your own app posts inside the `posts` array when you are ready.
  No sample apps are included, so the website starts with an empty feed.

  Example:
  {
    title: "My App Name",
    date: "December 19, 2026",
    description: "A short description of your app.",
    image: "https://your-image-link.com/cover.jpg",
    appUrl: "https://your-app-link.com"
  }
*/

const posts = [];

const postFeed = document.getElementById("postFeed");
const searchInput = document.getElementById("searchInput");

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function validWebURL(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function renderPosts(list) {
  if (!list.length) {
    postFeed.innerHTML = `
      <div class="empty-state">
        <div class="empty-symbol">✦</div>
        <h2>Nothing posted yet</h2>
        <p>Your app posts will appear here.<br>When you're ready, add your own app links and cover images.</p>
      </div>`;
    return;
  }

  postFeed.innerHTML = list.map(post => {
    const imageURL = validWebURL(post.image || "");
    const appURL = validWebURL(post.appUrl || "");
    const resourceURL = validWebURL(post.resourceUrl || "");

    return `
      <article class="post-card">
        ${imageURL
          ? `<img class="post-image" src="${escapeHTML(imageURL)}" alt="${escapeHTML(post.title || "App cover")}" loading="lazy">`
          : `<div class="post-image" role="img" aria-label="No cover image added"></div>`}
        <div class="post-body">
          <h2 class="post-title">${escapeHTML(post.title || "Untitled post")}</h2>
          <div class="post-date">${escapeHTML(post.date || "")}</div>
          <div class="post-description">${escapeHTML(post.description || "")}</div>
          ${resourceURL ? `<a class="post-resource" href="${escapeHTML(resourceURL)}" target="_blank" rel="noopener noreferrer">▣ View resource</a>` : ""}
          ${appURL ? `<a class="open-app" href="${escapeHTML(appURL)}" target="_blank" rel="noopener noreferrer">Open App ↗</a>` : ""}
        </div>
        <div class="post-footer">
          <div><span aria-label="Likes">♡</span><span aria-label="Comments">○</span></div>
          <div><span aria-label="Share">↗</span></div>
        </div>
      </article>`;
  }).join("");
}

document.getElementById("searchButton").addEventListener("click", () => {
  const searchBar = document.getElementById("searchBar");
  searchBar.classList.toggle("visible");
  if (searchBar.classList.contains("visible")) searchInput.focus();
});

searchInput.addEventListener("input", () => {
  const term = searchInput.value.trim().toLowerCase();
  const filtered = posts.filter(post =>
    `${post.title || ""} ${post.description || ""}`.toLowerCase().includes(term)
  );
  renderPosts(filtered);
});

const drawerBackdrop = document.getElementById("drawerBackdrop");
document.getElementById("menuButton").addEventListener("click", () => {
  drawerBackdrop.classList.add("open");
});
document.getElementById("closeMenu").addEventListener("click", () => {
  drawerBackdrop.classList.remove("open");
});
drawerBackdrop.addEventListener("click", event => {
  if (event.target === drawerBackdrop) drawerBackdrop.classList.remove("open");
});
document.querySelectorAll(".drawer a").forEach(link => {
  link.addEventListener("click", () => drawerBackdrop.classList.remove("open"));
});

document.getElementById("shareButton").addEventListener("click", async () => {
  const shareData = { title: "SmartToolsHub", text: "Discover useful apps on SmartToolsHub.", url: location.href };
  try {
    if (navigator.share) await navigator.share(shareData);
    else if (navigator.clipboard) {
      await navigator.clipboard.writeText(location.href);
      alert("Website link copied.");
    } else {
      alert("Copy the website address from your browser.");
    }
  } catch (error) {
    if (error.name !== "AbortError") alert("Unable to share right now.");
  }
});

document.getElementById("year").textContent = new Date().getFullYear();
renderPosts(posts);
