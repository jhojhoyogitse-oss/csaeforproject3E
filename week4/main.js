import { notices } from "./notices.js";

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

render(notices);

search.addEventListener("input", () => {
  const text = search.value.toLowerCase();
  const matches = notices.filter((n) => n.title.toLowerCase().includes(text));
  render(matches);
});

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
