// ===== DATA GRAPH =====
// Setiap lokasi = simpul (vertex). Setiap jalan = sisi (edge) berbobot jarak (km).
const NODES = {
  unair:   { name: "Kampus C Unair",      lat: -7.2677, lng: 112.7842 },
  galaxy:  { name: "Galaxy Mall",         lat: -7.2757, lng: 112.7806 },
  its:     { name: "ITS Sukolilo",        lat: -7.2819, lng: 112.7948 },
  kenjeran:{ name: "Pantai Kenjeran",     lat: -7.2500, lng: 112.7920 },
  pakuwon: { name: "Pakuwon City Mall",   lat: -7.2899, lng: 112.8186 },
  gubeng:  { name: "Stasiun Gubeng",      lat: -7.2653, lng: 112.7516 },
  grand:   { name: "Grand City",          lat: -7.2615, lng: 112.7508 },
  tp:      { name: "Tunjungan Plaza",     lat: -7.2623, lng: 112.7401 },
  zoo:     { name: "Kebun Binatang Surabaya", lat: -7.2958, lng: 112.7366 },
  royal:   { name: "Royal Plaza",         lat: -7.3125, lng: 112.7338 },
  cw:      { name: "Ciputra World",       lat: -7.2912, lng: 112.7197 },
  juanda:  { name: "Bandara Juanda",      lat: -7.3798, lng: 112.7869 },
  purabaya:{ name: "Terminal Purabaya",   lat: -7.3513, lng: 112.7258 }
};

// Jalan yang menghubungkan dua lokasi (graf tak berarah)
const EDGES = [
  ["unair","galaxy"], ["unair","kenjeran"], ["unair","gubeng"],
  ["galaxy","its"], ["galaxy","gubeng"], ["its","pakuwon"],
  ["its","kenjeran"], ["its","juanda"], ["pakuwon","juanda"],
  ["pakuwon","kenjeran"], ["gubeng","grand"], ["grand","tp"],
  ["tp","zoo"], ["tp","cw"], ["gubeng","zoo"], ["zoo","royal"],
  ["royal","cw"], ["royal","purabaya"], ["juanda","purabaya"]
];

// Jarak garis lurus (rumus Haversine), hasil dalam km
function haversine(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 +
            Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Faktor 1.3: jalan nyata lebih panjang dari garis lurus (estimasi)
const ROAD_FACTOR = 1.3;

// Adjacency list: id -> [{ to, w }]
const GRAPH = {};
Object.keys(NODES).forEach(id => (GRAPH[id] = []));
EDGES.forEach(([a, b]) => {
  const w = haversine(NODES[a], NODES[b]) * ROAD_FACTOR;
  GRAPH[a].push({ to: b, w });
  GRAPH[b].push({ to: a, w });
});

// ===== DIJKSTRA =====
// Jarak terpendek dari `src` ke semua simpul. Kompleksitas O(V^2).
function dijkstra(src) {
  const dist = {}, prev = {}, done = new Set();
  Object.keys(GRAPH).forEach(id => (dist[id] = Infinity));
  dist[src] = 0;
  while (done.size < Object.keys(GRAPH).length) {
    // ambil simpul belum selesai dengan jarak terkecil
    let u = null;
    for (const id in dist) {
      if (!done.has(id) && (u === null || dist[id] < dist[u])) u = id;
    }
    if (u === null || dist[u] === Infinity) break;
    done.add(u);
    // relaksasi tetangga
    for (const { to, w } of GRAPH[u]) {
      if (dist[u] + w < dist[to]) {
        dist[to] = dist[u] + w;
        prev[to] = u;
      }
    }
  }
  return { dist, prev };
}

// Susun jalur dari src ke target memakai peta `prev`
function pathTo(prev, src, target) {
  const path = [target];
  while (path[0] !== src) path.unshift(prev[path[0]]);
  return path;
}
