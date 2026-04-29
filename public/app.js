let currentUser = null;
let currentWorkDate = null;

/* LOGIN ȘOFER */
async function loginDriver() {
  const username = document.getElementById("driverUser").value;
  const password = document.getElementById("driverPass").value;

  const res = await fetch("/api/login", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      username,
      password,
      role: "driver"
    })
  });

  const data = await res.json();

  if (!data.success) {
    alert(data.error);
    return;
  }

  currentUser = username;

  document.getElementById("driverLogin").classList.add("hidden");
  document.getElementById("driverDashboard").classList.remove("hidden");
  document.getElementById("driverName").innerText = username;
}

/* AFIȘARE SECȚIUNI */
function showDriverSection(section) {
  const content = document.getElementById("driverContent");

  if (section === "history") {
    loadWorkdays();
  }

  if (section === "chat") {
    loadChat();
  }

  if (section === "news") {
    loadNews();
  }

  if (section === "calculator") {
    content.innerHTML = `
      <h2>⛽ Rechner</h2>

      <h3>Kilometer Rechner</h3>
      <input id="kmStartCalc" placeholder="KM Start">
      <input id="kmEndCalc" placeholder="KM Ende">
      <button onclick="calcKm()">Berechnen</button>
      <p id="kmResult"></p>

      <h3>Kraftstoff Rechner</h3>
      <input id="litersCalc" placeholder="Liter">
      <input id="priceCalc" placeholder="Preis/Liter">
      <button onclick="calcFuel()">Berechnen</button>
      <p id="fuelResult"></p>
    `;
  }

  if (section === "documents") {
    content.innerHTML = `<h2>📄 Dokumente</h2><p>Wird später erweitert</p>`;
  }

  if (section === "salary") {
    content.innerHTML = `<h2>💶 Gehalt</h2><p>Wird später erweitert</p>`;
  }
}

/* CALCULATOR */
function calcKm() {
  const start = Number(document.getElementById("kmStartCalc").value);
  const end = Number(document.getElementById("kmEndCalc").value);
  document.getElementById("kmResult").innerText =
    end > start ? `Gefahrene KM: ${end - start}` : "Ungültige Werte";
}

function calcFuel() {
  const l = Number(document.getElementById("litersCalc").value);
  const p = Number(document.getElementById("priceCalc").value);
  document.getElementById("fuelResult").innerText =
    l && p ? `Kosten: ${(l * p).toFixed(2)} €` : "Ungültige Werte";
}

/* WORK PANEL */
function toggleWorkPanel() {
  document.getElementById("workPanel").classList.toggle("hidden");
}

/* START ZI DE MUNCĂ */
async function startWorkday() {
  const res = await fetch("/api/driver/start-workday", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      username: currentUser,
      vehicle: document.getElementById("workVehicle").value,
      route: document.getElementById("workRoute").value,
      depot: document.getElementById("workDepot").value,
      area: document.getElementById("workArea").value,
      kmStart: document.getElementById("workKmStart").value,
      packagesLoaded: document.getElementById("workPackagesLoaded").value
    })
  });

  const data = await res.json();

  if (data.success) {
    currentWorkDate = data.date;
    alert("Tour gestartet");
  }
}

/* FINAL ZI DE MUNCĂ */
async function finishWorkday() {
  const formData = new FormData();

  formData.append("username", currentUser);
  formData.append("date", currentWorkDate);

  formData.append("kmEnd", document.getElementById("workKmEnd").value);
  formData.append("packagesDelivered", document.getElementById("packagesDelivered").value);
  formData.append("packagesUndelivered", document.getElementById("packagesUndelivered").value);
  formData.append("returns", document.getElementById("returns").value);

  formData.append("fuelLiters", document.getElementById("fuelLiters").value);
  formData.append("fuelPrice", document.getElementById("fuelPrice").value);

  formData.append("problemsRoute", document.getElementById("problemsRoute").value);
  formData.append("problemsPackages", document.getElementById("problemsPackages").value);
  formData.append("problemsVehicle", document.getElementById("problemsVehicle").value);
  formData.append("problemsScannerPrinter", document.getElementById("problemsScannerPrinter").value);

  formData.append("notes", document.getElementById("workNotes").value);

  const files = document.getElementById("workPhotos").files;
  for (let i = 0; i < files.length; i++) {
    formData.append("photos", files[i]);
  }

  const res = await fetch("/api/driver/finish-workday", {
    method: "POST",
    body: formData
  });

  const data = await res.json();

  if (data.success) {
    alert("Tour gespeichert");
    toggleWorkPanel();
    loadWorkdays();
  }
}

