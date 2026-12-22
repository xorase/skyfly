
// ======================================
// SKYFLY - PROGRAM PEMESANAN TIKET
// ======================================

// Mengambil data pemesanan dari localStorage
function readStore(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; } catch (e) { return []; }
}
let bookings = readStore("skyflyBookings");
let selectedTicket = null;

// ELEMENT HTML
const loginPage = document.getElementById("loginPage");
const appPage = document.getElementById("appPage");
const loginForm = document.getElementById("loginForm");
const bookingForm = document.getElementById("bookingForm");

// FORMAT RUPIAH
function formatRupiah(number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(number);
}

// FORMAT TANGGAL
function formatDate(date) {
  if (!date) return "-";

  return new Date(date + "T00:00:00").toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}

// MENCEGAH HTML DARI INPUT PENGGUNA
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, function (char) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char];
  });
}

// TAMPILAN RUTE (kode bandara + nama kota)
function routeChip(item) {
  const o = CITIES[item.origin], d = CITIES[item.destination];
  const oc = o ? "<b>" + o.code + "</b>" : "";
  const dc = d ? "<b>" + d.code + "</b>" : "";
  const intl = o && d && !(o.domestic && d.domestic);
  return '<span class="route-chip">' + oc + escapeHTML(item.origin) + " → " + dc +
    escapeHTML(item.destination) + '</span><span class="badge ' + (intl ? "intl" : "dom") + '">' +
    (intl ? "INTL" : "DOM") + "</span>";
}


// ======================================
// FOTO KOTA (Wikipedia / Wikimedia Commons)
// ======================================

const PHOTO_CACHE_KEY = "skyflyPhotos_v1";
let cityPhotos = {};
try { cityPhotos = JSON.parse(localStorage.getItem(PHOTO_CACHE_KEY)) || {}; } catch (e) { cityPhotos = {}; }

function savePhotoCache() {
  try { localStorage.setItem(PHOTO_CACHE_KEY, JSON.stringify(cityPhotos)); } catch (e) { /* abaikan */ }
}

// Ambil thumbnail untuk daftar judul artikel -> { judulAsli: urlFoto }
async function wikiThumbs(titles) {
  const result = {};
  for (let i = 0; i < titles.length; i += 40) {
    const chunk = titles.slice(i, i + 40);
    try {
      const url = "https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&pithumbsize=640" +
        "&redirects=1&format=json&origin=*&titles=" + encodeURIComponent(chunk.join("|"));
      const res = await fetch(url);
      if (!res.ok) continue;
      const q = (await res.json()).query || {};

      const norm = {}, redir = {}, byTitle = {};
      (q.normalized || []).forEach(function (n) { norm[n.from] = n.to; });
      (q.redirects || []).forEach(function (r) { redir[r.from] = r.to; });
      Object.keys(q.pages || {}).forEach(function (id) {
        const p = q.pages[id];
        if (p.thumbnail && p.thumbnail.source) byTitle[p.title] = p.thumbnail.source;
      });

      chunk.forEach(function (t) {
        let name = norm[t] || t;
        name = redir[name] || name;
        if (byTitle[name]) result[t] = byTitle[name];
      });
    } catch (e) { /* jaringan gagal: lewati */ }
  }
  return result;
}

async function loadPhotos(cityNames) {
  const missing = cityNames.filter(function (n) { return !cityPhotos[n]; });
  if (!missing.length) return;

  // Tahap 1: judul landmark / khusus
  const first = await wikiThumbs(Array.from(new Set(missing.map(function (n) { return PHOTO_TITLES[n] || n; }))));
  missing.forEach(function (n) {
    const u = first[PHOTO_TITLES[n] || n];
    if (u) cityPhotos[n] = u;
  });

  // Tahap 2: cadangan memakai nama kota
  const retry = missing.filter(function (n) { return !cityPhotos[n] && PHOTO_TITLES[n]; });
  if (retry.length) {
    const second = await wikiThumbs(retry);
    retry.forEach(function (n) { if (second[n]) cityPhotos[n] = second[n]; });
  }

  savePhotoCache();
  refreshPhotos();
}

// Pasang foto (URL) ke sebuah elemen, hanya jika gambar berhasil dimuat
function setPhotoUrl(el, url, overlay) {
  if (!el) return;
  if (!url) {
    el.dataset.photoUrl = "";
    el.classList.remove("has-photo");
    el.style.backgroundImage = "";
    return;
  }
  if (el.dataset.photoUrl === url && el.classList.contains("has-photo")) return;
  el.dataset.photoUrl = url;
  const img = new Image();
  img.onload = function () {
    if (el.dataset.photoUrl !== url) return;
    el.style.backgroundImage = (overlay ? overlay + "," : "") + 'url("' + url.replace(/"/g, "%22") + '")';
    el.classList.add("has-photo");
  };
  img.src = url;
}

// Foto kota
function setPhoto(el, city, overlay) {
  if (el) el.dataset.photoCity = city;
  setPhotoUrl(el, cityPhotos[city], overlay);
}

// ---- Foto bandara ----
const AIRPORT_CACHE_KEY = "skyflyAirportPhotos_v1";
let airportPhotos = {};
try { airportPhotos = JSON.parse(localStorage.getItem(AIRPORT_CACHE_KEY)) || {}; } catch (e) { airportPhotos = {}; }

async function loadAirportPhotos(codes) {
  const missing = codes.filter(function (c) { return AIRPORTS[c] && !airportPhotos[c]; });
  if (!missing.length) return;

  const map = await wikiThumbs(Array.from(new Set(missing.map(function (c) { return AIRPORTS[c]; }))));
  let found = false;
  missing.forEach(function (c) {
    if (map[AIRPORTS[c]]) { airportPhotos[c] = map[AIRPORTS[c]]; found = true; }
  });
  if (found) {
    try { localStorage.setItem(AIRPORT_CACHE_KEY, JSON.stringify(airportPhotos)); } catch (e) { /* abaikan */ }
    refreshPhotos();
  }
}

const AIRPORT_OVERLAY = "linear-gradient(to top, rgba(10,11,14,.9) 12%, rgba(10,11,14,.3) 65%, rgba(10,11,14,.1))";

// Satu kartu bandara (foto dipasang oleh refreshPhotos)
function airportTile(city, label) {
  const c = CITIES[city];
  if (!c) return "";
  return '<div class="airport-tile" data-code="' + c.code + '">' +
    '<span class="at-label">' + label + '</span>' +
    '<b class="at-name">' + escapeHTML(AIRPORTS[c.code] || c.name) + '</b>' +
    '<span class="at-code"><i>' + c.code + '</i> ' + escapeHTML(c.name) + '</span></div>';
}

function renderAirportInfo(oName, dName) {
  const box = document.getElementById("airportInfo");
  if (!CITIES[oName] || !CITIES[dName] || oName === dName) { box.classList.add("hidden"); box.innerHTML = ""; return; }
  box.innerHTML = airportTile(oName, "Bandara keberangkatan") + airportTile(dName, "Bandara tujuan");
  box.classList.remove("hidden");
  refreshPhotos();
  loadAirportPhotos([CITIES[oName].code, CITIES[dName].code]);
}

