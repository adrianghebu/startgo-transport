const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

const DATA_DIR = path.join(__dirname, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const DRIVERS_DIR = path.join(DATA_DIR, "drivers");
const VEHICLES_DIR = path.join(DATA_DIR, "vehicles");
const NEWS_FILE = path.join(DATA_DIR, "news.json");

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(DRIVERS_DIR, { recursive: true });
fs.mkdirSync(VEHICLES_DIR, { recursive: true });

if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(
    USERS_FILE,
    JSON.stringify({
      admin: {
        password: "admin123",
        role: "admin"
      }
    }, null, 2)
  );
}

if (!fs.existsSync(NEWS_FILE)) {
  fs.writeFileSync(NEWS_FILE, JSON.stringify([], null, 2));
}

function readJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file));
}

function saveJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function safeName(name) {
  return String(name).replace(/[^a-zA-Z0-9_-]/g, "_");
}

function todayFolder() {
  return new Date().toISOString().slice(0, 10);
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const username = safeName(req.body.username || req.body.driver || "unknown");
    const type = req.body.uploadType || "general";
    const date = req.body.date || todayFolder();

    let dir = path.join(DATA_DIR, "uploads");

    if (type === "driver-documents") {
      dir = path.join(DRIVERS_DIR, username, "documents");
    }

    if (type === "workday-photo") {
      dir = path.join(DRIVERS_DIR, username, "workdays", date, "photos");
    }

    if (type === "salary") {
      dir = path.join(DRIVERS_DIR, username, "salary");
    }

    if (type === "vehicle") {
      const vehicle = safeName(req.body.vehicle);
      dir = path.join(VEHICLES_DIR, vehicle, "files");
    }

    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },

  filename(req, file, cb) {
    const time = new Date().toISOString().replace(/[:.]/g, "-");
    cb(null, `${time}-${file.originalname}`);
  }
});

const upload = multer({ storage });

app.post("/api/login", (req, res) => {
  const { username, password, role } = req.body;
  const users = readJson(USERS_FILE, {});

  if (!users[username] || users[username].password !== password) {
    return res.status(401).json({ error: "Falscher Benutzername oder Passwort" });
  }

  if (users[username].role !== role) {
    return res.status(403).json({ error: "Kein Zugriff" });
  }

  res.json({
    success: true,
    username,
    role: users[username].role
  });
});

app.post("/api/admin/create-driver", upload.fields([
  { name: "idCard", maxCount: 1 },
  { name: "license", maxCount: 1 },
  { name: "driverPhoto", maxCount: 1 }
]), (req, res) => {
  const { username, password, fullName, phone } = req.body;
  const users = readJson(USERS_FILE, {});

  if (!username || !password || !fullName) {
    return res.status(400).json({ error: "Bitte alle Pflichtfelder ausfüllen" });
  }

  if (users[username]) {
    return res.status(400).json({ error: "Fahrer existiert bereits" });
  }

  users[username] = {
    password,
    role: "driver",
    fullName,
    phone: phone || ""
  };

  saveJson(USERS_FILE, users);

  const driverDir = path.join(DRIVERS_DIR, safeName(username));
  fs.mkdirSync(path.join(driverDir, "documents"), { recursive: true });
  fs.mkdirSync(path.join(driverDir, "salary"), { recursive: true });
  fs.mkdirSync(path.join(driverDir, "workdays"), { recursive: true });

  saveJson(path.join(driverDir, "profile.json"), {
    username,
    fullName,
    phone: phone || "",
    createdAt: new Date().toLocaleString("de-DE")
  });

  saveJson(path.join(driverDir, "chat.json"), []);

  res.json({ success: true });
});

app.get("/api/admin/drivers", (req, res) => {
  const users = readJson(USERS_FILE, {});
  const drivers = Object.keys(users)
    .filter(user => users[user].role === "driver")
    .map(user => ({
      username: user,
      fullName: users[user].fullName || user,
      phone: users[user].phone || ""
    }));

  res.json(drivers);
});

app.post("/api/admin/delete-driver", (req, res) => {
  const { username } = req.body;
  const users = readJson(USERS_FILE, {});

  if (!users[username]) {
    return res.status(404).json({ error: "Fahrer nicht gefunden" });
  }

  delete users[username];
  saveJson(USERS_FILE, users);

  res.json({ success: true });
});

app.post("/api/driver/start-workday", (req, res) => {
  const { username, vehicle, route, depot, area, kmStart, packagesLoaded } = req.body;

  const date = todayFolder();
  const dir = path.join(DRIVERS_DIR, safeName(username), "workdays", date);
  fs.mkdirSync(path.join(dir, "photos"), { recursive: true });
  fs.mkdirSync(path.join(dir, "videos"), { recursive: true });

  const file = path.join(dir, "data.json");

  const data = {
    date,
    status: "active",
    startTime: new Date().toLocaleString("de-DE"),
    endTime: "",
    username,
    vehicle,
    route,
    depot,
    area,
    kmStart,
    kmEnd: "",
    kmTotal: "",
    packagesLoaded,
    packagesDelivered: "",
    packagesUndelivered: "",
    returns: "",
    fuelLiters: "",
    fuelPrice: "",
    fuelTotal: "",
    problemsRoute: "",
    problemsPackages: "",
    problemsVehicle: "",
    problemsScannerPrinter: "",
    notes: ""
  };

  saveJson(file, data);

  res.json({ success: true, date, data });
});

