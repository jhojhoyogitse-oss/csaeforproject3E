// Week 5 Lab: Baccuit NHS Connect server
const express = require("express");
const app = express();
const PORT = 3001;

// Step 2: middleware - logger that sees every request
function logger(req, res, next) {
  console.log(`${req.method} ${req.url}`);
  next(); // without next() the browser loads forever
}
app.use(logger);

// Step 3: serve the portal (public/index.html, styles.css, main.js, images)
app.use(express.static("public"));

// Step 4: GET / -> plain text. It sits BELOW express.static, so public/index.html
// answers first and this line only runs if there is no index.html.
app.get("/", (req, res) => {
  res.send("Hello from Express");
});

// Step 4: first routes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Step 5: the notices list (same data as notices.json, kept in memory)
const notices = require("./notices.json");

app.get("/api/notices", (req, res) => {
  res.json(notices);
});

// Step 6: route parameter - one notice by id
app.get("/api/notices/:id", (req, res) => {
  const id = Number(req.params.id); // URL values are strings
  const notice = notices.find((n) => n.id === id);
  if (!notice) {
    return res.status(404).json({ error: "Notice not found" });
  }
  res.json(notice);
});

// Step 7: query string - /api/search?term=enroll
app.get("/api/search", (req, res) => {
  const term = (req.query.term || "").toLowerCase();
  const found = notices.filter((n) => n.title.toLowerCase().includes(term));
  res.json(found);
});

// Step 8: a route that fails on purpose, for testing the error handler
app.get("/api/boom", () => {
  throw new Error("test error");
});

// 404 handler: after all routes
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Error handler: FOUR parameters
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

app.listen(PORT, () => console.log(`Running at http://localhost:${PORT}`));
