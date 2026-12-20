let notices = [];

const list = document.querySelector(".notices");
const search = document.querySelector("#search");

function render(items) {
  list.innerHTML = "";               // clear the old list first
  items.forEach((n) => {
    const article = document.createElement("article");
    article.className = `notice ${n.pinned ? "pinned " : ""}${n.cls}`;

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = n.pinned ? `Pinned \u00b7 ${n.label}` : n.label;

    const h3 = document.createElement("h3");
    h3.textContent = n.title;

    const p = document.createElement("p");
    p.textContent = n.message;

    const small = document.createElement("small");
    small.textContent = `Posted ${n.date}`;

    article.append(tag, h3, p, small);
    list.appendChild(article);
  });
}

const catFilter = document.querySelector("#cat-filter");

// Show the notices that match both the search text and the chosen category
function applyFilters() {
  const text = search.value.toLowerCase();
  const cat = catFilter.value;
  const matches = notices.filter((n) =>
    n.title.toLowerCase().includes(text) && (cat === "all" || n.cls === cat)
  );
  render(matches);
}

// Load the notices from notices.json with fetch
async function loadNotices() {
  list.innerHTML = "<p>Loading notices...</p>";
  try {
    const response = await fetch("notices.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    notices = await response.json();
    applyFilters();
  } catch (err) {
    list.innerHTML = "";
    const p = document.createElement("p");
    p.textContent = "Sorry, the notices could not be loaded.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "Try again";
    retry.addEventListener("click", loadNotices);
    list.append(p, retry);
  }
}

loadNotices();
search.addEventListener("input", applyFilters);
catFilter.addEventListener("change", applyFilters);

/* Post a notice: the new notice goes to the top of the list (not saved yet) */
const postForm = document.querySelector("#post-form");
const postMsg = document.querySelector(".post-msg");

postForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = postForm.elements.title.value.trim();
  const message = postForm.elements.message.value.trim();
  const select = postForm.elements.category;
  if (!title || !message) {
    postMsg.textContent = "Please fill in the title and the message.";
    return;
  }
  notices.unshift({
    id: Date.now(),
    cls: select.value,
    label: select.options[select.selectedIndex].text,
    title,
    message,
    date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
  });
  postForm.reset();
  search.value = "";
  catFilter.value = "all";
  applyFilters();
  postMsg.textContent = "Notice posted. It is now at the top of Latest notices.";
});

/* Splash screen: shows for 3 seconds every time the page is opened */
const splash = document.querySelector("#splash");
let splashStarted = false;
function runSplash() {
  if (splashStarted) return;
  splashStarted = true;
  splash.classList.add("run");                              // start the animation
  setTimeout(() => {                                        // after 3 seconds:
    splash.classList.add("hide");                           // fade the splash out
    showGate();                                             // then show the log in dialog (or go straight in if signed in)
  }, 3000);
}
// Log out brings the splash back for 3 seconds, then the log in dialog
function showSplash() {
  splashStarted = false;
  splash.classList.remove("run", "hide");
  void splash.offsetWidth;                                  // restart the animation
  runSplash();
}
if (document.readyState === "complete") runSplash();
else { window.addEventListener("load", runSplash); setTimeout(runSplash, 3500); }

/* Theme toggle (light / dark). The header button and the log in dialog button share one theme.
   The visitor's choice is remembered in this browser; the first visit opens in light mode. */
const root = document.documentElement;
const themeBtns = document.querySelectorAll("#theme-toggle, #auth-theme");
const THEME_KEY = "baccuit-theme";

function setTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === "dark";
  themeBtns.forEach((b) => {
    b.setAttribute("aria-pressed", String(dark));
    b.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  });
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
}