/* ISTORIC */
async function loadWorkdays() {
  const res = await fetch(`/api/driver/workdays/${currentUser}`);
  const days = await res.json();

  const content = document.getElementById("driverContent");

  content.innerHTML = "<h2>📁 Arbeitstage</h2>";

  days.forEach(day => {
    const div = document.createElement("div");
    div.innerHTML = `
      <b>${day.date}</b><br>
      Status: ${day.status}<br>
      KM: ${day.kmTotal || "-"}<br>
      Pakete: ${day.packagesDelivered || "-"}
    `;
    content.appendChild(div);
  });
}

/* CHAT */
async function loadChat() {
  const res = await fetch(`/api/chat/${currentUser}`);
  const chat = await res.json();

  const content = document.getElementById("driverContent");

  content.innerHTML = "<h2>💬 Chat</h2>";

  chat.forEach(msg => {
    const div = document.createElement("div");
    div.innerHTML = `<b>${msg.from}</b>: ${msg.message}<br><small>${msg.dateTime}</small>`;
    content.appendChild(div);
  });

  content.innerHTML += `
    <input id="chatMessage" placeholder="Nachricht...">
    <button onclick="sendChat()">Senden</button>
  `;
}

async function sendChat() {
  const msg = document.getElementById("chatMessage").value;

  await fetch("/api/chat/send", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      username: currentUser,
      from: "driver",
      message: msg
    })
  });

  loadChat();
}

/* NEWS */
async function loadNews() {
  const res = await fetch("/api/news");
  const news = await res.json();

  const content = document.getElementById("driverContent");

  content.innerHTML = "<h2>📢 Neuigkeiten</h2>";

  news.forEach(n => {
    const div = document.createElement("div");
    div.innerHTML = `<b>${n.title}</b><br>${n.message}<br><small>${n.dateTime}</small>`;
    content.appendChild(div);
  });
}/* ================= ADMIN ================= */

let adminUser = null;

/* LOGIN ADMIN */
async function loginAdmin() {
  const username = document.getElementById("adminUser").value;
  const password = document.getElementById("adminPass").value;

  const res = await fetch("/api/login", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      username,
      password,
      role: "admin"
    })
  });

  const data = await res.json();

  if (!data.success) {
    alert(data.error);
    return;
  }

  adminUser = username;

  document.getElementById("adminLogin").classList.add("hidden");
  document.getElementById("adminDashboard").classList.remove("hidden");
}

/* NAVIGARE ADMIN */
function showAdminSection(section) {
  const content = document.getElementById("adminContent");

  if (section === "drivers") {
    loadDriversAdmin();
  }

  if (section === "vehicles") {
    loadVehiclesAdmin();
  }

  if (section === "news") {
    content.innerHTML = `
      <h2>📢 Neuigkeit erstellen</h2>
      <input id="newsTitle" placeholder="Titel">
      <textarea id="newsMessage" placeholder="Nachricht"></textarea>
      <button onclick="createNews()">Speichern</button>
    `;
  }

  if (section === "reports") {
    content.innerHTML = `<h2>📊 Berichte</h2><p>Kommt später</p>`;
  }
}

/* ================= FAHRER ================= */

async function loadDriversAdmin() {
  const res = await fetch("/api/admin/drivers");
  const drivers = await res.json();

  const content = document.getElementById("adminContent");

  content.innerHTML = `
    <h2>👤 Fahrer</h2>

    <h3>Neuen Fahrer erstellen</h3>

    <input id="newDriverUser" placeholder="Username">
    <input id="newDriverPass" placeholder="Passwort">
    <input id="newDriverName" placeholder="Vollständiger Name">
    <input id="newDriverPhone" placeholder="Telefon">

    <button onclick="createDriver()">Erstellen</button>

    <h3>Liste</h3>
  `;

  drivers.forEach(d => {
    const div = document.createElement("div");

    div.innerHTML = `
      <b>🚚 ${d.fullName}</b><br>
      Benutzer: ${d.username}<br>
      Telefon: ${d.phone}<br>

      <button onclick="viewDriver('${d.username}')">📁 Daten</button>
      <button onclick="openChatAdmin('${d.username}')">💬 Chat</button>
      <button onclick="deleteDriverAdmin('${d.username}')">🗑 Löschen</button>
    `;

    content.appendChild(div);
  });
}

