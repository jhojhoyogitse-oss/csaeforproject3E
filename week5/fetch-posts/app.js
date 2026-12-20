const statusEl = document.querySelector("#status");
const postsEl = document.querySelector("#posts");
const searchEl = document.querySelector("#search");
const retryEl = document.querySelector("#retry");
let allPosts = [];

function render(posts) {
  postsEl.innerHTML = "";
  posts.slice(0, 10).forEach((p) => {
    const card = document.createElement("article");
    const title = document.createElement("h3");
    title.textContent = p.title;
    const body = document.createElement("p");
    body.textContent = p.body;
    card.append(title, body);
    postsEl.appendChild(card);
  });
}

async function loadPosts() {
  statusEl.textContent = "Loading...";
  statusEl.className = "";
  retryEl.hidden = true;
  postsEl.innerHTML = "";
  try {
    const res = await fetch("https://jsonplaceholder.typicode.com/posts");
    if (!res.ok) throw new Error(`Server answered ${res.status}`);
    allPosts = await res.json();
    statusEl.textContent = "";
    render(allPosts);
  } catch (err) {
    console.error(err);
    statusEl.textContent = "Sorry, the posts could not be loaded. Please try again.";
    statusEl.className = "error";
    retryEl.hidden = false;
  }
}

// Optional challenge: filter the posts by title
searchEl.addEventListener("input", () => {
  const q = searchEl.value.trim().toLowerCase();
  render(allPosts.filter((p) => p.title.toLowerCase().includes(q)));
});

retryEl.addEventListener("click", loadPosts);
loadPosts();