const CARD_OVERLAY = "linear-gradient(to top, rgba(10,11,14,.88) 8%, rgba(10,11,14,.25) 60%, rgba(10,11,14,.15))";
const ROUTE_OVERLAY = "linear-gradient(110deg, rgba(10,11,14,.9) 15%, rgba(10,11,14,.55) 70%, rgba(10,11,14,.35))";
const TICKET_OVERLAY = "linear-gradient(to top, rgba(10,11,14,.8), rgba(10,11,14,.05) 70%)";

function refreshPhotos() {
  document.querySelectorAll(".dest-card").forEach(function (card) {
    setPhoto(card, card.dataset.dest, CARD_OVERLAY);
  });
  const box = document.getElementById("routeInfo");
  if (box && !box.classList.contains("hidden") && !box.classList.contains("error") && CITIES[destinationInput.value]) {
    setPhoto(box, destinationInput.value, ROUTE_OVERLAY);
  }
  document.querySelectorAll(".airport-tile").forEach(function (tile) {
    setPhotoUrl(tile, airportPhotos[tile.dataset.code], AIRPORT_OVERLAY);
  });
  const tp = document.querySelector(".ticket-photo");
  if (tp) setPhoto(tp, tp.dataset.city, TICKET_OVERLAY);
}

// SIMPAN DATA
function saveBookings() {
  localStorage.setItem("skyflyBookings", JSON.stringify(bookings));
}

// ======================================
// AKUN & PERAN (PENGGUNA / ADMIN)
// ======================================

const USERS_KEY = "skyflyUsers";
const SESSION_KEY = "skyflySession";

let users = [];
try { users = JSON.parse(localStorage.getItem(USERS_KEY)) || []; } catch (e) { users = []; }
let currentUser = null;

function saveUsers() {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Baca ulang data terbaru dari penyimpanan (agar tab/jendela lain ikut ter-update)
function syncData() {
  bookings = readStore("skyflyBookings");
  const freshUsers = readStore(USERS_KEY);
  if (freshUsers.length) users = freshUsers;
  if (currentUser) {
    const me = users.find(function (u) { return u.username === currentUser.username; });
    if (me) currentUser = me;
  }
}

// Render ulang halaman yang sedang tampil
function refreshCurrentPage() {
  if (!currentUser || appPage.classList.contains("hidden")) return;
  updateDashboard();
  if (!document.getElementById("reportsPage").classList.contains("hidden")) renderReports();
  if (!document.getElementById("usersPage").classList.contains("hidden")) renderUsers();
}

// Perubahan dari tab lain -> perbarui otomatis
window.addEventListener("storage", function (e) {
  if (e.key === "skyflyBookings" || e.key === USERS_KEY) {
    syncData();
    refreshCurrentPage();
  }
});
// Cadangan: saat jendela kembali difokuskan
window.addEventListener("focus", function () { syncData(); refreshCurrentPage(); });
document.addEventListener("visibilitychange", function () {
  if (!document.hidden) { syncData(); refreshCurrentPage(); }
});

// Hash password (SHA-256; cadangan sederhana bila crypto.subtle tidak tersedia)
function fallbackHash(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return "f" + h.toString(16);
}

async function hashVariants(username, password) {
  const text = "skyfly:" + username.toLowerCase() + ":" + password;
  const out = [fallbackHash(text)];
  if (window.crypto && crypto.subtle) {
    try {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      out.unshift(Array.from(new Uint8Array(buf)).map(function (b) {
        return b.toString(16).padStart(2, "0");
      }).join(""));
    } catch (e) { /* abaikan */ }
  }
  return out;
}

async function verifyPassword(user, password) {
  const variants = await hashVariants(user.username, password);
  return variants.indexOf(user.passHash) !== -1;
}

// Akun awal: 1 admin & 1 pengguna demo
async function seedUsers() {
  let changed = false;
  if (!users.some(function (u) { return u.role === "admin"; })) {
    users.push({
      username: "admin", name: "Administrator", email: "admin@skyfly.id", phone: "-",
      role: "admin", passHash: (await hashVariants("admin", "admin123"))[0], createdAt: new Date().toISOString()
    });
    changed = true;
  }
  if (!users.some(function (u) { return u.username === "user"; })) {
    users.push({
      username: "user", name: "Pengguna Demo", email: "user@skyfly.id", phone: "081234567890",
      role: "user", passHash: (await hashVariants("user", "user123"))[0], createdAt: new Date().toISOString()
    });
    changed = true;
  }
  if (changed) saveUsers();
}
const usersReady = seedUsers();

function isAdmin() { return !!currentUser && currentUser.role === "admin"; }

// Pemesanan yang boleh dilihat: admin = semua, pengguna = miliknya
function visibleBookings() {
  if (!currentUser) return [];
  return isAdmin() ? bookings : bookings.filter(function (b) { return b.owner === currentUser.username; });
}

function canAccess(booking) {
  return !!booking && (isAdmin() || booking.owner === (currentUser && currentUser.username));
}

// ---- Halaman login tunggal (peran dikenali dari akun) ----
const registerForm = document.getElementById("registerForm");

function showAuthForm(mode) {
  const registering = mode === "register";
  loginForm.classList.toggle("hidden", registering);
  registerForm.classList.toggle("hidden", !registering);
  document.getElementById("switchText").textContent = registering ? "Sudah punya akun?" : "Belum punya akun?";
  document.getElementById("switchLink").textContent = registering ? "Masuk" : "Daftar sekarang";
  document.getElementById("loginMessage").textContent = "";
  document.getElementById("registerMessage").textContent = "";
}

document.getElementById("switchLink").addEventListener("click", function (e) {
  e.preventDefault();
  showAuthForm(registerForm.classList.contains("hidden") ? "register" : "login");
});

// ---- Login ----
loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  await usersReady;
  syncData();

  const username = document.getElementById("username").value.trim().toLowerCase();
  const password = document.getElementById("password").value;
  const message = document.getElementById("loginMessage");

  const user = users.find(function (u) { return u.username === username; });

  if (!user || !(await verifyPassword(user, password))) {
    message.textContent = "Username atau password salah!";
    return;
  }

  message.textContent = "";
  loginForm.reset();
  enterApp(user);
});