async function createDriver() {
  const username = document.getElementById("newDriverUser").value;
  const password = document.getElementById("newDriverPass").value;
  const fullName = document.getElementById("newDriverName").value;
  const phone = document.getElementById("newDriverPhone").value;

  const res = await fetch("/api/admin/create-driver", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      username,
      password,
      fullName,
      phone
    })
  });

  const data = await res.json();

  if (!data.success) {
    alert(data.error);
    return;
  }

  alert("Fahrer erstellt");
  loadDriversAdmin();
}

async function deleteDriverAdmin(username) {
  if (!confirm("Wirklich löschen?")) return;

  await fetch("/api/admin/delete-driver", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({ username })
  });

  loadDriversAdmin();
}

/* VEZI DATE ȘOFER */
async function viewDriver(username) {
  const res = await fetch(`/api/admin/driver-workdays/${username}`);
  const days = await res.json();

  const content = document.getElementById("adminContent");

  content.innerHTML = `<h2>📁 Arbeitstage - ${username}</h2>`;

  days.forEach(day => {
    const div = document.createElement("div");

    div.innerHTML = `
      <b>${day.date}</b><br>
      Status: ${day.status}<br>
      KM: ${day.kmTotal || "-"}<br>
      Pakete: ${day.packagesDelivered || "-"}
    `;

    content.appendChild(div);
  });
}

/* ================= CHAT ADMIN ================= */

async function openChatAdmin(username) {
  const res = await fetch(`/api/chat/${username}`);
  const chat = await res.json();

  const content = document.getElementById("adminContent");

  content.innerHTML = `<h2>💬 Chat mit ${username}</h2>`;

  chat.forEach(msg => {
    const div = document.createElement("div");
    div.innerHTML = `<b>${msg.from}</b>: ${msg.message}<br><small>${msg.dateTime}</small>`;
    content.appendChild(div);
  });

  content.innerHTML += `
    <input id="adminChatMsg" placeholder="Nachricht...">
    <button onclick="sendAdminChat('${username}')">Senden</button>
  `;
}

async function sendAdminChat(username) {
  const msg = document.getElementById("adminChatMsg").value;

  await fetch("/api/chat/send", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      username,
      from: "admin",
      message: msg
    })
  });

  openChatAdmin(username);
}

/* ================= VEHICLES ================= */

async function loadVehiclesAdmin() {
  const res = await fetch("/api/admin/vehicles");
  const vehicles = await res.json();

  const content = document.getElementById("adminContent");

  content.innerHTML = `
    <h2>🚚 Fahrzeuge</h2>

    <h3>Neues Fahrzeug</h3>

    <input id="vehName" placeholder="Name">
    <input id="vehBrand" placeholder="Marke">
    <input id="vehModel" placeholder="Modell">
    <input id="vehPlate" placeholder="Kennzeichen">

    <button onclick="createVehicle()">Speichern</button>

    <h3>Liste</h3>
  `;

  vehicles.forEach(v => {
    const div = document.createElement("div");

    div.innerHTML = `
      <b>${v.vehicle}</b><br>
      ${v.brand} ${v.model}<br>
      Kennzeichen: ${v.plate}
    `;

    content.appendChild(div);
  });
}

async function createVehicle() {
  const res = await fetch("/api/admin/create-vehicle", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      vehicle: document.getElementById("vehName").value,
      brand: document.getElementById("vehBrand").value,
      model: document.getElementById("vehModel").value,
      plate: document.getElementById("vehPlate").value
    })
  });

  const data = await res.json();

  if (!data.success) {
    alert(data.error);
    return;
  }

  alert("Fahrzeug gespeichert");
  loadVehiclesAdmin();
}

/* ================= NEWS ================= */

async function createNews() {
  const res = await fetch("/api/admin/news", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      title: document.getElementById("newsTitle").value,
      message: document.getElementById("newsMessage").value
    })
  });

  const data = await res.json();

  if (data.success) {
    alert("Gespeichert");
  }
}