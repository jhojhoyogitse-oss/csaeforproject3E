const list = document.querySelector(".notices");
const search = document.querySelector("#search");
const status = document.querySelector("#notices-status");
const retry = document.querySelector("#notices-retry");
let notices = [];
const postMsg = document.querySelector("#post-msg");
const ticker = document.querySelector("#ticker");
const tickerInner = document.querySelector("#ticker-inner");

// Week 6: notices now live in the Express API (server.js), not in notices.json or localStorage.
// On http://localhost:3001 the address is relative; from Live Server it points at the API on port 3001.
const API = location.port === "3001" ? "/api/notices" : "http://localhost:3001/api/notices";
const LABELS = {
  general: "General Announcement", suspension: "Class Suspension", enrollment: "Enrollment",
  academic: "Academic Updates", activities: "School Activities", events: "Events and Celebrations", advisory: "Advisory",
};
let editingId = null;                                // id of the notice being edited

// If the server is not running, the page quietly switches to an offline copy of the API (same rules, saved in this browser)
// so it still works. As soon as the server is running, the real API is used again.
let offline = false;
const OKEY = "baccuit-offline-notices";
const SEED = [
  ["enrollment", true, "Late enrollment is open", "Late enrollment is open until Friday at the school office. Bring your documents.", 20],
  ["academic", false, "Periodical exam schedule", "The examination schedule will be posted here and on the school bulletin board.", 19],
  ["activities", false, "Intramurals practice", "Teams practice after classes this week. Check with your adviser for the schedule.", 18],
  ["advisory", false, "Reminder for students and parents", "Please wear the complete uniform and bring your school ID every day.", 17],
  ["suspension", false, "Class suspension notices", "When classes are suspended, the announcement will appear here first.", 16],
  ["events", false, "Recognition ceremony", "Honor students will be recognized at the end of the grading period.", 15],
  ["general", false, "Update your contact details", "Please give your adviser your updated address and contact number.", 14],
].map(([category, pinned, title, message, d], i) => ({ id: i + 1, category, pinned, title, message, createdAt: `2026-11-${d}T08:00:00.000Z` }));
let store = null;
const getStore = () => {
  if (store) return store;
  try { store = JSON.parse(localStorage.getItem(OKEY)); } catch (e) {}
  return (store = store && store.list ? store : { list: SEED, next: 8 });
};
const saveStore = () => { try { localStorage.setItem(OKEY, JSON.stringify(store)); } catch (e) {} };
function offlineFetch(url, opts = {}) {
  const m = String(url).match(/\/api\/notices(?:\/(\d+))?/);
  const reply = (status, data) => ({ ok: status < 400, status, json: async () => JSON.parse(JSON.stringify(data)) });
  const s = getStore(), id = m && m[1] && Number(m[1]), method = opts.method || "GET";
  let body; try { body = opts.body ? JSON.parse(opts.body) : undefined; } catch (e) { return reply(400, { error: "Body must be valid JSON." }); }
  const bad = (b) => {
    const { title, message, category } = b || {};
    if (typeof title !== "string" || title.trim() === "") return "Title is required.";
    if (typeof message !== "string" || message.trim() === "") return "Message is required.";
    if (title.trim().length > 100) return "Title must be 100 characters or fewer.";
    if (message.trim().length > 200) return "Message must be 200 characters or fewer.";
    if (category !== undefined && !LABELS[category]) return "Category is not valid.";
    return null;
  };
  const found = s.list.find((n) => n.id === id);
  if (method === "GET") return id ? (found ? reply(200, found) : reply(404, { error: "Notice not found." })) : reply(200, s.list);
  if (method === "POST") {
    const p = bad(body); if (p) return reply(400, { error: p });
    const n = { id: s.next++, category: body.category || "general", pinned: false, title: body.title.trim(), message: body.message.trim(), createdAt: new Date().toISOString() };
    s.list.push(n); saveStore(); return reply(201, n);
  }
  if (!found) return reply(404, { error: "Notice not found." });
  if (method === "PUT") {
    const p = bad(body); if (p) return reply(400, { error: p });
    Object.assign(found, { title: body.title.trim(), message: body.message.trim(), updatedAt: new Date().toISOString() });
    if (body.category) found.category = body.category;
    saveStore(); return reply(200, found);
  }
  s.list = s.list.filter((n) => n.id !== id); saveStore(); return reply(204, null);
}
// try the real server first; only a network failure (server off) switches to the offline copy
async function apiFetch(url, opts) {
  if (!offline) {
    try { return await fetch(url, opts); } catch (e) { offline = true; }
  }
  return offlineFetch(url, opts);
}

