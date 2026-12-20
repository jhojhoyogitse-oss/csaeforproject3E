const fs = require("fs");

function readNotices() {
  return JSON.parse(fs.readFileSync("notices.json", "utf8"));
}

function writeNotices(notices) {
  fs.writeFileSync("notices.json", JSON.stringify(notices, null, 2));
}

const [command, title, message] = process.argv.slice(2);

if (command === "list") {
  readNotices().forEach((n) => console.log(`${n.id}. ${n.title}: ${n.message}`));
} else if (command === "add") {
  if (!title || !message) {
    console.log('Usage: node cli.js add "Title" "Message"');
  } else {
    const notices = readNotices();
    const nextId = notices.length ? notices[notices.length - 1].id + 1 : 1;
    notices.push({ id: nextId, title, message });
    writeNotices(notices);
    console.log(`Added notice ${nextId}.`);
  }
} else {
  console.log('Commands: list | add "Title" "Message"');
}