// ---- Daftar (khusus pengguna) ----
registerForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  await usersReady;
  syncData();

  const message = document.getElementById("registerMessage");
  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const phone = document.getElementById("regPhone").value.trim();
  const username = document.getElementById("regUsername").value.trim().toLowerCase();
  const password = document.getElementById("regPassword").value;
  const password2 = document.getElementById("regPassword2").value;

  if (!/^[a-z0-9_]{4,20}$/.test(username)) {
    message.textContent = "Username 4-20 karakter: huruf, angka, atau underscore.";
    return;
  }
  if (users.some(function (u) { return u.username === username; })) {
    message.textContent = "Username sudah dipakai. Coba yang lain.";
    return;
  }
  if (!/^[0-9+ -]{8,20}$/.test(phone)) {
    message.textContent = "Nomor telepon tidak valid.";
    return;
  }
  if (password.length < 6) {
    message.textContent = "Password minimal 6 karakter.";
    return;
  }
  if (password !== password2) {
    message.textContent = "Konfirmasi password tidak sama.";
    return;
  }

  const user = {
    username: username, name: name, email: email, phone: phone, role: "user",
    passHash: (await hashVariants(username, password))[0], createdAt: new Date().toISOString()
  };
  users.push(user);
  saveUsers();

  registerForm.reset();
  message.textContent = "";
  enterApp(user);
});

// ---- Masuk ke aplikasi sesuai peran ----
function enterApp(user) {
  currentUser = user;
  try { sessionStorage.setItem(SESSION_KEY, user.username); } catch (e) { /* abaikan */ }

  document.body.dataset.role = user.role;
  loginPage.classList.add("hidden");
  appPage.classList.remove("hidden");

  const admin = user.role === "admin";
  const cityTotal = Object.keys(CITIES).length;
  const firstName = user.name.split(" ")[0];

  document.getElementById("userLabel").textContent = user.name + " · " + (admin ? "Admin" : "Pengguna");
  document.getElementById("sideName").textContent = user.name;
  document.getElementById("sideRole").textContent = admin ? "Admin" : "Pengguna";
  document.getElementById("sideAvatar").textContent = user.name.charAt(0).toUpperCase();

  document.getElementById("navDashboard").textContent = admin ? "Dashboard" : "Beranda";
  document.getElementById("navReports").textContent = admin ? "Laporan" : "Tiket Saya";
  document.getElementById("welcomeTitle").textContent = admin ? "Panel Admin SkyFly" : "Halo, " + firstName + "!";
  document.getElementById("welcomeText").textContent = admin
    ? "Pantau pemesanan, verifikasi pembayaran, dan kelola pengguna dalam satu tempat."
    : "Mau terbang ke mana hari ini? Pilih dari " + cityTotal + " kota di Indonesia dan seluruh dunia.";
  document.getElementById("revenueLabel").textContent = admin ? "Total Pendapatan" : "Total Pengeluaran";
  document.getElementById("recentTitle").textContent = admin ? "Pemesanan Terbaru" : "Pemesanan Saya";
  document.getElementById("reportsTitle").textContent = admin ? "Laporan Pemesanan" : "Tiket Saya";
  document.getElementById("reportsDesc").textContent = admin
    ? "Seluruh transaksi dari semua pengguna. Verifikasi pembayaran di sini."
    : "Riwayat pemesanan dan status pembayaran Anda.";

  showPage("dashboard");
}

function restoreSession() {
  let name = null;
  try { name = sessionStorage.getItem(SESSION_KEY); } catch (e) { /* abaikan */ }
  const user = users.find(function (u) { return u.username === name; });
  if (user) enterApp(user);
}

// ---- Logout ----
document.getElementById("logoutBtn").addEventListener("click", function () {
  if (!confirm("Apakah Anda yakin ingin keluar?")) return;

  try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* abaikan */ }
  currentUser = null;
  delete document.body.dataset.role;
  closePayment();
  document.getElementById("ticketModal").classList.add("hidden");

  appPage.classList.add("hidden");
  loginPage.classList.remove("hidden");
  showAuthForm("login");
});

// ======================================
// NAVIGASI HALAMAN
// ======================================

function showPage(pageName) {
  if (pageName === "users" && !isAdmin()) pageName = "dashboard";

  document.querySelectorAll(".page").forEach(function (page) {
    page.classList.add("hidden");
  });

  const targetPage = document.getElementById(pageName + "Page");

  if (targetPage) {
    targetPage.classList.remove("hidden");
  }

  document.querySelectorAll(".nav-link[data-page]").forEach(function (button) {
    button.classList.toggle(
      "active",
      button.dataset.page === pageName
    );
  });

  const titles = {
    dashboard: "Dashboard",
    booking: "Pemesanan Tiket",
    reports: isAdmin() ? "Laporan Pemesanan" : "Tiket Saya",
    users: "Kelola Pengguna"
  };
  if (pageName === "dashboard" && !isAdmin()) titles.dashboard = "Beranda";

  document.getElementById("pageTitle").textContent =
    titles[pageName] || "SkyFly";

  if (pageName === "dashboard") {
    updateDashboard();
  }

  if (pageName === "reports") {
    renderReports();
  }

  if (pageName === "users") {
    renderUsers();
  }

  if (pageName === "booking") {
    prefillPassenger();
  }
}

// Pengguna: isi data penumpang otomatis dari profil
function prefillPassenger() {
  if (!currentUser || isAdmin()) return;
  [["passengerName", currentUser.name], ["email", currentUser.email], ["phone", currentUser.phone]].forEach(function (f) {
    const input = document.getElementById(f[0]);
    if (!input.value) input.value = f[1];
  });
}

// Tombol navigasi
document.querySelectorAll(".nav-link[data-page]").forEach(function (button) {
  button.addEventListener("click", function () {
    showPage(button.dataset.page);
  });
});

// Tombol pindah halaman dari dashboard
document.querySelectorAll("[data-go]").forEach(function (button) {
  button.addEventListener("click", function () {
    showPage(button.dataset.go);
  });
});

// ======================================
// PERHITUNGAN HARGA TIKET
// ======================================

const originInput = document.getElementById("origin");
const destinationInput = document.getElementById("destination");
const airlineInput = document.getElementById("airline");
const dateInput = document.getElementById("departureDate");
const countInput = document.getElementById("passengerCount");
const classInput = document.getElementById("flightClass");

// ---- Isi dropdown kota (Indonesia & dunia) ----
function fillCitySelect(select, placeholder) {
  select.innerHTML = '<option value="">' + placeholder + '</option>' +
    CITY_GROUPS.map(function (g) {
      return '<optgroup label="' + g.label + '">' +
        g.cities.map(function (c) {
          return '<option value="' + c[0] + '">' + c[0] + ' (' + c[1] + ')</option>';
        }).join("") + '</optgroup>';
    }).join("");
}
fillCitySelect(originInput, "Pilih kota asal");
fillCitySelect(destinationInput, "Pilih kota tujuan");

function routePrice(origin, destination) {
  return baseRoutePrice(origin, destination);
}

const multipliers = { "Ekonomi": 1, "Bisnis": 1.8, "First Class": 2.7 };

