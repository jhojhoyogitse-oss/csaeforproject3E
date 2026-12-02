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