let savedTheme = "light";
try { savedTheme = localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light"; } catch (e) {}
setTheme(savedTheme);
themeBtns.forEach((b) => b.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark")));

/* Log in / Sign up gate: an account is needed before the site can be used.
   Demo only: accounts are kept in this browser (localStorage) until the API is ready. */
const dialog = document.querySelector("#auth");
const form = dialog.querySelector("form");
const panel = dialog.querySelector(".auth-panel");
const art = dialog.querySelector(".auth-art");
const msg = dialog.querySelector(".auth-msg");
const tabs = dialog.querySelectorAll("[role=tab]");
const signupOnly = dialog.querySelectorAll(".signup-only");
const nameInput = dialog.querySelector("#a-name");
const passInput = dialog.querySelector("#a-pass");
const eye = dialog.querySelector("#a-eye");
const strength = dialog.querySelector(".strength");
const strengthText = dialog.querySelector(".strength-text");
const bars = dialog.querySelectorAll(".bars i");
const success = dialog.querySelector(".auth-success");
const userName = document.querySelector("#user-name");
const logoutBtn = document.querySelector("#logout");
const pageParts = document.querySelectorAll("header, main, aside, footer");
const AKEY = "baccuit-accounts";
const SKEY = "baccuit-session";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TEXT = {
  login:  { title: "Welcome back",        intro: "Log in to read notices, the calendar and the gallery.", submit: "Log in" },
  signup: { title: "Create your account", intro: "Register once to use Baccuit NHS Connect.",              submit: "Create account" },
};
let mode = "login";
let locked = true;
let busy = false;

const accounts = () => { try { return JSON.parse(localStorage.getItem(AKEY)) || []; } catch (e) { return []; } };
const saveAccounts = (list) => { try { localStorage.setItem(AKEY, JSON.stringify(list)); return true; } catch (e) { return false; } };
const setSession = (email) => { try { email ? localStorage.setItem(SKEY, email) : localStorage.removeItem(SKEY); } catch (e) {} };
function signedInAccount() {
  try { const email = localStorage.getItem(SKEY); return accounts().find((a) => a.email === email) || null; }
  catch (e) { return null; }
}

function hidePassword() {
  passInput.type = "password";
  eye.setAttribute("aria-pressed", "false");
  eye.setAttribute("aria-label", "Show password");
}

function updateStrength() {
  const v = passInput.value;
  let level = 0;
  if (v.length >= 6) {
    level = 1 + (v.length >= 10) + (/[a-z]/.test(v) && /[A-Z]/.test(v)) + (/\d/.test(v) || /[^A-Za-z0-9]/.test(v));
  }
  const lit = v ? Math.max(level, 1) : 0;
  bars.forEach((b, i) => b.classList.toggle("on", i < lit));
  strength.dataset.level = v ? String(level) : "";
  strengthText.textContent = v ? ["Too short, use at least 6 characters", "Weak", "Fair", "Good", "Strong"][level] : "Use at least 6 characters";
}

function setMode(next) {
  mode = next;
  const signup = mode === "signup";
  dialog.dataset.mode = mode;
  tabs.forEach((t) => {
    const on = t.dataset.mode === mode;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
  });
  dialog.querySelector("#auth-title").textContent = TEXT[mode].title;
  dialog.querySelector(".auth-intro").textContent = TEXT[mode].intro;
  dialog.querySelector("#auth-submit").textContent = TEXT[mode].submit;
  signupOnly.forEach((el) => { el.inert = !signup; });   // hidden parts cannot be tabbed to
  nameInput.required = signup;
  passInput.autocomplete = signup ? "new-password" : "current-password";
  hidePassword();
  msg.textContent = "";
  msg.classList.remove("error");
}

function setLocked(on) {
  locked = on;
  pageParts.forEach((el) => { el.inert = on; });   // nothing behind the dialog can be clicked or tabbed to
}

function updateHeader() {
  const acc = signedInAccount();
  userName.hidden = logoutBtn.hidden = !acc;
  userName.textContent = acc ? acc.name : "";
}

function showGate() {
  updateHeader();
  if (signedInAccount()) { setLocked(false); return; }
  setLocked(true);
  busy = false;
  success.hidden = true;
  setMode("login");
  if (!dialog.open) dialog.showModal();
}

function fail(text) {
  msg.textContent = text;
  msg.classList.add("error");
  panel.classList.remove("shake");
  void panel.offsetWidth;            // restart the shake animation
  panel.classList.add("shake");
}

function welcome(name, isNew) {
  busy = true;
  success.querySelector(".auth-success-title").textContent = `${isNew ? "Welcome" : "Welcome back"}, ${name.split(" ")[0]}!`;
  success.hidden = false;
  success.classList.remove("play");
  void success.offsetWidth;
  success.classList.add("play");
  setTimeout(() => {
    form.reset(); updateStrength(); hidePassword();
    msg.textContent = ""; msg.classList.remove("error");
    setLocked(false);
    updateHeader();
    dialog.close();
    success.hidden = true;
    busy = false;
  }, reduceMotion ? 700 : 1500);
}

tabs.forEach((t) => {
  t.addEventListener("click", () => setMode(t.dataset.mode));
  t.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const other = [...tabs].find((x) => x !== t);
    setMode(other.dataset.mode);
    other.focus();
  });
});
eye.addEventListener("click", () => {
  const show = passInput.type === "password";
  passInput.type = show ? "text" : "password";
  eye.setAttribute("aria-pressed", String(show));
  eye.setAttribute("aria-label", show ? "Hide password" : "Show password");
});
passInput.addEventListener("input", updateStrength);

/* The rays on the brand panel lean toward the mouse */
if (!reduceMotion) {
  dialog.addEventListener("pointermove", (e) => {
    const r = dialog.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    art.style.setProperty("--tilt", `${(x * 36).toFixed(1)}deg`);
  });
  dialog.addEventListener("pointerleave", () => art.style.setProperty("--tilt", "0deg"));
}

dialog.addEventListener("cancel", (e) => e.preventDefault());                   // Esc cannot skip the gate
dialog.addEventListener("close", () => { if (locked) dialog.showModal(); });    // safety net

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (busy || !form.reportValidity()) return;
  const data = new FormData(form);
  const email = String(data.get("email")).trim().toLowerCase();
  const password = String(data.get("password"));
  const list = accounts();
  const found = list.find((a) => a.email === email);
  let acc;

  if (mode === "signup") {
    const name = String(data.get("name")).trim();
    if (!name) return fail("Please enter your full name.");
    if (found) return fail("This email already has an account. Use the Log in tab.");
    acc = { name, email, password };
    list.push(acc);
    if (!saveAccounts(list)) return fail("The account could not be saved in this browser.");
  } else {
    if (!found || found.password !== password) return fail("Wrong email or password. Check them and try again.");
    acc = found;
  }

  setSession(email);
  welcome(acc.name, mode === "signup");
});

logoutBtn.addEventListener("click", () => {
  setSession(null);
  window.scrollTo(0, 0);
  form.reset(); updateStrength(); hidePassword();
  updateHeader();
  setLocked(true);
  showSplash();                                  // Log out returns to the splash page
});

updateHeader();
setLocked(!signedInAccount());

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