function renderRouteInfo() {
  const box = document.getElementById("routeInfo");
  const o = CITIES[originInput.value], d = CITIES[destinationInput.value];

  if (!o || !d) { box.classList.add("hidden"); renderAirportInfo("", ""); return; }
  box.classList.remove("hidden");

  if (o === d) {
    box.classList.add("error");
    box.classList.remove("has-photo");
    box.style.backgroundImage = "";
    box.innerHTML = "⚠ Kota asal dan tujuan tidak boleh sama.";
    renderAirportInfo("", "");
    return;
  }
  box.classList.remove("error");

  const km = Math.round(distanceKm(o, d));
  const type = (o.domestic && d.domestic) ? "Domestik" : "Internasional";
  box.innerHTML =
    '<div class="ri-city"><b>' + o.code + '</b><span>' + escapeHTML(o.name) + '</span></div>' +
    '<div class="ri-mid"><div class="ri-line"></div>' +
      km.toLocaleString("id-ID") + ' km · ~' + flightDuration(o.name, d.name) + '<br>' + type + '</div>' +
    '<div class="ri-city" style="text-align:right"><b>' + d.code + '</b><span>' + escapeHTML(d.name) + '</span></div>';
  setPhoto(box, d.name, ROUTE_OVERLAY);
  renderAirportInfo(o.name, d.name);
}

function calculatePrice() {
  const origin = originInput.value;
  const destination = destinationInput.value;
  const count = Number(countInput.value);
  const flightClass = classInput.value;

  const basePrice = routePrice(origin, destination);
  const validCount = Math.min(Math.max(count || 1, 1), 10);
  const ticketTotal = Math.round(basePrice * (multipliers[flightClass] || 1) * validCount);
  const fee = ticketTotal ? paymentFee(ticketTotal) : 0;
  const total = ticketTotal + fee;
  lastPricing = { ticketTotal: ticketTotal, fee: fee, total: total };

  document.getElementById("pricePreview").textContent = formatRupiah(total);

  if (!origin || !destination) {
    document.getElementById("priceNote").textContent = "Pilih kota asal dan tujuan";
  } else if (origin === destination) {
    document.getElementById("priceNote").textContent = "Kota asal dan tujuan tidak boleh sama";
  } else {
    document.getElementById("priceNote").textContent =
      formatRupiah(basePrice) + " / orang (ekonomi) × " + validCount + " penumpang" +
      (fee ? " + biaya layanan " + formatRupiah(fee) : "");
  }

  renderRouteInfo();
  return total;
}

// Tukar kota asal & tujuan
document.getElementById("swapBtn").addEventListener("click", function () {
  const tmp = originInput.value;
  originInput.value = destinationInput.value;
  destinationInput.value = tmp;
  calculatePrice();
});

// Perbarui harga ketika input berubah
[
  originInput,
  destinationInput,
  countInput,
  classInput
].forEach(function (element) {
  element.addEventListener("change", calculatePrice);
  element.addEventListener("input", calculatePrice);
});

// ======================================
// METODE PEMBAYARAN
// ======================================

let lastPricing = { ticketTotal: 0, fee: 0, total: 0 };

const PAYMENT = {
  bank:    { label: "Transfer Bank", sub: "Virtual Account", icon: "🏦", providerLabel: "Pilih Bank",
             providers: ["BCA", "Mandiri", "BNI", "BRI", "CIMB Niaga"], fee: { flat: 4000 },
             hint: "Nomor Virtual Account dibuat setelah pemesanan. Biaya layanan Rp4.000." },
  ewallet: { label: "E-Wallet", sub: "GoPay, OVO, DANA…", icon: "📱", providerLabel: "Pilih E-Wallet",
             providers: ["GoPay", "OVO", "DANA", "ShopeePay", "LinkAja"], fee: { flat: 2500 },
             hint: "Selesaikan pembayaran lewat aplikasi e-wallet. Biaya layanan Rp2.500." },
  qris:    { label: "QRIS", sub: "Semua aplikasi", icon: "🔳", providerLabel: "Penyedia",
             providers: ["QRIS"], fee: { flat: 0 },
             hint: "Scan QRIS dengan m-banking atau e-wallet apa pun. Tanpa biaya layanan." },
  card:    { label: "Kartu Kredit/Debit", sub: "Visa, Mastercard, JCB", icon: "💳", providerLabel: "Jaringan Kartu",
             providers: ["Visa", "Mastercard", "JCB"], fee: { pct: 0.025 },
             hint: "Biaya layanan 2,5%. Pembayaran kartu langsung terkonfirmasi; hanya 4 digit terakhir yang disimpan." },
  store:   { label: "Minimarket", sub: "Alfamart, Indomaret", icon: "🏪", providerLabel: "Pilih Minimarket",
             providers: ["Alfamart", "Indomaret"], fee: { flat: 5000 },
             hint: "Tunjukkan kode pembayaran di kasir. Biaya layanan Rp5.000." }
};

const payMethodsBox = document.getElementById("payMethods");
const payDetail = document.getElementById("payDetail");
const providerSelect = document.getElementById("paymentProvider");
const cardFields = document.getElementById("cardFields");

function selectedPayMethod() {
  const r = document.querySelector('input[name="payMethod"]:checked');
  return r ? r.value : "";
}

function paymentFee(amount) {
  const m = PAYMENT[selectedPayMethod()];
  if (!m) return 0;
  return m.fee.flat !== undefined ? m.fee.flat : Math.round(amount * m.fee.pct);
}

payMethodsBox.innerHTML = Object.keys(PAYMENT).map(function (key) {
  const m = PAYMENT[key];
  return '<label class="pay-option"><input type="radio" name="payMethod" value="' + key + '">' +
    '<span class="box"><span class="ico">' + m.icon + '</span><b>' + m.label + '</b><small>' + m.sub + '</small></span></label>';
}).join("");

function updatePaymentUI() {
  const key = selectedPayMethod();
  const m = PAYMENT[key];
  payDetail.classList.toggle("hidden", !m);
  const isCard = key === "card";
  cardFields.classList.toggle("hidden", !isCard);
  ["cardName", "cardNumber", "cardExp", "cardCvv"].forEach(function (id) {
    document.getElementById(id).required = isCard;
  });
  providerSelect.required = !!m;
  if (m) {
    document.getElementById("providerLabel").textContent = m.providerLabel;
    providerSelect.innerHTML = (m.providers.length > 1 ? '<option value="">Pilih…</option>' : "") +
      m.providers.map(function (p) { return "<option>" + p + "</option>"; }).join("");
    document.getElementById("payHint").textContent = m.hint;
  }
  calculatePrice();
}

payMethodsBox.addEventListener("change", updatePaymentUI);

// Format input kartu
document.getElementById("cardNumber").addEventListener("input", function () {
  this.value = this.value.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
});
document.getElementById("cardExp").addEventListener("input", function () {
  let v = this.value.replace(/\D/g, "").slice(0, 4);
  if (v.length > 2) v = v.slice(0, 2) + "/" + v.slice(2);
  this.value = v;
});
document.getElementById("cardCvv").addEventListener("input", function () {
  this.value = this.value.replace(/\D/g, "").slice(0, 4);
});

// Validasi nomor kartu (algoritma Luhn)
function luhnValid(num) {
  let sum = 0, alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = Number(num[i]);
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return num.length >= 13 && sum % 10 === 0;
}

