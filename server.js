const express = require("express");
const fs = require("fs");
const app = express();

app.use(express.json());
app.use(express.static("public"));

const USERS_FILE = "data/users.json";
const DATA_FILE = "data/data.json";
const CHAT_FILE = "data/chat.json";

if (!fs.existsSync("data")) fs.mkdirSync("data");

if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(USERS_FILE, JSON.stringify({
    admin: { password: "admin123", role: "admin" }
  }, null, 2));
}

if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify({}, null, 2));
if (!fs.existsSync(CHAT_FILE)) fs.writeFileSync(CHAT_FILE, JSON.stringify({}, null, 2));

function read(file) {
  return JSON.parse(fs.readFileSync(file));
}

function save(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const users = read(USERS_FILE);

  if (!users[username] || users[username].password !== password) {
    return res.status(401).send("Falsch");
  }

  res.json({ success: true, role: users[username].role });
});

app.get("/drivers", (req, res) => {
  const users = read(USERS_FILE);
  const drivers = Object.keys(users).filter(u => users[u].role === "driver");
  res.json(drivers);
});

app.post("/drivers", (req, res) => {
  const { username, password } = req.body;
  const users = read(USERS_FILE);

  if (!username || !password) {
    return res.status(400).send("Fehlende Daten");
  }

  if (users[username]) {
    return res.status(400).send("Fahrer existiert bereits");
  }

  users[username] = {
    password,
    role: "driver"
  };

  save(USERS_FILE, users);
  res.send("ok");
});

app.delete("/drivers/:username", (req, res) => {
  const username = req.params.username;

  const users = read(USERS_FILE);
  const data = read(DATA_FILE);
  const chat = read(CHAT_FILE);

  if (users[username] && users[username].role === "driver") {
    delete users[username];
  }

  if (data[username]) delete data[username];
  if (chat[username]) delete chat[username];

  save(USERS_FILE, users);
  save(DATA_FILE, data);
  save(CHAT_FILE, chat);

  res.send("deleted");
});

app.post("/save", (req, res) => {
  const { username, data } = req.body;
  const db = read(DATA_FILE);
  const today = new Date().toISOString().split("T")[0];

  if (!db[username]) db[username] = {};
  if (!db[username][today]) db[username][today] = [];

  db[username][today].push(data);
  save(DATA_FILE, db);

  res.send("ok");
});

app.get("/data/:username", (req, res) => {
  const db = read(DATA_FILE);
  res.json(db[req.params.username] || {});
});

app.get("/data", (req, res) => {
  res.json(read(DATA_FILE));
});

app.delete("/data/:username/:date", (req, res) => {
  const db = read(DATA_FILE);
  const { username, date } = req.params;

  if (db[username]) {
    delete db[username][date];
    save(DATA_FILE, db);
  }

  res.send("deleted");
});

app.post("/chat/send", (req, res) => {
  const { username, from, message } = req.body;
  const chat = read(CHAT_FILE);

  if (!chat[username]) chat[username] = [];

  chat[username].push({
    from,
    message,
    time: new Date().toLocaleString("de-DE")
  });

  save(CHAT_FILE, chat);
  res.send("ok");
});

app.get("/chat/:username", (req, res) => {
  const chat = read(CHAT_FILE);
  res.json(chat[req.params.username] || []);
});

app.listen(3000, () => console.log("Server running"));