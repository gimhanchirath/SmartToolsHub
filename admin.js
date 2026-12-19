import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, query, orderBy, onSnapshot, addDoc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);
let activeUser = null;
let postsUnsubscribe = null;
let editingId = null;

function setStatus(id, message, isError=false) {
  const el = $(id); el.textContent = message; el.classList.toggle("error", isError);
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function safeURL(value, required=false) {
  if (!value && !required) return "";
  try { const u = new URL(value); return ["http:","https:"].includes(u.protocol) ? u.href : null; }
  catch { return null; }
}
function showLogin() {
  $("loginView").hidden = false; $("dashboardView").hidden = true;
  if (postsUnsubscribe) { postsUnsubscribe(); postsUnsubscribe = null; }
}
function showDashboard(user) {
  $("loginView").hidden = true; $("dashboardView").hidden = false;
  $("signedInAs").textContent = `Signed in as ${user.email || "authorized administrator"}`;
  startPostsListener();
}
async function verifyAdmin(user) {
  const adminSnap = await getDoc(doc(db, "admins", user.uid));
  return adminSnap.exists() && adminSnap.data().active === true;
}

onAuthStateChanged(auth, async user => {
  activeUser = user;
  if (!user) { showLogin(); return; }
  try {
    const allowed = await verifyAdmin(user);
    if (!allowed) {
      await signOut(auth);
      showLogin();
      setStatus("loginStatus", "This account is not authorized as a SmartToolsHub admin.", true);
      return;
    }
    showDashboard(user);
  } catch (error) {
    console.error(error);
    await signOut(auth);
    showLogin();
    setStatus("loginStatus", "Could not verify admin access. Check Firebase setup and Firestore rules.", true);
  }
});

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("loginButton"); button.disabled = true;
  setStatus("loginStatus", "Signing in...");
  try {
    await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
    $("password").value = "";
  } catch (error) {
    console.error(error);
    setStatus("loginStatus", "Sign-in failed. Check your email/password and Firebase Authentication setup.", true);
  } finally { button.disabled = false; }
});

$("logoutButton").addEventListener("click", async () => {
  try { await signOut(auth); setStatus("loginStatus", "You have signed out."); }
  catch (error) { console.error(error); }
});

function startPostsListener() {
  if (postsUnsubscribe) postsUnsubscribe();
  postsUnsubscribe = onSnapshot(query(collection(db, "posts"), orderBy("createdAt", "desc")), snapshot => {
    const posts = snapshot.docs.map(d => ({id:d.id,...d.data()}));
    $("postCount").textContent = `${posts.length} POSTS`;
    if (!posts.length) { $("adminPosts").innerHTML = '<p class="empty">No posts yet. Add your first app above.</p>'; return; }
    $("adminPosts").innerHTML = posts.map(p => `
      <div class="post-row">
        <div><b>${escapeHTML(p.title)}</b><small>${p.published ? "Published" : "Draft"} · ${escapeHTML(p.appUrl || "")}</small></div>
        <div class="row-actions"><button class="secondary" data-edit="${escapeHTML(p.id)}">Edit</button><button class="danger" data-delete="${escapeHTML(p.id)}">Delete</button></div>
      </div>`).join("");
    $("adminPosts").querySelectorAll("[data-edit]").forEach(btn => btn.addEventListener("click", () => {
      const post = posts.find(p => p.id === btn.dataset.edit); if (post) beginEdit(post);
    }));
    $("adminPosts").querySelectorAll("[data-delete]").forEach(btn => btn.addEventListener("click", async () => {
      const id = btn.dataset.delete;
      if (!confirm("Delete this post permanently?")) return;
      try { await deleteDoc(doc(db,"posts",id)); setStatus("formStatus","Post deleted."); }
      catch (error) { console.error(error); setStatus("formStatus","Delete failed. Check admin permissions.",true); }
    }));
  }, error => {
    console.error(error); $("adminPosts").innerHTML = '<p class="empty">Could not load posts. Check Firestore security rules.</p>';
  });
}

function beginEdit(post) {
  editingId = post.id;
  $("formHeading").textContent = "Edit post";
  $("saveButton").textContent = "Update Post";
  $("cancelEditButton").hidden = false;
  $("title").value = post.title || "";
  $("date").value = post.date || "";
  $("description").value = post.description || "";
  $("image").value = post.image || "";
  $("appUrl").value = post.appUrl || "";
  $("resourceUrl").value = post.resourceUrl || "";
  $("published").checked = post.published === true;
  window.scrollTo({top:0,behavior:"smooth"});
}
function resetForm() {
  editingId = null; $("postForm").reset(); $("published").checked = true;
  $("formHeading").textContent = "Add a new post";
  $("saveButton").textContent = "Save Post"; $("cancelEditButton").hidden = true;
}
$("cancelEditButton").addEventListener("click", resetForm);

$("postForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!activeUser) { setStatus("formStatus","Please sign in again.",true); return; }
  const appUrl = safeURL($("appUrl").value.trim(), true);
  const image = safeURL($("image").value.trim());
  const resourceUrl = safeURL($("resourceUrl").value.trim());
  if (!appUrl || image === null || resourceUrl === null) {
    setStatus("formStatus","Enter valid http:// or https:// links in the URL fields.",true); return;
  }
  const button = $("saveButton"); button.disabled = true;
  const data = {
    title: $("title").value.trim(),
    date: $("date").value.trim() || new Date().toLocaleDateString(),
    description: $("description").value.trim(),
    image: image || "",
    appUrl,
    resourceUrl: resourceUrl || "",
    published: $("published").checked,
    updatedAt: serverTimestamp()
  };
  if (!data.title) { button.disabled = false; setStatus("formStatus","App title is required.",true); return; }
  try {
    if (editingId) await updateDoc(doc(db,"posts",editingId), data);
    else await addDoc(collection(db,"posts"), {...data,createdAt:serverTimestamp()});
    resetForm(); setStatus("formStatus", "Post saved successfully.");
  } catch (error) {
    console.error(error); setStatus("formStatus","Save failed. Verify admin access and Firestore rules.",true);
  } finally { button.disabled = false; }
});