function validateCard() {
  const num = document.getElementById("cardNumber").value.replace(/\s/g, "");
  const exp = document.getElementById("cardExp").value;
  const cvv = document.getElementById("cardCvv").value;
  if (!document.getElementById("cardName").value.trim()) return "Nama di kartu wajib diisi.";
  if (!luhnValid(num)) return "Nomor kartu tidak valid.";
  const m = /^(\d{2})\/(\d{2})$/.exec(exp);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return "Tanggal berlaku kartu tidak valid (MM/YY).";
  const now = new Date();
  const expDate = new Date(2000 + Number(m[2]), Number(m[1]), 1); // awal bulan berikutnya
  if (expDate <= now) return "Kartu sudah kedaluwarsa.";
  if (!/^\d{3,4}$/.test(cvv)) return "CVV harus 3 atau 4 digit.";
  return "";
}

// Kode pembayaran
const VA_PREFIX = { "BCA": "39358", "Mandiri": "88908", "BNI": "8808", "BRI": "26215", "CIMB Niaga": "5199" };

function makePaymentCode(method, provider, id) {
  const digits = id.replace(/\D/g, "");
  if (method === "bank") return (VA_PREFIX[provider] || "8800") + digits;
  if (method === "store") return (provider === "Alfamart" ? "ALF" : "IDM") + digits;
  if (method === "ewallet") return "SKY-" + digits;
  if (method === "qris") return "QRIS-" + digits;
  return "";
}

function isPaid(item) {
  return !item.paymentStatus || item.paymentStatus === "Lunas";
}

function isVerifying(item) {
  return item.paymentStatus === "Menunggu Verifikasi";
}

function payLabel(item) {
  const m = PAYMENT[item.paymentMethod];
  if (!m) return "-";
  return m.label + (item.paymentProvider && item.paymentProvider !== m.label ? " · " + item.paymentProvider : "");
}

function statusBadge(item) {
  if (isPaid(item)) return '<span class="badge paid">LUNAS</span>';
  if (isVerifying(item)) return '<span class="badge verify">VERIFIKASI</span>';
  return '<span class="badge pending">MENUNGGU</span>';
}

