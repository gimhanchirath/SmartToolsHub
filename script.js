import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore, collection, query, where, orderBy, onSnapshot } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const postFeed = document.getElementById("postFeed");
const searchInput = document.getElementById("searchInput");
let allPosts = [];

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[c]);
}
function validURL(value) {
  try { const u = new URL(value); return ["http:","https:"].includes(u.protocol) ? u.href : ""; }
  catch { return ""; }
}
function renderPosts(posts) {
  if (!posts.length) {
    postFeed.innerHTML = `<div class="empty-state"><div class="empty-symbol">✦</div><h2>Nothing posted yet</h2><p>Your app posts will appear here.<br>Check back soon for new apps.</p></div>`;
    return;
  }
  postFeed.innerHTML = posts.map(post => {
    const image = validURL(post.image || "");
    const appURL = validURL(post.appUrl || "");
    const resourceURL = validURL(post.resourceUrl || "");
    return `<article class="post-card">
      ${image ? `<img class="post-image" src="${escapeHTML(image)}" alt="${escapeHTML(post.title || "App cover")}" loading="lazy">` : `<div class="post-image"></div>`}
      <div class="post-body"><h2 class="post-title">${escapeHTML(post.title || "Untitled post")}</h2>
      <div class="post-date">${escapeHTML(post.date || "")}</div><div class="post-description">${escapeHTML(post.description || "")}</div>
      ${resourceURL ? `<a class="post-resource" href="${escapeHTML(resourceURL)}" target="_blank" rel="noopener noreferrer">▣ View resource</a>` : ""}
      ${appURL ? `<a class="open-app" href="${escapeHTML(appURL)}" target="_blank" rel="noopener noreferrer">Open App ↗</a>` : ""}</div>
      <div class="post-footer"><div><span>♡</span><span>○</span></div><div><span>↗</span></div></div></article>`;
  }).join("");
}
function applySearch() {
  const term = searchInput.value.trim().toLowerCase();
  renderPosts(allPosts.filter(p => `${p.title || ""} ${p.description || ""}`.toLowerCase().includes(term)));
}
onSnapshot(query(collection(db, "posts"), where("published", "==", true), orderBy("createdAt", "desc")),
  snapshot => {
    allPosts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    applySearch();
    document.getElementById("feedError").hidden = true;
  },
  error => {
    console.error("Firestore posts read failed:", error);
    document.getElementById("feedError").hidden = false;
    postFeed.innerHTML = "";
  }
);

document.getElementById("searchButton").addEventListener("click", () => {
  const bar = document.getElementById("searchBar");
  bar.classList.toggle("visible");
  if (bar.classList.contains("visible")) searchInput.focus();
});
searchInput.addEventListener("input", applySearch);
const backdrop = document.getElementById("drawerBackdrop");
document.getElementById("menuButton").addEventListener("click", () => backdrop.classList.add("open"));
document.getElementById("closeMenu").addEventListener("click", () => backdrop.classList.remove("open"));
backdrop.addEventListener("click", e => { if (e.target === backdrop) backdrop.classList.remove("open"); });
document.querySelectorAll(".drawer a").forEach(a => a.addEventListener("click", () => backdrop.classList.remove("open")));
document.getElementById("shareButton").addEventListener("click", async () => {
  try {
    if (navigator.share) await navigator.share({title:"SmartToolsHub",text:"Discover useful apps on SmartToolsHub.",url:location.href});
    else { await navigator.clipboard.writeText(location.href); alert("Website link copied."); }
  } catch (e) { if (e.name !== "AbortError") alert("Unable to share right now."); }
});
document.getElementById("year").textContent = new Date().getFullYear();
