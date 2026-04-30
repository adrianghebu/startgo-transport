const express = require("express");
const fs = require("fs");
const app = express();

app.use(express.json());
app.use(express.static("public"));

const DATA_FILE = "data/data.json";

if (!fs.existsSync("data")) {
  fs.mkdirSync("data");
}

if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({}));
}

function readData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE));
  } catch {
    return {};
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

app.post("/save", (req, res) => {
  const data = readData();
  const today = new Date().toISOString().split("T")[0];

  if (!data[today]) {
    data[today] = [];
  }

  data[today].push(req.body);
  saveData(data);

  res.send({ status: "ok" });
});

app.get("/data", (req, res) => {
  res.json(readData());
});

app.delete("/data/:date", (req, res) => {
  const data = readData();
  const date = req.params.date;

  delete data[date];

  saveData(data);

  res.send({ status: "deleted" });
});

app.listen(3000, () => console.log("Server running"));