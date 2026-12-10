// ===== STATE =====
let start = null;      // id titik jemput
let dests = [];        // id tujuan, sesuai urutan klik
const markers = {};

// ===== PETA (Leaflet + OpenStreetMap) =====
const map = L.map("map").setView([-7.29, 112.76], 12);
// Tile resmi OpenStreetMap. Hanya jalan jika halaman dibuka lewat http(s)
// (localhost atau GitHub Pages). Dari file:// tile akan diblokir (tidak ada Referer).
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

const routeLayer = L.layerGroup().addTo(map);

// Gambar jalan (garis abu-abu tipis) agar graf terlihat
EDGES.forEach(([a, b]) => {
  L.polyline([[NODES[a].lat, NODES[a].lng], [NODES[b].lat, NODES[b].lng]],
    { color: "#8a99a6", weight: 2, opacity: 0.6 }).addTo(map);
});

// Ikon marker: bulat putih (biasa), hijau (jemput), oranye bernomor (tujuan)
function pin(kind, text = "") {
  return L.divIcon({
    className: "",
    html: `<div class="pin ${kind}">${text}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
}

// Marker tiap lokasi
Object.entries(NODES).forEach(([id, n]) => {
  const m = L.marker([n.lat, n.lng], { icon: pin("") }).addTo(map);
  m.bindTooltip(n.name, { direction: "top", offset: [0, -14] });
  m.on("click", () => pick(id));
  markers[id] = m;
});

// ===== INTERAKSI =====
function pick(id) {
  resetSim();
  routeLayer.clearLayers();
  document.getElementById("result").innerHTML = "";
  if (start === null) { start = id; }
  else if (id === start) { start = null; dests = []; }
  else if (dests.includes(id)) { dests = dests.filter(d => d !== id); }
  else { dests.push(id); }
  refresh();
}

function refresh() {
  Object.entries(markers).forEach(([id, m]) => {
    const isStart = id === start, idx = dests.indexOf(id);
    m.setIcon(isStart ? pin("start", "▶") : idx >= 0 ? pin("dest", idx + 1) : pin(""));
    m.unbindTooltip();
    const label = NODES[id].name + (isStart ? " (jemput)" : idx >= 0 ? ` (tujuan ${idx + 1})` : "");
    m.bindTooltip(label, { permanent: idx >= 0 || isStart, direction: "top", offset: [0, -16] });
  });
  const ready = start !== null && dests.length > 0;
  ["btn-order", "btn-greedy", "btn-compare"].forEach(b => (document.getElementById(b).disabled = !ready));
  document.getElementById("status").textContent =
    start === null ? "Pilih titik jemput dulu."
    : dests.length === 0 ? `Titik jemput: ${NODES[start].name}. Sekarang klik titik tujuan.`
    : `Jemput: ${NODES[start].name}. ${dests.length} tujuan dipilih.`;
}

// ===== PERENCANAAN RUTE =====
// mode "order": kunjungi sesuai urutan input.
// mode "greedy": dari posisi sekarang, selalu ke tujuan TERDEKAT yang belum dikunjungi.
function plan(mode) {
  let cur = start;
  const remaining = [...dests];
  const legs = [];
  const queue = mode === "order" ? [...dests] : null;

  while (mode === "order" ? queue.length : remaining.length) {
    const { dist, prev } = dijkstra(cur);
    let next;
    if (mode === "order") {
      next = queue.shift();
    } else {
      next = remaining.reduce((best, d) => (dist[d] < dist[best] ? d : best));
      remaining.splice(remaining.indexOf(next), 1);
    }
    legs.push({ from: cur, to: next, path: pathTo(prev, cur, next), km: dist[next] });
    cur = next;
  }
  return { legs, total: legs.reduce((s, l) => s + l.km, 0) };
}

// ===== TAMPILAN HASIL =====
const COLORS = ["#d1495b", "#2e86ab", "#7b4fa8", "#e09f3e", "#1b7f4c", "#444"];

function show(mode) {
  const { legs, total } = plan(mode);
  stopSim();
  lastLegs = legs;
  document.getElementById("btn-sim").disabled = false;
  routeLayer.clearLayers();
  const bounds = [];
  legs.forEach((leg, i) => {
    const pts = leg.path.map(id => [NODES[id].lat, NODES[id].lng]);
    bounds.push(...pts);
    L.polyline(pts, { color: COLORS[i % COLORS.length], weight: 6, opacity: 0.85 }).addTo(routeLayer);
  });
  map.fitBounds(bounds, { padding: [40, 40] });

  const title = mode === "order" ? "Sesuai Urutan" : "Otomatis (Greedy)";
  const rows = legs.map((l, i) =>
    `<li>${NODES[l.from].name} → <b>${NODES[l.to].name}</b> <span>${l.km.toFixed(1)} km</span>
     <small>via ${l.path.map(id => NODES[id].name).join(" › ")}</small></li>`).join("");
  document.getElementById("result").innerHTML =
    `<h3>${title}</h3><ol>${rows}</ol><p class="total">Total jarak: ${total.toFixed(1)} km</p>`;
}

function compare() {
  resetSim();
  const a = plan("order"), b = plan("greedy");
  const diff = a.total - b.total;
  const verdict = Math.abs(diff) < 0.05 ? "Kedua cara menghasilkan jarak yang sama."
    : diff > 0 ? `Greedy lebih pendek ${diff.toFixed(1)} km.`
    : `Sesuai Urutan lebih pendek ${(-diff).toFixed(1)} km (greedy tidak selalu optimal).`;
  document.getElementById("result").innerHTML =
    `<h3>Perbandingan</h3>
     <p>Sesuai Urutan: <b>${a.total.toFixed(1)} km</b></p>
     <p>Otomatis (Greedy): <b>${b.total.toFixed(1)} km</b></p>
     <p class="total">${verdict}</p>`;
}

document.getElementById("btn-order").onclick = () => show("order");
document.getElementById("btn-greedy").onclick = () => show("greedy");
document.getElementById("btn-compare").onclick = compare;
document.getElementById("btn-reset").onclick = () => {
  resetSim();
  start = null; dests = []; routeLayer.clearLayers();
  document.getElementById("result").innerHTML = "";
  map.setView([-7.29, 112.76], 12);
  refresh();
};

// ===== SIMULASI KURIR =====
// Marker kurir bergerak menyusuri simpul-simpul rute, berhenti sebentar di tiap tujuan.
let lastLegs = null;   // hasil plan() terakhir yang ditampilkan
let anim = null;       // id requestAnimationFrame
let courier = null;    // marker kurir

function stopSim() {
  if (anim) cancelAnimationFrame(anim);
  anim = null;
}

function resetSim() {
  stopSim();
  lastLegs = null;
  courier = null;
  document.getElementById("btn-sim").disabled = true;
}

function setStatus(text) {
  document.getElementById("status").textContent = text;
}

function simulate() {
  if (!lastLegs) return;
  stopSim();
  if (courier) routeLayer.removeLayer(courier);

  // Pecah rute jadi ruas-ruas pendek antar simpul berurutan
  const segs = [];
  lastLegs.forEach((leg, li) => {
    for (let i = 0; i < leg.path.length - 1; i++) {
      const a = NODES[leg.path[i]], b = NODES[leg.path[i + 1]];
      segs.push({ a, b, len: haversine(a, b) * ROAD_FACTOR, leg: li, arrive: i === leg.path.length - 2 });
    }
  });

  const items = document.querySelectorAll("#result li");
  items.forEach(li => li.classList.remove("done", "active"));

  const kmPerSec = 2 * Number(document.getElementById("speed").value);
  const origin = NODES[lastLegs[0].from];
  courier = L.marker([origin.lat, origin.lng], {
    icon: L.divIcon({ className: "courier", html: "🛵", iconSize: [34, 34], iconAnchor: [17, 17] }),
    zIndexOffset: 1000
  }).addTo(routeLayer);

  let si = 0, d = 0, last = performance.now(), pauseUntil = 0, curLeg = -1;

  function frame(now) {
    const dt = (now - last) / 1000;
    last = now;
    if (now < pauseUntil) { anim = requestAnimationFrame(frame); return; }
    d += dt * kmPerSec;

    // maju ke ruas berikutnya jika ruas sekarang sudah habis
    while (si < segs.length && d >= segs[si].len) {
      const s = segs[si];
      d -= s.len;
      si++;
      if (s.arrive) {                       // sampai di tujuan
        courier.setLatLng([s.b.lat, s.b.lng]);
        if (items[s.leg]) { items[s.leg].classList.remove("active"); items[s.leg].classList.add("done"); }
        if (si >= segs.length) {
          setStatus("Selesai: semua tujuan sudah dikunjungi.");
          anim = null;
          return;
        }
        setStatus(`Tiba di ${NODES[lastLegs[s.leg].to].name}`);
        pauseUntil = now + 800;
        d = 0;
        anim = requestAnimationFrame(frame);
        return;
      }
    }

    const s = segs[si];
    if (s.leg !== curLeg) {                  // mulai ruas baru
      curLeg = s.leg;
      if (items[curLeg]) items[curLeg].classList.add("active");
      setStatus(`Menuju ${NODES[lastLegs[curLeg].to].name} (tujuan ${curLeg + 1} dari ${lastLegs.length})`);
    }
    const t = d / s.len;
    courier.setLatLng([s.a.lat + (s.b.lat - s.a.lat) * t, s.a.lng + (s.b.lng - s.a.lng) * t]);
    anim = requestAnimationFrame(frame);
  }
  anim = requestAnimationFrame(frame);
}

document.getElementById("btn-sim").onclick = simulate;

refresh();
