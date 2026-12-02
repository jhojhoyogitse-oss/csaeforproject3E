import { notices } from "./notices.js";

// ===== Step 5: arrow functions =====
const double = (n) => n * 2;
const greet = (name) => `Hello, ${name}`;
const isLong = (text) => text.length > 20;
// Uncomment to check, then remove again (Step 11):
// console.log(double(4), greet("Ana"), isLong("short")); // 8, Hello, Ana, false

// ===== Step 6: array methods =====
const items = [
  { name: "Coffee sachet", price: 8 },
  { name: "Biscuit", price: 12 },
  { name: "Softdrink", price: 25 },
  { name: "Candy", price: 2 },
];
const names = items.map((item) => item.name);
const cheap = items.filter((item) => item.price < 20);
const total = items.reduce((sum, item) => sum + item.price, 0);
// console.log(names, cheap, total); // 4 names, 3 items, 47

// ===== Step 7: destructuring and spread =====
const notice = { id: 1, title: "Library hours", pinned: false };
const { title } = notice;
const pinnedNotice = { ...notice, pinned: true };
// console.log(title, notice, pinnedNotice);

// ===== Step 9: render with the DOM =====
const list = document.querySelector("#list");

function render(items) {
  list.innerHTML = ""; // clear the old list first
  items.forEach((n) => {
    const li = document.createElement("li");
    li.textContent = `${n.title}: ${n.message}`;
    list.appendChild(li);
  });
}

render(notices);

// ===== Step 10: search as you type =====
const search = document.querySelector("#search");

search.addEventListener("input", () => {
  const text = search.value.toLowerCase();
  const matches = notices.filter((n) => n.title.toLowerCase().includes(text));
  render(matches);
});
