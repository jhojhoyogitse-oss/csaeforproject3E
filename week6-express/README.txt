CSAE 104 - Week 5 Lab: Your First Express Server
Baccuit NHS Connect (Campus Notices API)

FOLDER
  first-express/
    public/           index.html, styles.css, main.js, images
    notices.json      the notices data used by server.js
    students.json
    package.json
    server.js

=========================================================
A. SET UP (slide 3)  - open a terminal in VS Code
=========================================================
If you copy this folder as it is, you only need:

    cd first-express
    npm install
    npm ls express

To start from nothing instead (as in the slide):

    mkdir first-express
    cd first-express
    npm init -y
    npm install express
    mkdir public
    npm ls express

Expected:
    first-express@1.0.0
    `-- express@5.x.x

=========================================================
B. RUN THE SERVER (slide 4)
=========================================================
    node server.js
or  npm start

Expected:
    Running at http://localhost:3001

The terminal stays busy. Ctrl+C stops it.
Run it again after every change you save (or use: npx nodemon server.js).

=========================================================
C. TEST EVERY ROW (slide 14)
=========================================================
Open a SECOND terminal (keep the server running in the first one).
On Windows PowerShell use curl.exe instead of curl.

    curl -i http://localhost:3001/                          -> 200  your index.html page
    curl -i http://localhost:3001/api/health                -> 200  {"status":"ok"}
    curl -i http://localhost:3001/api/notices               -> 200  all 6 notices
    curl -i http://localhost:3001/api/notices/2             -> 200  notice 2 (Late enrollment until Dec 10)
    curl -i http://localhost:3001/api/notices/99            -> 404  {"error":"Notice not found"}
    curl -i http://localhost:3001/api/notices/abc           -> 404  {"error":"Notice not found"}
    curl -i "http://localhost:3001/api/search?term=enroll"  -> 200  only the enrollment notice
    curl -i "http://localhost:3001/api/search?term=CONTEST" -> 200  only "Contest sign-up"
    curl -i http://localhost:3001/api/search                -> 200  all 6 notices
    curl -i "http://localhost:3001/api/search?term=zzz"     -> 200  []   (no match is not an error)
    curl -i http://localhost:3001/nope                      -> 404  {"error":"Route not found"}
    curl -i http://localhost:3001/api/boom                  -> 500  {"error":"Something went wrong"}

Note: the slide uses term=lib because its sample data has "Library hours extended".
This project's notices have no "lib", so use term=enroll or term=contest.

The first terminal should print one line per request, for example:
    GET /api/notices
    GET /api/notices/2
and, for /api/boom, the full "Error: test error" details.

You can also open these in the browser:
    http://localhost:3001/                 the portal (Baccuit NHS Connect)
    http://localhost:3001/api/notices      JSON

=========================================================
D. YOU ARE DONE WHEN (slide 16)
=========================================================
[ ] node server.js prints Running at http://localhost:3001
[ ] the terminal logs one line for every request
[ ] /index.html shows your styled page, and you can explain who answers /
[ ] /api/notices, /api/notices/2 and /api/search?term=enroll return the right JSON
[ ] /api/notices/99 and /nope return 404, and /api/boom returns 500
[ ] you can explain why handler order matters

=========================================================
E. IF SOMETHING GOES WRONG (slide 15)
=========================================================
Page loads forever          -> a middleware is missing next()
/api/notices/2 gives 404    -> use Number(req.params.id)
HTML error page shows       -> error handler needs 4 parameters (err, req, res, next)
Your change does nothing    -> Ctrl+C, then node server.js again
"EADDRINUSE" error          -> the server is already running in another terminal; close it first