app.post("/api/driver/finish-workday", upload.array("photos", 20), (req, res) => {
  const username = safeName(req.body.username);
  const date = req.body.date || todayFolder();

  const dir = path.join(DRIVERS_DIR, username, "workdays", date);
  const file = path.join(dir, "data.json");

  if (!fs.existsSync(file)) {
    return res.status(404).json({ error: "Arbeitstag nicht gefunden" });
  }

  const oldData = readJson(file, {});

  const kmStart = Number(oldData.kmStart || 0);
  const kmEnd = Number(req.body.kmEnd || 0);
  const fuelLiters = Number(req.body.fuelLiters || 0);
  const fuelPrice = Number(req.body.fuelPrice || 0);

  const data = {
    ...oldData,
    status: "finished",
    endTime: new Date().toLocaleString("de-DE"),
    kmEnd: req.body.kmEnd,
    kmTotal: kmEnd > kmStart ? kmEnd - kmStart : "",
    packagesDelivered: req.body.packagesDelivered,
    packagesUndelivered: req.body.packagesUndelivered,
    returns: req.body.returns,
    fuelLiters: req.body.fuelLiters,
    fuelPrice: req.body.fuelPrice,
    fuelTotal: fuelLiters && fuelPrice ? (fuelLiters * fuelPrice).toFixed(2) : "",
    problemsRoute: req.body.problemsRoute,
    problemsPackages: req.body.problemsPackages,
    problemsVehicle: req.body.problemsVehicle,
    problemsScannerPrinter: req.body.problemsScannerPrinter,
    notes: req.body.notes,
    photos: req.files ? req.files.map(file => file.filename) : []
  };

  saveJson(file, data);

  res.json({ success: true, data });
});

app.get("/api/driver/workdays/:username", (req, res) => {
  const username = safeName(req.params.username);
  const dir = path.join(DRIVERS_DIR, username, "workdays");

  if (!fs.existsSync(dir)) return res.json([]);

  const days = fs.readdirSync(dir).map(date => {
    const file = path.join(dir, date, "data.json");
    if (!fs.existsSync(file)) return null;
    return readJson(file, {});
  }).filter(Boolean);

  res.json(days.reverse());
});

app.get("/api/admin/driver-workdays/:username", (req, res) => {
  const username = safeName(req.params.username);
  const dir = path.join(DRIVERS_DIR, username, "workdays");

  if (!fs.existsSync(dir)) return res.json([]);

  const days = fs.readdirSync(dir).map(date => {
    const file = path.join(dir, date, "data.json");
    if (!fs.existsSync(file)) return null;
    return readJson(file, {});
  }).filter(Boolean);

  res.json(days.reverse());
});

app.post("/api/chat/send", (req, res) => {
  const { username, from, message } = req.body;

  const chatFile = path.join(DRIVERS_DIR, safeName(username), "chat.json");
  const chat = readJson(chatFile, []);

  chat.push({
    from,
    message,
    dateTime: new Date().toLocaleString("de-DE")
  });

  saveJson(chatFile, chat);

  res.json({ success: true, chat });
});

app.get("/api/chat/:username", (req, res) => {
  const chatFile = path.join(DRIVERS_DIR, safeName(req.params.username), "chat.json");
  res.json(readJson(chatFile, []));
});

app.post("/api/admin/create-vehicle", upload.array("vehicleFiles", 20), (req, res) => {
  const { vehicle, brand, model, plate, notes } = req.body;

  if (!vehicle) {
    return res.status(400).json({ error: "Fahrzeugname fehlt" });
  }

  const dir = path.join(VEHICLES_DIR, safeName(vehicle));
  fs.mkdirSync(path.join(dir, "files"), { recursive: true });

  saveJson(path.join(dir, "vehicle.json"), {
    vehicle,
    brand,
    model,
    plate,
    notes,
    createdAt: new Date().toLocaleString("de-DE"),
    files: req.files ? req.files.map(file => file.filename) : []
  });

  res.json({ success: true });
});

app.get("/api/admin/vehicles", (req, res) => {
  if (!fs.existsSync(VEHICLES_DIR)) return res.json([]);

  const vehicles = fs.readdirSync(VEHICLES_DIR).map(vehicle => {
    const file = path.join(VEHICLES_DIR, vehicle, "vehicle.json");
    if (!fs.existsSync(file)) return null;
    return readJson(file, {});
  }).filter(Boolean);

  res.json(vehicles);
});

app.post("/api/admin/news", (req, res) => {
  const { title, message } = req.body;
  const news = readJson(NEWS_FILE, []);

  news.unshift({
    title,
    message,
    dateTime: new Date().toLocaleString("de-DE")
  });

  saveJson(NEWS_FILE, news);

  res.json({ success: true, news });
});

app.get("/api/news", (req, res) => {
  res.json(readJson(NEWS_FILE, []));
});

app.listen(PORT, () => {
  console.log(`StartGo Transport läuft auf http://localhost:${PORT}`);
});