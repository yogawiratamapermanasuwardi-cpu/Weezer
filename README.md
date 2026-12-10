# Weezer: Navigasi Multi Tujuan Surabaya

Project 2 / EAS — Struktur Data dan Analisa Algoritma (EC234303)
Nama: Yoga Wiratama Permana Suwardi Putra

Aplikasi web yang menerima satu titik jemput dan beberapa titik tujuan di peta Surabaya, lalu menampilkan rute kunjungan, urutan tujuan, jarak tiap ruas, dan jarak total. Mirip fitur multi tujuan pada Grab/Gojek.

- **Demo (GitHub Pages):** `https://github.com/yogawiratamapermanasuwardi-cpu/Weezer`
- **Video simulasi interaktif:** `https://drive.google.com/file/d/1P1N_j4pW0_eoVvE6mygSudfFdQg3y9vB/view?usp=sharing`

## Stack

| Bagian | Teknologi | Fungsi |
|---|---|---|
| Bahasa | HTML, CSS, JavaScript | Aplikasi web tanpa build tool |
| Peta | Leaflet 1.9.4 | Menampilkan peta, marker, dan garis rute |
| Tile peta | OpenStreetMap | Layanan peta gratis |
| Hosting | GitHub Pages | Menjalankan aplikasi dari repo |

## Struktur file

- `index.html` — kerangka halaman, panel kontrol, memuat Leaflet.
- `graph.js` — data lokasi (simpul), jalan (sisi), rumus Haversine, dan algoritma Dijkstra.
- `app.js` — peta, interaksi klik, dua mode rute, dan tampilan hasil.
- `style.css` — tampilan.

## Struktur data dan algoritma

**Graf berbobot tak berarah (adjacency list).** Tiap lokasi adalah simpul, tiap jalan adalah sisi. Bobot sisi = jarak Haversine antar dua koordinat × 1,3 (faktor estimasi jalan nyata, karena jalan lebih panjang dari garis lurus). Jadi jarak pada aplikasi adalah estimasi, bukan jarak jalan sebenarnya.

**Dijkstra** (`dijkstra()` di `graph.js`): mencari jarak terpendek dari satu simpul ke semua simpul. Memakai array jarak dan himpunan simpul selesai; tiap iterasi memilih simpul belum selesai dengan jarak terkecil, lalu merelaksasi tetangganya. Kompleksitas O(V²). Peta `prev` dipakai untuk menyusun jalur (`pathTo()`).

**Mode 1: Sesuai Urutan.** Tujuan dikunjungi sesuai urutan klik. Setiap ruas dihitung dengan Dijkstra dari posisi sekarang ke tujuan berikutnya.

**Mode 2: Otomatis (Greedy Algorithm).** Urutan input diabaikan. Dari posisi sekarang, pilih tujuan yang belum dikunjungi dengan jarak Dijkstra terkecil, pindah ke sana, ulangi sampai semua tujuan selesai (strategi nearest neighbor). Greedy cepat tetapi tidak selalu menghasilkan total terpendek; tombol **Bandingkan** menunjukkan selisih kedua mode.

Kompleksitas mode greedy: k tujuan × satu Dijkstra O(V²) = O(k·V²).

## Cara menjalankan

1. Clone repo ini.
2. Jalankan server lokal di folder repo: `python -m http.server 8000`, lalu buka `http://localhost:8000`.
   (Membuka `index.html` langsung dari file akan membuat tile OpenStreetMap diblokir.)
3. Atau buka versi online lewat link GitHub Pages di atas.

## Cara pakai

1. Klik satu titik sebagai titik jemput (hijau).
2. Klik satu atau lebih titik tujuan (oranye, angka = urutan klik).
3. Tekan **Sesuai Urutan**, **Otomatis (Greedy)**, atau **Bandingkan**.
4. Tekan **Ulang** untuk memulai lagi.

## Batasan

- Graf berisi 13 lokasi terpilih di Surabaya dan 19 jalan penghubung, bukan seluruh jaringan jalan OSM.
- Jarak adalah estimasi (Haversine × 1,3).
