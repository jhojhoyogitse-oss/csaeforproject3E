# Baccuit NHS Connect: Notices API (Week 6)

CSAE 104 Web Programming, Project Checkpoint 1.
An Express server with a logger middleware, a static page, an in-memory CRUD API for notices, and a Postman collection that tests it.

## Run it

```bash
npm install
npm run dev
```

The terminal should print `Running at http://localhost:3001`. Open that address in the browser to see the portal. Stop the server with Ctrl+C.
`npm start` runs the same server without nodemon.

The notices live in memory, so they reset to the contents of `notices.json` every time the server restarts.

## Routes

| Method | Path | What it does | Status codes |
| --- | --- | --- | --- |
| GET | `/` | Serves the static page from `public/` | 200 |
| GET | `/api/health` | Returns `{ "status": "ok" }` | 200 |
| GET | `/api/notices` | Lists all notices. Add `?search=text` to filter by title | 200 |
| GET | `/api/notices/:id` | Returns one notice | 200, 404 |
| POST | `/api/notices` | Creates a notice from `{ "title", "message" }` | 201, 400 |
| PUT | `/api/notices/:id` | Updates a notice | 200, 400, 404 |
| DELETE | `/api/notices/:id` | Deletes a notice (empty body on success) | 204, 404 |

Validation: `title` and `message` are required, and `title` must be 100 characters or fewer. Errors are returned as JSON, for example `{ "error": "Title is required." }`.
Unknown routes return a JSON 404 (`{ "error": "Route not found" }`) from a handler registered last, and unexpected errors return a JSON 500 from an error handler with four parameters.

## Middleware order

The logger is registered before every route so that it prints one line (`METHOD /url`) for each request. If it were placed after the routes, any request that a route answers would never reach it.

## Test with Postman

1. Start the server (`npm run dev`).
2. In Postman, choose Import and select `Notices-API.postman_collection.json`.
3. Run the collection. It has 12 requests, and each one has `pm.test` checks (24 checks in total).
4. Restart the server before running it again, so the data starts from a known state.

The collection covers the failure cases: an empty title, a missing body, and an unknown id on GET, PUT and DELETE.

## Files

- `server.js`: the Express server
- `notices.json`: the starting notices data
- `public/`: the static portal page (HTML, CSS, JavaScript, images)
- `Notices-API.postman_collection.json`: the exported Postman collection (v2.1)
- `package.json`: scripts (`start`, `dev`) and dependencies (`express`, `cors`; `nodemon` for development)