// one helper for every request: returns the JSON (or null for 204) and throws the API's error message
async function api(method, id, body) {
  const res = await apiFetch(id ? `${API}/${id}` : API, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Server answered ${res.status}`);
  return data;
}

// API notice -> what render() draws
const toView = (n) => ({
  id: n.id, cls: n.category, label: LABELS[n.category] || LABELS.general, title: n.title, message: n.message,
  pinned: n.pinned, posted: true, edited: Boolean(n.updatedAt),
  date: new Date(n.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
});
const byNewest = (x, y) => new Date(y.createdAt) - new Date(x.createdAt);
const allNotices = () => [
  ...notices.filter((n) => n.pinned).sort(byNewest),
  ...notices.filter((n) => !n.pinned).sort(byNewest),
].map(toView);
function closeMenus() {
  document.querySelectorAll(".card-menu").forEach((m) => { m.hidden = true; });
  document.querySelectorAll(".card-menu-btn").forEach((b) => b.setAttribute("aria-expanded", "false"));
}
document.addEventListener("click", closeMenus);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenus(); });

// Edit and Delete buttons on every notice (no log in yet)
function addOwnerTools(article, n) {
  const bar = document.createElement("div");
  bar.className = "owner-actions";
  const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PEN = '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>';
  const BIN = '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>';

  const edit = document.createElement("button");
  edit.type = "button"; edit.className = "owner-btn";
  edit.innerHTML = `${icon(PEN)}<span>Edit</span>`;
  edit.setAttribute("aria-label", `Edit ${n.title}`);
  edit.addEventListener("click", () => { editingId = n.id; refresh(); });

  const del = document.createElement("button");
  del.type = "button"; del.className = "owner-btn danger";
  del.innerHTML = `${icon(BIN)}<span>Delete</span>`;
  del.setAttribute("aria-label", `Delete ${n.title}`);
  const label = del.querySelector("span");
  let timer;
  del.addEventListener("click", () => {            // first press asks to confirm, second press deletes
    if (del.dataset.confirm) { clearTimeout(timer); deletePosted(n.id); return; }
    del.dataset.confirm = "1";
    label.textContent = "Confirm?";
    timer = setTimeout(() => { delete del.dataset.confirm; label.textContent = "Delete"; }, 3000);
  });

  bar.append(edit, del);
  article.append(bar);
}

// the card turns into a small form while you edit it
function editCard(n) {
  const art = document.createElement("article");
  art.className = `notice posted ${n.cls}`;
  const f = document.createElement("form");
  f.className = "edit-form";

  const field = (text, el) => {
    const label = document.createElement("label");
    label.append(text, el);
    return label;
  };
  const title = document.createElement("input");
  title.type = "text"; title.maxLength = 60; title.required = true; title.value = n.title;
  const category = document.createElement("select");
  category.innerHTML = document.querySelector("#n-cat").innerHTML;
  category.value = n.cls;
  const message = document.createElement("textarea");
  message.rows = 3; message.maxLength = 200; message.required = true; message.value = n.message;

  const save = document.createElement("button");
  save.type = "submit"; save.textContent = "Save";
  const cancel = document.createElement("button");
  cancel.type = "button"; cancel.className = "btn-plain"; cancel.textContent = "Cancel";
  const actions = document.createElement("div");
  actions.className = "edit-actions";
  actions.append(save, cancel);

  f.append(field("Title", title), field("Category", category), field("Message", message), actions);
  art.append(f);

  cancel.addEventListener("click", () => { editingId = null; refresh(); });
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    try {
      const updated = await api("PUT", n.id, { title: title.value, message: message.value, category: category.value });
      notices = notices.map((x) => (x.id === updated.id ? updated : x));
      editingId = null;
      changed();
      if (postMsg) postMsg.textContent = "Your notice was updated.";
    } catch (err) {
      if (postMsg) postMsg.textContent = err.message;
    }
  });
  return art;
}

async function deletePosted(id) {
  try {
    await api("DELETE", id);
    notices = notices.filter((n) => n.id !== id);
    changed();
    if (postMsg) postMsg.textContent = "Your notice was deleted.";
  } catch (err) {
    if (postMsg) postMsg.textContent = err.message;
  }
}
// the moving strip of announcements under the hero
function updateTicker() {
  if (!ticker) return;
  const items = allNotices();
  if (!items.length) { ticker.hidden = true; return; }
  const make = (hidden) => items.map((n) => {
    const s = document.createElement("span");
    s.className = "ticker-item";
    const b = document.createElement("b");
    b.textContent = `${n.label}: `;
    s.append(b, n.title);
    if (hidden) s.setAttribute("aria-hidden", "true");
    return s;
  });
  tickerInner.replaceChildren(...make(false), ...make(true));   // two copies make a seamless loop
  tickerInner.style.setProperty("--dur", `${Math.max(20, items.length * 7)}s`);
  ticker.hidden = false;
}
function changed() { refresh(); updateTicker(); }
function refresh() {
  const text = search.value.toLowerCase();
  render(allNotices().filter((n) => n.title.toLowerCase().includes(text)));
}

function render(items) {
  list.innerHTML = "";               // clear the old list first
  items.forEach((n, idx) => {
    if (n.posted && n.id === editingId) {            // this notice is being edited
      const card = editCard(n);
      list.appendChild(card);
      card.querySelector("input").focus();
      return;
    }
    const article = document.createElement("article");
    article.className = `notice ${n.pinned ? "pinned " : ""}${n.posted ? "posted " : ""}${n.cls}`;
    article.style.setProperty("--i", idx);            // for the one-by-one entrance

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = n.pinned ? `Pinned \u00b7 ${n.label}` : n.label;

    const h3 = document.createElement("h3");
    h3.textContent = n.title;

    const p = document.createElement("p");
    p.textContent = n.message;

    const small = document.createElement("small");
    small.textContent = `Posted ${n.date}${n.edited ? " \u00b7 edited" : ""}`;

    article.append(tag, h3, p, small);
    if (n.posted) addOwnerTools(article, n);        // Edit and Delete buttons
    list.appendChild(article);
  });
}

// Load the notices from the API, with a loading message and a friendly error
async function loadNotices() {
  offline = false;                                 // try the real server again (Try again button)
  if (status) { status.textContent = "Loading..."; status.className = ""; }
  if (retry) retry.hidden = true;
  search.disabled = true;
  list.innerHTML = "";
  try {
    const res = await apiFetch(API);
    if (!res.ok) throw new Error(`Server answered ${res.status}`);   // fetch does not fail on a 404 by itself
    notices = await res.json();
    if (status) status.textContent = "";
    search.disabled = false;
    changed();
    list.classList.add("animate");                 // cards come in one by one, only the first time
    setTimeout(() => list.classList.remove("animate"), 1800);
  } catch (err) {
    console.error(err);
    if (status) { status.textContent = "Sorry, the notices could not be loaded. Is the server running (npm run dev)?"; status.className = "error"; }
    if (retry) retry.hidden = false;
    search.disabled = false;
    changed();
  }
}
retry?.addEventListener("click", loadNotices);

// Post a notice: add it to Latest notices and save it in this browser
const noticeForm = document.querySelector("#notice-form");
if (noticeForm) {
  const cat = document.querySelector("#n-cat");

  noticeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!noticeForm.reportValidity()) return;
    try {
      const created = await api("POST", null, {
        category: cat.value,
        title: document.querySelector("#n-title").value,
        message: document.querySelector("#n-msg").value,
      });
      notices.push(created);
      noticeForm.reset();
      search.value = "";
      changed();
      postMsg.textContent = "Your notice was posted.";
      dispatchEvent(new CustomEvent("goto-view", { detail: "notices" }));   // switch to the Notices view
    } catch (err) {
      postMsg.textContent = err.message;
    }
  });
}
loadNotices();

search.addEventListener("input", refresh);

/* Splash screen: show once per browser session */
const splash = document.querySelector("#splash");
try { sessionStorage.setItem("splash", "1"); } catch (e) {}
let splashStarted = false;
function runSplash() {
  if (splashStarted) return;
  splashStarted = true;
  splash.classList.add("run");                              // start the animation
  setTimeout(() => splash.classList.add("hide"), 3000);     // fade out
  setTimeout(() => splash.remove(), 3600);
}
if (document.readyState === "complete") runSplash();
else { window.addEventListener("load", runSplash); setTimeout(runSplash, 3500); }

/* Theme toggle (light / dark). The page always opens in light mode. */
const root = document.documentElement;
const themeBtn = document.querySelector("#theme-toggle");

function setTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === "dark";
  themeBtn.setAttribute("aria-pressed", String(dark));
  themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
}

setTheme("light");   // the page always opens in light mode
themeBtn.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));

/* Log in / Sign up dialog (static for now) */
const dialog = document.querySelector("#auth");
const form = dialog.querySelector("form");
const msg = dialog.querySelector(".auth-msg");
const signupOnly = dialog.querySelector(".signup-only");
let mode = "login";

function setMode(next) {
  mode = next;
  const signup = mode === "signup";
  const label = signup ? "Sign up" : "Log in";
  dialog.querySelector("#auth-title").textContent = label;
  dialog.querySelector("#auth-submit").textContent = label;
  dialog.querySelector("#auth-switch-text").textContent = signup ? "Already have an account?" : "No account yet?";
  dialog.querySelector("#auth-switch").textContent = signup ? "Log in" : "Sign up";
  signupOnly.hidden = !signup;
  signupOnly.querySelector("input").required = signup;
  dialog.querySelector("#a-pass").autocomplete = signup ? "new-password" : "current-password";
  msg.textContent = "";
}

document.querySelectorAll("[data-auth]").forEach((b) =>
  b.addEventListener("click", () => { setMode(b.dataset.auth); dialog.showModal(); })
);
dialog.querySelector("#auth-switch").addEventListener("click", () => setMode(mode === "login" ? "signup" : "login"));
dialog.querySelector("#auth-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!form.reportValidity()) return;
  msg.textContent = "Demo only: no real account is created yet.";
  form.reset();
});

/* Gallery: choose pictures, shrink them, save in this browser (localStorage) */
const gGrid = document.querySelector("#gallery-grid");
const gInput = document.querySelector("#g-files");
const gMsg = document.querySelector(".gallery-msg");
const gEmpty = document.querySelector("#gallery-empty");
const gClear = document.querySelector("#g-clear");
const lightbox = document.querySelector("#lightbox");
const GKEY = "baccuit-gallery";

const gLoad = () => { try { return JSON.parse(localStorage.getItem(GKEY)) || []; } catch (e) { return []; } };
const gSave = (list) => { try { localStorage.setItem(GKEY, JSON.stringify(list)); return true; } catch (e) { return false; } };
let photos = gLoad();

function gRender() {
  gGrid.innerHTML = "";
  photos.forEach((p, i) => {
    const fig = document.createElement("figure");
    const open = document.createElement("button");
    open.type = "button"; open.className = "photo-open"; open.setAttribute("aria-label", `View ${p.name}`);
    const img = document.createElement("img");
    img.src = p.src; img.alt = p.name; img.loading = "lazy";
    open.append(img);
    open.addEventListener("click", () => {
      lightbox.querySelector("img").src = p.src;
      lightbox.querySelector("img").alt = p.name;
      lightbox.querySelector(".lightbox-cap").textContent = p.name;
      lightbox.showModal();
    });
    const cap = document.createElement("figcaption");
    cap.textContent = p.name;
    const rm = document.createElement("button");
    rm.type = "button"; rm.className = "photo-remove"; rm.textContent = "\u00d7"; rm.setAttribute("aria-label", `Remove ${p.name}`);
    rm.addEventListener("click", () => { photos.splice(i, 1); gSave(photos); gRender(); });
    fig.append(open, cap, rm);
    gGrid.append(fig);
  });
  gEmpty.hidden = photos.length > 0;
  gClear.hidden = photos.length === 0;
}

function shrink(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 900 / Math.max(img.width, img.height));
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        resolve(cv.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

gInput.addEventListener("change", async () => {
  gMsg.textContent = "";
  const files = [...gInput.files].filter((f) => f.type.startsWith("image/")).slice(0, 12);
  const before = photos.length;
  for (const f of files) {
    try { photos.push({ name: f.name.replace(/\.[^.]+$/, ""), src: await shrink(f) }); } catch (e) {}
  }
  if (!gSave(photos)) {
    photos = photos.slice(0, before);
    gMsg.textContent = "The browser storage is full. Remove some photos first.";
  }
  gInput.value = "";
  gRender();
});
gClear.addEventListener("click", () => {
  if (!confirm("Remove all photos from the gallery?")) return;
  photos = []; gSave(photos); gRender();
});
lightbox.querySelector("#lightbox-close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.close(); });
gRender();


/* Side navigator: open and close the drawer on phones */
const menuBtn = document.querySelector("#menu-toggle");
if (menuBtn) {
  const setNav = (open) => {
    document.body.classList.toggle("nav-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  menuBtn.addEventListener("click", () => setNav(!document.body.classList.contains("nav-open")));
  document.querySelector(".nav-backdrop").addEventListener("click", () => setNav(false));
  document.querySelectorAll("#site-nav a").forEach((a) => a.addEventListener("click", () => setNav(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setNav(false); });
  matchMedia("(min-width: 760px)").addEventListener("change", (e) => { if (e.matches) setNav(false); });
}

/* Impact: scroll progress bar, reveal on scroll, counting numbers */
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const progress = document.querySelector("#progress");
if (progress) {
  const setProgress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  };
  addEventListener("scroll", setProgress, { passive: true });
  setProgress();
}

if (!calm && "IntersectionObserver" in window) {
  document.documentElement.classList.add("js");
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); reveal.unobserve(e.target); } });
  }, { threshold: 0.1 });
  document.querySelectorAll("main > section:not(.welcome), aside").forEach((el) => { el.classList.add("reveal"); reveal.observe(el); });

  const stats = document.querySelector(".stats");
  if (stats) {
    const count = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      count.disconnect();
      stats.querySelectorAll("strong").forEach((el) => {
        const end = parseInt(el.textContent, 10);
        const t0 = performance.now();
        const tick = (t) => {
          const k = Math.min(1, (t - t0) / 1400);
          el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.5 });
    count.observe(stats);
  }
}

/* Phones: the top bar stays on screen, so tell the page how tall it is. Jumps from the menu or buttons then stop below it. */
{
  const bar = document.querySelector("header");
  const desktop = matchMedia("(min-width: 760px)");
  const setBarHeight = () => document.documentElement.style.setProperty("--hh", `${desktop.matches ? 0 : bar.offsetHeight + 8}px`);
  setBarHeight();
  addEventListener("resize", setBarHeight);
  addEventListener("load", setBarHeight);
  document.fonts?.ready.then(setBarHeight);
  if (window.ResizeObserver) new ResizeObserver(setBarHeight).observe(bar);   // follows the bar if it wraps or changes size
}

/* Menu views: pressing Post, Notices, Gallery... shows only that section */
{
  const VIEWS = {
    home: ["main > section", "#ticker", "#deadlines"], post: ["#post"], notices: ["#notices"], gallery: ["#gallery"],
    about: ["#about"], facilities: ["#facilities"], deadlines: ["#deadlines"], contact: [],
  };
  const ALIAS = { top: "home", calendar: "deadlines" };
  const nameOf = (hash) => { const h = ALIAS[hash.replace("#", "")] || hash.replace("#", ""); return VIEWS[h] ? h : "home"; };
  const panels = document.querySelectorAll("main > section, #ticker, #deadlines");
  let current = null;
  const showView = (name) => {
    const on = new Set(VIEWS[name].flatMap((s) => [...document.querySelectorAll(s)]));
    panels.forEach((el) => el.classList.toggle("view-off", !on.has(el)));
    document.body.dataset.view = name;
    document.querySelectorAll("#site-nav a").forEach((a) => {
      if (nameOf(a.getAttribute("href")) === name) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (current !== null && current !== name) window.scrollTo(0, 0);
    current = name;
    try { history.replaceState(null, "", "#" + name); } catch (e) {}   // keeps the address in step, but never reloads the page
  };
  // handle the links ourselves so the page never reloads, even inside a preview frame
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute("href") === "#") return;
    e.preventDefault();
    showView(nameOf(a.getAttribute("href")));
  });
  addEventListener("hashchange", () => showView(nameOf(location.hash)));
  addEventListener("goto-view", (e) => showView(nameOf(e.detail)));
  showView(nameOf(location.hash));
}
