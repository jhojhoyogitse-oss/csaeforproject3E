// Week 6: Baccuit NHS Connect - Express server with an in-memory CRUD API for notices
const path = require("path");
const express = require("express");
const cors = require("cors");
const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Logger middleware: it must sit above the routes, or answered requests never reach it
function logger(req, res, next) {
  console.log(`${req.method} ${req.url}`);
  next(); // without next() the browser loads forever
}
app.use(logger);

// Serve the portal (public/index.html, styles.css, main.js, images)
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.send("Hello from Express");
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// The in-memory store: a copy of notices.json, so the file itself is never changed
let notices = [...require("./notices.json")];
let nextId = notices.reduce((max, n) => Math.max(max, n.id), 0) + 1;

// Returns an error message, or null when the notice is valid
function validateNotice(body) {
  const { title, message } = body || {};
  if (typeof title !== "string" || title.trim() === "") return "Title is required.";
  if (typeof message !== "string" || message.trim() === "") return "Message is required.";
  if (title.trim().length > 100) return "Title must be 100 characters or fewer.";
  return null;
}

// READ: all notices, or only those whose title matches ?search=
app.get("/api/notices", (req, res) => {
  const { search } = req.query;
  if (search) {
    return res.json(notices.filter((n) => n.title.toLowerCase().includes(String(search).toLowerCase())));
  }
  res.json(notices);
});

// READ: one notice by id
app.get("/api/notices/:id", (req, res) => {
  const notice = notices.find((n) => n.id === Number(req.params.id));
  if (!notice) return res.status(404).json({ error: "Notice not found." });
  res.json(notice);
});

// Kept from the earlier lab: /api/search?term=enroll
app.get("/api/search", (req, res) => {
  const term = (req.query.term || "").toLowerCase();
  res.json(notices.filter((n) => n.title.toLowerCase().includes(term)));
});

// CREATE
app.post("/api/notices", (req, res) => {
  const problem = validateNotice(req.body);
  if (problem) return res.status(400).json({ error: problem });

  const now = new Date();
  const notice = {
    id: nextId++,
    cls: "general",
    label: "General Announcement",
    title: req.body.title.trim(),
    message: req.body.message.trim(),
    date: now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    pinned: false,
    createdAt: now.toISOString(),
  };
  notices.push(notice);
  res.status(201).json(notice);
});

// UPDATE
app.put("/api/notices/:id", (req, res) => {
  const notice = notices.find((n) => n.id === Number(req.params.id));
  if (!notice) return res.status(404).json({ error: "Notice not found." });
  const problem = validateNotice(req.body);
  if (problem) return res.status(400).json({ error: problem });
  notice.title = req.body.title.trim();
  notice.message = req.body.message.trim();
  res.json(notice);
});

// DELETE
app.delete("/api/notices/:id", (req, res) => {
  const index = notices.findIndex((n) => n.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: "Notice not found." });
  notices.splice(index, 1);
  res.status(204).send();
});

// 404 handler: after all routes
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Error handler: FOUR parameters
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON in the request body." });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

app.listen(PORT, () => console.log(`Running at http://localhost:${PORT}`));