// ---- Modal instruksi pembayaran ----
function dueText(item) {
  const due = new Date(new Date(item.bookingDate).getTime() + 24 * 3600 * 1000);
  return due.toLocaleString("id-ID", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function openPayment(booking) {
  const m = PAYMENT[booking.paymentMethod] || { label: "-", icon: "" };
  const steps = {
    bank: ["Buka m-banking / ATM " + booking.paymentProvider, "Pilih menu Transfer → Virtual Account", "Masukkan nomor Virtual Account di atas", "Pastikan nominal sesuai, lalu konfirmasi"],
    ewallet: ["Buka aplikasi " + booking.paymentProvider, "Pilih menu Bayar / Scan QRIS", "Scan QRIS di atas & masukkan nominal", "Konfirmasi dengan PIN Anda"],
    qris: ["Buka aplikasi m-banking atau e-wallet apa pun", "Pilih menu Scan QRIS", "Scan QR di atas", "Konfirmasi pembayaran"],
    store: ["Datang ke kasir " + booking.paymentProvider, "Sebutkan: bayar tiket SkyFly", "Tunjukkan kode pembayaran di atas", "Bayar tunai & simpan struk"]
  }[booking.paymentMethod] || [];

  const showQr = booking.paymentMethod === "qris" || booking.paymentMethod === "ewallet";
  const amountDigits = String(booking.totalPrice);

  document.getElementById("payContent").innerHTML = `
    <div class="pay-head">
      <small>MENUNGGU PEMBAYARAN</small>
      <h3>${m.icon} ${escapeHTML(payLabel(booking))}</h3>
      <div class="pay-due">⏱ Bayar sebelum ${escapeHTML(dueText(booking))}</div>
    </div>
    <div class="pay-body">
      <div class="pay-total"><span>Total pembayaran</span><strong>${formatRupiah(booking.totalPrice)}</strong></div>
      <div class="pay-rows">
        <div><span>Kode booking</span><b>${escapeHTML(booking.id)}</b></div>
        <div><span>Rute</span><b>${escapeHTML(booking.origin)} → ${escapeHTML(booking.destination)}</b></div>
        <div><span>Harga tiket</span><b>${formatRupiah(booking.ticketPrice)}</b></div>
        <div><span>Biaya layanan</span><b>${formatRupiah(booking.adminFee)}</b></div>
      </div>
      ${showQr ? `
      <div class="pay-qris">
        <img src="qris.jpg" alt="QRIS pembayaran SkyFly" onclick="window.open('qris.jpg', '_blank')">
        <small>Ketuk gambar untuk memperbesar</small>
      </div>
      <div class="pay-code">
        <div><small>NOMINAL YANG HARUS DIBAYAR</small>
          <code>${formatRupiah(booking.totalPrice)}</code></div>
        <button type="button" class="btn secondary" id="copyCode">Salin</button>
      </div>
      <p class="pay-note">QRIS ini tidak memuat nominal otomatis — masukkan sesuai jumlah di atas, lalu tulis kode booking <b>${escapeHTML(booking.id)}</b> di catatan jika tersedia.</p>`
      : `
      <div class="pay-code">
        <div><small>${booking.paymentMethod === "bank" ? "NOMOR VIRTUAL ACCOUNT" : "KODE PEMBAYARAN"}</small>
          <code id="payCodeText">${escapeHTML(booking.paymentCode)}</code></div>
        <button type="button" class="btn secondary" id="copyCode">Salin</button>
      </div>`}
      <ol class="pay-steps">${steps.map(function (t) { return "<li>" + escapeHTML(t) + "</li>"; }).join("")}</ol>
      ${isAdmin() ? "" : '<p class="pay-note">Setelah membayar, tekan tombol di bawah. Admin akan memverifikasi pembayaran Anda.</p>'}
      <div class="pay-actions">
        <button type="button" class="btn primary full" id="confirmPay">${isAdmin() ? "✔ Tandai Lunas" : "✔ Saya Sudah Membayar"}</button>
        <button type="button" class="btn secondary full" id="payLater">Bayar Nanti</button>
      </div>
    </div>`;

  document.getElementById("copyCode").addEventListener("click", function () {
    const btn = this;
    const done = function () { btn.textContent = "Tersalin ✓"; setTimeout(function () { btn.textContent = "Salin"; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(showQr ? amountDigits : booking.paymentCode).then(done, done); else done();
  });
  document.getElementById("confirmPay").addEventListener("click", function () {
    if (isAdmin()) { markPaid(booking.id); } else { reportPaid(booking.id); }
    closePayment();
    const b = bookings.find(function (x) { return x.id === booking.id; });
    if (b) openTicket(b);
  });
  document.getElementById("payLater").addEventListener("click", closePayment);

  document.getElementById("payModal").classList.remove("hidden");
}

function closePayment() {
  document.getElementById("payModal").classList.add("hidden");
}

function markPaid(id) {
  syncData();
  const b = bookings.find(function (x) { return x.id === id; });
  if (!b || !isAdmin()) return;
  b.paymentStatus = "Lunas";
  b.paidAt = new Date().toISOString();
  saveBookings();
  updateDashboard();
  renderReports();
}

// Pengguna melapor sudah membayar -> menunggu verifikasi admin
function reportPaid(id) {
  syncData();
  const b = bookings.find(function (x) { return x.id === id; });
  if (!b || !canAccess(b) || isPaid(b)) return;
  b.paymentStatus = "Menunggu Verifikasi";
  b.reportedAt = new Date().toISOString();
  saveBookings();
  updateDashboard();
  renderReports();
}

// Admin: konfirmasi / tolak pembayaran
function confirmPayment(id) {
  if (!isAdmin()) return;
  markPaid(id);
}

function rejectPayment(id) {
  if (!isAdmin()) return;
  syncData();
  const b = bookings.find(function (x) { return x.id === id; });
  if (!b || !confirm("Tolak pembayaran ini? Status kembali ke 'Menunggu Pembayaran'.")) return;
  b.paymentStatus = "Menunggu Pembayaran";
  delete b.reportedAt;
  saveBookings();
  updateDashboard();
  renderReports();
}

function payBooking(id) {
  const b = bookings.find(function (x) { return x.id === id; });
  if (b && canAccess(b) && !isPaid(b)) openPayment(b);
}

document.getElementById("closePay").addEventListener("click", closePayment);
document.getElementById("payModal").addEventListener("click", function (e) {
  if (e.target.id === "payModal") closePayment();
});

// ======================================
// PROSES PEMESANAN
// ======================================

bookingForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const name = document.getElementById("passengerName").value.trim();
  const identity = document.getElementById("identityNumber").value.trim();
  const email = document.getElementById("email").value.trim();
  const phone = document.getElementById("phone").value.trim();

  const origin = originInput.value;
  const destination = destinationInput.value;
  const departureDate = dateInput.value;
  const airline = airlineInput.value;
  const passengerCount = Number(countInput.value);
  const flightClass = classInput.value;

  const message = document.getElementById("bookingMessage");
  message.style.color = "";

  if (origin === destination) {
    message.textContent = "Kota asal dan tujuan tidak boleh sama.";
    return;
  }

  if (!routePrice(origin, destination)) {
    message.textContent = "Rute penerbangan belum tersedia.";
    return;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const selectedDate = new Date(departureDate + "T00:00:00");

  if (selectedDate < today) {
    message.textContent = "Tanggal keberangkatan tidak boleh di masa lalu.";
    return;
  }

  if (passengerCount < 1 || passengerCount > 10) {
    message.textContent = "Jumlah penumpang harus antara 1 sampai 10.";
    return;
  }

  const isInternational = !(CITIES[origin].domestic && CITIES[destination].domestic);
  if (isInternational ? !/^[A-Za-z0-9]{5,20}$/.test(identity) : !/^[0-9]{8,20}$/.test(identity)) {
    message.textContent = isInternational
      ? "Nomor paspor harus 5-20 huruf/angka (tanpa spasi)."
      : "Nomor KTP harus berupa angka (minimal 8 digit).";
    return;
  }

  if (!/^[0-9+ -]+$/.test(phone)) {
    message.textContent = "Nomor telepon tidak valid.";
    return;
  }

  const payMethod = selectedPayMethod();
  const payProvider = providerSelect.value;

  if (!payMethod) {
    message.textContent = "Pilih metode pembayaran terlebih dahulu.";
    return;
  }
  if (!payProvider) {
    message.textContent = "Lengkapi pilihan " + PAYMENT[payMethod].providerLabel.toLowerCase() + ".";
    return;
  }
  if (payMethod === "card") {
    const cardError = validateCard();
    if (cardError) { message.textContent = cardError; return; }
  }

  const totalPrice = calculatePrice();
  const pricing = lastPricing;
  const cardDigits = document.getElementById("cardNumber").value.replace(/\s/g, "");

  const booking = {
    id: "SF" + Date.now().toString().slice(-9),
    owner: currentUser.username,
    ownerName: currentUser.name,
    name: name,
    identity: identity,
    email: email,
    phone: phone,
    origin: origin,
    destination: destination,
    departureDate: departureDate,
    airline: airline,
    passengerCount: passengerCount,
    flightClass: flightClass,
    totalPrice: totalPrice,
    ticketPrice: pricing.ticketTotal,
    adminFee: pricing.fee,
    paymentMethod: payMethod,
    paymentProvider: payProvider,
    paymentStatus: payMethod === "card" ? "Lunas" : "Menunggu Pembayaran",
    cardLast4: payMethod === "card" ? cardDigits.slice(-4) : "",
    bookingDate: new Date().toISOString()
  };

  booking.paymentCode = makePaymentCode(payMethod, payProvider, booking.id);
  if (payMethod === "card") booking.paidAt = booking.bookingDate;

  // SIMPAN DATA PEMESANAN (muat data terbaru dulu agar tidak menimpa tab lain)
  syncData();
  bookings.push(booking);
  saveBookings();

  message.style.color = "#10b981";
  message.textContent = "Pemesanan berhasil disimpan!";

  bookingForm.reset();
  countInput.value = 1;
  calculatePrice();

  updateDashboard();
  renderReports();

  // KARTU = langsung lunas -> tiket; METODE LAIN -> instruksi pembayaran
  if (isPaid(booking)) {
    openTicket(booking);
  } else {
    openPayment(booking);
  }
});

// ======================================
// DASHBOARD
// ======================================

function updateDashboard() {
  syncData();
  const mine = visibleBookings();
  const totalBookings = mine.length;

  const totalPassengers = mine.reduce(function (total, item) {
    return total + Number(item.passengerCount);
  }, 0);

  const totalRevenue = mine.reduce(function (total, item) {
    return total + (isPaid(item) ? Number(item.totalPrice) : 0);
  }, 0);

  document.getElementById("pendingBookings").textContent =
    mine.filter(function (item) { return !isPaid(item); }).length;

  document.getElementById("totalUsers").textContent =
    users.filter(function (u) { return u.role === "user"; }).length;

  document.getElementById("totalBookings").textContent =
    totalBookings;

  document.getElementById("totalPassengers").textContent =
    totalPassengers;

  document.getElementById("totalRevenue").textContent =
    formatRupiah(totalRevenue);

  const recentRows = document.getElementById("recentRows");

  const recentBookings = [...mine].reverse().slice(0, 5);

  if (recentBookings.length === 0) {
    recentRows.innerHTML =
      '<tr><td colspan="5" class="empty-state">Belum ada pemesanan.</td></tr>';
    return;
  }

  recentRows.innerHTML = recentBookings.map(function (item) {
    return `
      <tr>
        <td>${escapeHTML(item.id)}</td>
        <td>${escapeHTML(item.name)}</td>
        <td>${routeChip(item)}</td>
        <td>${formatDate(item.departureDate)}</td>
        <td>${formatRupiah(item.totalPrice)} ${statusBadge(item)}</td>
      </tr>
    `;
  }).join("");
}

// ======================================
// LAPORAN
// ======================================

function actionButtons(item) {
  const id = escapeHTML(item.id);
  let html = "";

  if (isAdmin()) {
    if (!isPaid(item)) {
      html += `<button class="btn ok" onclick="confirmPayment('${id}')">${isVerifying(item) ? "Konfirmasi" : "Tandai Lunas"}</button>`;
    }
    if (isVerifying(item)) {
      html += `<button class="btn secondary" onclick="rejectPayment('${id}')">Tolak</button>`;
    }
  } else if (item.paymentStatus === "Menunggu Pembayaran") {
    html += `<button class="btn primary" onclick="payBooking('${id}')">Bayar</button>`;
  }

  html += `<button class="btn secondary" onclick="viewTicket('${id}')">Lihat</button>`;

  if (isAdmin()) {
    html += `<button class="btn danger" onclick="deleteBooking('${id}')">Hapus</button>`;
  } else if (item.paymentStatus === "Menunggu Pembayaran") {
    html += `<button class="btn danger" onclick="deleteBooking('${id}')">Batalkan</button>`;
  }
  return html;
}

function renderReports() {
  syncData();
  const reportRows = document.getElementById("reportRows");
  const emptyReport = document.getElementById("emptyReport");
  const mine = visibleBookings();

  if (mine.length === 0) {
    reportRows.innerHTML = "";
    emptyReport.textContent = isAdmin() ? "Belum ada data pemesanan." : "Anda belum memiliki pemesanan. Yuk pesan tiket pertama Anda!";
    emptyReport.classList.remove("hidden");
    return;
  }

  emptyReport.classList.add("hidden");

  reportRows.innerHTML = [...mine].reverse().map(function (item) {
    return `
      <tr>
        <td>${escapeHTML(item.id)}</td>
        <td>${escapeHTML(item.name)}</td>
        <td>${routeChip(item)}</td>
        <td class="user-cell">${formatDate(item.departureDate)}<small>${escapeHTML(item.airline)}</small></td>
        <td class="user-cell">${formatRupiah(item.totalPrice)}<small>${escapeHTML(item.passengerCount)} penumpang · ${escapeHTML(item.flightClass || "")}</small></td>
        <td class="pay-cell"><small>${escapeHTML(payLabel(item))}</small>${statusBadge(item)}</td>
        <td data-only="admin" class="user-cell">${escapeHTML(item.ownerName || "-")}<small>${item.owner ? "@" + escapeHTML(item.owner) : ""}</small></td>
        <td class="actions">${actionButtons(item)}</td>
      </tr>
    `;
  }).join("");
}

// ---- Kelola pengguna (admin) ----
function renderUsers() {
  if (!isAdmin()) return;
  syncData();
  document.getElementById("userRows").innerHTML = users.map(function (u) {
    const own = bookings.filter(function (b) { return b.owner === u.username; });
    const spent = own.reduce(function (t, b) { return t + (isPaid(b) ? Number(b.totalPrice) : 0); }, 0);
    return `
      <tr>
        <td>${escapeHTML(u.username)}</td>
        <td>${escapeHTML(u.name)}</td>
        <td class="user-cell">${escapeHTML(u.email)}<small>${escapeHTML(u.phone)}</small></td>
        <td><span class="badge ${u.role === "admin" ? "role-admin" : "role-user"}" style="margin-left:0">${u.role === "admin" ? "ADMIN" : "PENGGUNA"}</span></td>
        <td>${own.length}</td>
        <td>${formatRupiah(spent)}</td>
        <td>${u.role === "admin" ? "—" : `<button class="btn danger" onclick="deleteUser('${escapeHTML(u.username)}')">Hapus</button>`}</td>
      </tr>`;
  }).join("");
}

function deleteUser(username) {
  if (!isAdmin()) return;
  syncData();
  const u = users.find(function (x) { return x.username === username; });
  if (!u || u.role === "admin") return;
  if (!confirm("Hapus akun @" + username + "? Riwayat pemesanannya tetap tersimpan di laporan.")) return;
  users = users.filter(function (x) { return x.username !== username; });
  saveUsers();
  renderUsers();
  updateDashboard();
}

// LIHAT TIKET DARI LAPORAN
function viewTicket(id) {
  const booking = bookings.find(function (item) {
    return item.id === id;
  });

  if (canAccess(booking)) {
    openTicket(booking);
  }
}

// HAPUS PEMESANAN
function deleteBooking(id) {
  syncData();
  const target = bookings.find(function (item) { return item.id === id; });
  if (!canAccess(target)) return;
  if (!isAdmin() && target.paymentStatus !== "Menunggu Pembayaran") return;

  const confirmDelete = confirm(
    isAdmin()
      ? "Apakah Anda yakin ingin menghapus data pemesanan ini?"
      : "Batalkan pemesanan ini?"
  );

  if (!confirmDelete) return;

  bookings = bookings.filter(function (item) {
    return item.id !== id;
  });

  saveBookings();
  renderReports();
  updateDashboard();
}

// ======================================
// TIKET DIGITAL DAN QR CODE
// ======================================

function openTicket(booking) {
  selectedTicket = booking;

  const paidNow = isPaid(booking);
  const ts = document.getElementById("ticketStatus");
  ts.textContent = paidNow ? "LUNAS" : (isVerifying(booking) ? "MENUNGGU VERIFIKASI" : "MENUNGGU BAYAR");

  document.getElementById("ticketContent").innerHTML = `
    <div class="ticket-photo" data-city="${escapeHTML(booking.destination)}">
      <span>Selamat datang di</span><b>${escapeHTML(booking.destination)}</b>
    </div>
    <div class="ticket-route">
      <div class="tc">
        <small>DARI</small>
        <span class="code">${CITIES[booking.origin] ? CITIES[booking.origin].code : ""}</span>
        <span class="city">${escapeHTML(booking.origin)}</span>
      </div>
      <div class="ticket-plane"><span>✈<em>${flightDuration(booking.origin, booking.destination)}</em></span></div>
      <div class="tc r">
        <small>TUJUAN</small>
        <span class="code">${CITIES[booking.destination] ? CITIES[booking.destination].code : ""}</span>
        <span class="city">${escapeHTML(booking.destination)}</span>
      </div>
    </div>

    <div class="ticket-airports">
      ${airportTile(booking.origin, "Bandara asal")}${airportTile(booking.destination, "Bandara tujuan")}
    </div>

    <div class="ticket-info">
      <div>
        <small>KODE BOOKING</small>
        <span>${escapeHTML(booking.id)}</span>
      </div>
      <div>
        <small>NAMA PENUMPANG</small>
        <span>${escapeHTML(booking.name)}</span>
      </div>
      <div>
        <small>TANGGAL TERBANG</small>
        <span>${formatDate(booking.departureDate)}</span>
      </div>
      <div>
        <small>MASKAPAI</small>
        <span>${escapeHTML(booking.airline)}</span>
      </div>
      <div>
        <small>KELAS</small>
        <span>${escapeHTML(booking.flightClass)}</span>
      </div>
      <div>
        <small>JUMLAH PENUMPANG</small>
        <span>${escapeHTML(booking.passengerCount)}</span>
      </div>
      <div>
        <small>TOTAL PEMBAYARAN</small>
        <span>${formatRupiah(booking.totalPrice)}</span>
      </div>
      <div>
        <small>STATUS</small>
        <span>${paidNow ? "Lunas" : (isVerifying(booking) ? "Menunggu verifikasi admin" : "Menunggu pembayaran")}</span>
      </div>
      <div>
        <small>METODE PEMBAYARAN</small>
        <span>${escapeHTML(payLabel(booking))}${booking.cardLast4 ? " •••• " + escapeHTML(booking.cardLast4) : ""}</span>
      </div>
    </div>
  `;

  refreshPhotos();
  loadAirportPhotos([CITIES[booking.origin] && CITIES[booking.origin].code, CITIES[booking.destination] && CITIES[booking.destination].code].filter(Boolean));

  const qrContainer = document.getElementById("qrcode");
  qrContainer.innerHTML = "";

  const qrData = JSON.stringify({
    kodeBooking: booking.id,
    nama: booking.name,
    asal: booking.origin,
    tujuan: booking.destination,
    tanggal: booking.departureDate,
    maskapai: booking.airline
  });

  if (typeof QRCode !== "undefined") {
    new QRCode(qrContainer, {
      text: qrData,
      width: 130,
      height: 130,
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    qrContainer.textContent = "QR Code gagal dimuat. Periksa koneksi internet.";
  }

  document.getElementById("ticketModal").classList.remove("hidden");
}

// TUTUP MODAL
document.getElementById("closeTicket").addEventListener("click", function () {
  document.getElementById("ticketModal").classList.add("hidden");
});

// KLIK DI LUAR TIKET UNTUK MENUTUP
document.getElementById("ticketModal").addEventListener("click", function (event) {
  if (event.target.id === "ticketModal") {
    this.classList.add("hidden");
  }
});

// CETAK TIKET
document.getElementById("printTicket").addEventListener("click", function () {
  window.print();
});

// ======================================
// EXPORT LAPORAN KE CSV
// ======================================

document.getElementById("exportBtn").addEventListener("click", function () {
  const exportList = visibleBookings();
  if (exportList.length === 0) {
    alert("Belum ada data untuk diekspor.");
    return;
  }

  const headers = [
    "Kode Booking",
    "Nama Penumpang",
    "Nomor Identitas",
    "Email",
    "Telepon",
    "Kota Asal",
    "Kota Tujuan",
    "Tanggal Keberangkatan",
    "Maskapai",
    "Kelas",
    "Jumlah Penumpang",
    "Harga Tiket",
    "Biaya Layanan",
    "Total Harga",
    "Metode Pembayaran",
    "Penyedia",
    "Status Pembayaran",
    "Pemesan"
  ];

  const rows = exportList.map(function (item) {
    return [
      item.id,
      item.name,
      item.identity,
      item.email,
      item.phone,
      item.origin,
      item.destination,
      item.departureDate,
      item.airline,
      item.flightClass,
      item.passengerCount,
      item.ticketPrice ?? item.totalPrice,
      item.adminFee ?? 0,
      item.totalPrice,
      PAYMENT[item.paymentMethod] ? PAYMENT[item.paymentMethod].label : "-",
      item.paymentProvider || "-",
      isPaid(item) ? "Lunas" : (isVerifying(item) ? "Menunggu Verifikasi" : "Menunggu Pembayaran"),
      item.ownerName || "-"
    ];
  });

  function csvValue(value) {
    return '"' + String(value ?? "").replace(/"/g, '""') + '"';
  }

  const csvContent = [
    headers.map(csvValue).join(","),
    ...rows.map(function (row) {
      return row.map(csvValue).join(",");
    })
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Laporan_Pemesanan_SkyFly.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
});

// ======================================
// PENGATURAN AWAL
// ======================================

// Destinasi populer (dari Jakarta)
const POPULAR = [
  ["Denpasar","🏝️","#14b8a6,#0e7490"], ["Yogyakarta","🏯","#f59e0b,#ea580c"],
  ["Labuan Bajo","🦎","#10b981,#0891b2"], ["Singapura","🦁","#ef4444,#be123c"],
  ["Tokyo","🗼","#ec4899,#7c3aed"], ["Dubai","🏙️","#d97706,#92400e"],
  ["London","🎡","#475569,#1e293b"], ["Sydney","🦘","#6366f1,#4338ca"],
  ["Paris","🥐","#8b5cf6,#db2777"], ["Seoul","🌸","#f43f5e,#a21caf"],
  ["New York","🗽","#7c3aed,#4c1d95"], ["Jayapura","🌴","#22c55e,#15803d"]
];

function renderPopular() {
  document.getElementById("popularGrid").innerHTML = POPULAR.map(function (p) {
    const c = CITIES[p[0]];
    return '<button class="dest-card" data-dest="' + c.name + '"><span class="emoji">' + p[1] + '</span>' +
      '<span class="code">' + c.code + '</span><strong>' + escapeHTML(c.name) + '</strong>' +
      '<small>mulai ' + formatRupiah(baseRoutePrice("Jakarta", c.name)) + '</small></button>';
  }).join("");

  refreshPhotos();

  document.querySelectorAll(".dest-card").forEach(function (btn) {
    btn.addEventListener("click", function () {
      originInput.value = "Jakarta";
      destinationInput.value = btn.dataset.dest;
      showPage("booking");
      calculatePrice();
    });
  });
}
renderPopular();
// Muat foto: destinasi populer dulu, lalu semua kota di latar belakang
loadPhotos(POPULAR.map(function (p) { return p[0]; })).then(function () {
  return loadPhotos(Object.keys(CITIES));
}).then(function () {
  return loadAirportPhotos(Object.keys(AIRPORTS));
});
document.getElementById("cityCount").textContent = Object.keys(CITIES).length;

// Tanggal keberangkatan minimal hari ini
const todayString = new Date().toISOString().split("T")[0];
dateInput.min = todayString;

// Reset form: hitung ulang setelah nilai dikosongkan
bookingForm.addEventListener("reset", function () {
  setTimeout(function () {
    countInput.value = 1;
    document.getElementById("bookingMessage").textContent = "";
    updatePaymentUI();
  }, 0);
});

// Hitung harga awal
calculatePrice();

// Tab login awal & pulihkan sesi
showAuthForm("login");
usersReady.then(restoreSession);

// Tampilkan data awal
updateDashboard();
renderReports();
