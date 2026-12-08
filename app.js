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

// Marker tiap lokasi
Object.entries(NODES).forEach(([id, n]) => {
  const m = L.circleMarker([n.lat, n.lng], { radius: 9, weight: 3 }).addTo(map);
  m.bindTooltip(n.name);
  m.on("click", () => pick(id));
  markers[id] = m;
});

// ===== INTERAKSI =====
function pick(id) {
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
    m.setStyle({
      color: isStart ? "#1b7f4c" : idx >= 0 ? "#e09f3e" : "#0f4c5c",
      fillColor: isStart ? "#1b7f4c" : idx >= 0 ? "#e09f3e" : "#ffffff",
      fillOpacity: isStart || idx >= 0 ? 1 : 0.9
    });
    m.unbindTooltip();
    const label = NODES[id].name + (isStart ? " (jemput)" : idx >= 0 ? ` (tujuan ${idx + 1})` : "");
    m.bindTooltip(label, { permanent: idx >= 0, direction: "top" });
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
  start = null; dests = []; routeLayer.clearLayers();
  document.getElementById("result").innerHTML = "";
  map.setView([-7.29, 112.76], 12);
  refresh();
};

refresh();
