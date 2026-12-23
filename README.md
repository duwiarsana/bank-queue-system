# Sistem Antrian Bank Berbasis Web

Sistem antrian bank lengkap yang berjalan di browser dan jaringan lokal (LAN/WiFi). Terdiri dari tiga antarmuka utama:

- **Kiosk** — layar sentuh untuk nasabah memilih layanan dan mengambil karcis nomor antrian (mendukung cetak printer thermal).
- **Display** — layar TV ruang tunggu yang menampilkan nomor yang dipanggil, riwayat panggilan, dan pengumuman suara Bahasa Indonesia otomatis.
- **Teller** — panel petugas untuk memanggil nomor berikutnya, memanggil ulang, melewati, dan menandai selesai.

Semua perangkat terhubung realtime melalui **Socket.IO** dan dilayani oleh satu server **Node.js + Express**.

---

## Daftar Isi

1. [Fitur Utama](#fitur-utama)
2. [Prasyarat](#prasyarat)
3. [Instalasi dan Menjalankan](#instalasi-dan-menjalankan)
4. [Halaman dan Peran](#halaman-dan-peran)
5. [Alur Penggunaan End-to-End](#alur-penggunaan-end-to-end)
6. [Arsitektur Sistem](#arsitektur-sistem)
7. [Struktur Folder](#struktur-folder)
8. [Detail Setiap Halaman](#detail-setiap-halaman)
9. [Aturan Antrian dan Status Tiket](#aturan-antrian-dan-status-tiket)
10. [Format Nomor Antrian](#format-nomor-antrian)
11. [Struktur Data dan Penyimpanan](#struktur-data-dan-penyimpanan)
12. [Protokol Realtime (Socket.IO)](#protokol-realtime-socketio)
13. [HTTP API](#http-api)
14. [Kustomisasi](#kustomisasi)
15. [Suara dan Pengumuman](#suara-dan-pengumuman)
16. [Cetak Karcis Thermal](#cetak-karcis-thermal)
17. [Deployment Multi-Perangkat (LAN/WiFi)](#deployment-multi-perangkat-lanwifi)
18. [Menjalankan Otomatis Saat Komputer Menyala](#menjalankan-otomatis-saat-komputer-menyala)
19. [Troubleshooting](#troubleshooting)
20. [Keamanan](#keamanan)
21. [Batasan dan Rencana Pengembangan](#batasan-dan-rencana-pengembangan)
22. [Checklist Pengujian Manual](#checklist-pengujian-manual)
23. [Riwayat Pengujian Otomatis](#riwayat-pengujian-otomatis)

---

## Fitur Utama

| Fitur | Keterangan |
|---|---|
| Realtime | Semua perubahan (ambil nomor, panggil, ulang, selesai, lewati, reset) langsung tersinkron ke semua perangkat lewat Socket.IO. |
| Kiosk multi-layanan | 3 layanan bawaan: A (Tunai), B (Non Tunai), C (Customer Service). |
| Karcis thermal | Tampilan karcis 80mm/76mm dengan CSS print khusus, opsi cetak otomatis. |
| Display TV | Nomor terakhir dipanggil ukuran besar, daftar panggilan sebelumnya, jam & tanggal, ringkasan antrian, animasi flash saat panggilan baru. |
| Panggilan suara | Pengumuman Bahasa Indonesia via Web Speech API (`speechSynthesis`), didahului nada chime (Web Audio API). |
| Panel teller | 4 counter, filter layanan, panggil berikutnya, panggil ulang, lewati, selesai, daftar antrian menunggu per layanan. |
| Multi-counter | Setiap teller memilih nomor counter sendiri; pilihan disimpan di browser. |
| Riwayat panggilan | 12 panggilan terakhir dikirim ke klien; display menampilkan panggilan terbaru + 6 sebelumnya. |
| Reset harian otomatis | Data antrian direset otomatis saat tanggal berganti (dicek saat ada aksi dan setiap 30 detik). |
| Reset manual | Tombol "Reset Antrian Hari Ini" di halaman utama (dengan konfirmasi). |
| Persistensi | State disimpan ke `data/state.json` setiap perubahan; aman jika server restart di hari yang sama. |
| Info jaringan | Halaman utama menampilkan alamat IP LAN dan tautan cepat ke tiap halaman. |
| Indikator koneksi | Pill Online/Terputus di halaman utama dan panel teller. |
| Responsif | Kiosk, display, dan teller menyesuaikan ukuran layar (TV, tablet, HP). |

---

## Prasyarat

- **Node.js 18+** (diuji dengan Node.js **v22.13.1**, npm **11.1.0**).
- Browser modern: Chrome, Edge, atau Chromium lain yang mendukung:
  - WebSocket / Socket.IO
  - Web Speech API (`speechSynthesis`) untuk suara
  - Web Audio API untuk chime
  - `backdrop-filter` untuk efek blur modal
- Untuk suara Bahasa Indonesia: voice `id-ID` harus tersedia di sistem operasi/browser (di Windows: tambahkan language pack Indonesia bila belum ada).
- Printer thermal (opsional): driver printer terpasang di OS dan terdeteksi browser.
- Perangkat kiosk/display/teller terhubung ke jaringan yang sama dengan server (bila multi-perangkat).

---

## Instalasi dan Menjalankan

```bash
# 1. Masuk ke folder project
cd bank-queue-system

# 2. Install dependency
npm install

# 3. Jalankan server
npm start
```

Setelah berjalan, terminal akan menampilkan alamat lokal dan alamat jaringan, contoh:

```text
Sistem Antrian Bank berjalan
  Lokal   : http://localhost:3000
  Jaringan: http://192.168.110.102:3000

  Kiosk   : http://localhost:3000/kiosk.html
  Display : http://localhost:3000/display.html
  Teller  : http://localhost:3000/teller.html
```

Buka `http://localhost:3000` untuk halaman utama.

### Mengganti port

Default port adalah `3000`. Ubah lewat environment variable `PORT`.

PowerShell:

```powershell
$env:PORT = 8080
npm start
```

CMD:

```cmd
set PORT=8080 && npm start
```

Atau sekali jalan di PowerShell:

```powershell
$env:PORT = 8080; npm start
```

### Daftar dependency

| Paket | Versi | Fungsi |
|---|---|---|
| `express` | `^4.21.2` | Server HTTP dan file statis (`public/`). |
| `socket.io` | `^4.8.1` | Komunikasi realtime dua arah; otomatis menyediakan client di `/socket.io/socket.io.js`. |

Tidak ada build step, bundler, atau database eksternal. Semua frontend adalah HTML/CSS/JS statis.

---

## Halaman dan Peran

| Peran | URL | Perangkat yang disarankan |
|---|---|---|
| Dashboard | `/` atau `/index.html` | Komputer admin / server |
| Kiosk | `/kiosk.html` | Layar sentuh, tablet, atau PC di pintu masuk |
| Display | `/display.html` | TV / monitor ruang tunggu (browser fullscreen) |
| Teller | `/teller.html` | PC petugas teller |

Satu halaman bisa dibuka di banyak tab/perangkat sekaligus. Setiap koneksi langsung menerima state terbaru dan semua perubahan disiarkan ke seluruh klien.

---

## Alur Penggunaan End-to-End

1. **Nasabah** menekan salah satu layanan di Kiosk (misal Tunai).
2. Server membuat tiket baru, misal `A-001`, dengan status `waiting`, lalu menyiarkan state baru ke semua halaman.
3. Kiosk menampilkan modal berisi karcis (nomor, layanan, tanggal/jam, jumlah antrian di depan). Nasabah bisa mencetak karcis; modal tertutup otomatis dalam 25 detik.
4. **Teller** memilih nomor counter (misal Teller 1), opsional memilih filter layanan, lalu menekan **Panggil Berikutnya**.
5. Server mengambil tiket `waiting` paling lama (sesuai filter), menandai nomor yang sebelumnya sedang dilayani di counter tersebut sebagai `done`, lalu mengubah tiket terpilih menjadi `called` dengan `counter` = counter teller.
6. Server menyiarkan `state` baru dan event `announce`.
7. **Display** menampilkan nomor besar + "SILAKAN MENUJU Teller 1", memutar chime + suara: *"Nomor antrian, A, nol nol satu, silakan menuju, Teller satu."*
8. Jika nasabah tidak hadir, teller bisa **Lewati** (status `skipped`) atau **Panggil Ulang** (event `announce` dikirim ulang tanpa membuat tiket baru).
9. Setelah selesai, teller menekan **Selesai** (status `done`). Nomor terakhir tetap tampil di display sebagai panggilan terakhir.
10. Siklus berulang. Saat ganti hari, antrian direset otomatis; admin juga bisa reset manual dari halaman utama.

---

## Arsitektur Sistem

```mermaid
flowchart LR
  K["Kiosk (kiosk.html)"] -->|"kiosk:take"| S["Server Express + Socket.IO"]
  T["Teller (teller.html)"] -->|"teller:call / recall / done / skip"| S
  H["Dashboard (index.html)"] -->|"admin:reset"| S
  S -->|"state"| K
  S -->|"state"| T
  S -->|"state + announce"| D["Display (display.html)"]
  S -->|"state + announce"| T
  S <-->|"baca/tulis"| F[("data/state.json")]
```

Karakteristik arsitektur:

- **Single source of truth** ada di memori server (`state`), disimpan ke file JSON setiap perubahan.
- **Broadcast penuh**: setiap perubahan mengirim seluruh `publicState()` ke semua klien, bukan delta. Karena skala antrian bank kecil, ini sederhana dan tahan terhadap klien yang baru terhubung/tertinggal.
- **Ack callback**: aksi kiosk/teller memakai acknowledgement Socket.IO untuk memberi umpan balik sukses/gagal ke pengirim aksi.
- **Tanpa build step**: file statis di `public/` langsung dilayani Express; client Socket.IO diambil dari `/socket.io/socket.io.js`.
- **Tanpa database**: persistensi berupa file JSON di `data/state.json` (dibuat otomatis saat pertama kali ada perubahan).

---

## Struktur Folder

```text
bank-queue-system/
├── package.json          # Identitas project, script start, dependency
├── package-lock.json     # Lockfile versi dependency
├── server.js             # Seluruh logika backend: HTTP, Socket.IO, state, aturan antrian
├── .gitignore            # Mengabaikan node_modules/, data/, .env, *.log
├── README.md             # Dokumentasi ini
├── data/                 # Dibuat otomatis saat runtime
│   └── state.json        # State antrian hari ini (tidak di-commit ke git)
└── public/               # File statis yang dilayani Express
    ├── index.html        # Dashboard: navigasi, info LAN, status live, reset
    ├── kiosk.html        # Kiosk ambil nomor + modal karcis + CSS print
    ├── display.html      # Layar display TV + suara + chime
    ├── teller.html       # Panel teller + antrian per layanan
    └── style.css         # Variabel warna, komponen dasar, tombol, toast, pill
```

Catatan:

- `node_modules/` dan `data/` tidak masuk repository (lihat `.gitignore`).
- Semua halaman HTML memuat `style.css` bersama lalu menambahkan `<style>` internal untuk gaya khusus halaman.

---

## Detail Setiap Halaman

### 1. Dashboard (`/` — `public/index.html`)

Fungsi:

- Kartu navigasi ke Kiosk, Display, dan Teller.
- Header dengan brand dan indikator koneksi (Online/Terputus).
- Panel **Alamat Akses di Jaringan Lokal**: mengambil `GET /api/info`, lalu menampilkan setiap alamat IP LAN dengan tautan cepat Kiosk/Display/Teller yang membuka tab baru.
- Panel **Status Antrian Saat Ini**: live via Socket.IO, menampilkan jumlah menunggu per layanan dan nomor yang sedang dipanggil di tiap Teller.
- Tombol **Reset Antrian Hari Ini**: meminta konfirmasi (`confirm`), lalu mengirim event `admin:reset`.
- Toast notifikasi untuk hasil reset.

Catatan perilaku:

- Daftar alamat LAN diambil sekali saat halaman dimuat (tidak realtime).
- Alamat yang tampil bisa mencakup adapter virtual (VPN, WSL, Hyper-V, Docker). Pilih IP yang sesuai dengan jaringan perangkat lain (biasanya `192.168.x.x` atau `10.x.x.x`).

### 2. Kiosk (`/kiosk.html`)

Fungsi:

- Jam dan tanggal live (update tiap detik).
- Kartu layanan dibuat dinamis dari `state.services` yang dikirim server.
- Setiap kartu menampilkan kode layanan, nama, deskripsi, jumlah orang menunggu (live), dan ajakan "Ambil nomor →".
- Menekan kartu mengirim `kiosk:take` dengan `{ service: <kode> }`.
- Guard `busy` mencegah dua tiket tercipta akibat klik ganda cepat.
- Modal karcis menampilkan:
  - Nama bank dan cabang (teks statis di `buildReceipt`)
  - Tanggal dan jam pengambilan
  - Nama layanan
  - Nomor antrian besar
  - "Antrian di depan Anda: N orang" (jumlah tiket `waiting` lain di layanan yang sama saat tiket dibuat)
  - Pesan untuk menunggu panggilan di layar display
- Hitung mundur 25 detik; modal menutup otomatis dan timer dihentikan bila ditutup manual.
- Tombol **Cetak Karcis** memanggil `window.print()`.
- Checkbox **Cetak otomatis tanpa klik**: bila aktif, `window.print()` dipanggil otomatis 350ms setelah modal tampil. Preferensi disimpan di `localStorage` key `kioskAutoPrint` (`'1'`/`'0'`).
- Tombol **Ambil Nomor Lagi** menutup modal dan mengosongkan pratinjau cetak.

Teks karcis:

```text
BANK NUSANTARA
Kantor Cabang Utama
--------------------------------
Tanggal       24/12/2026 09:15
Layanan       Tunai
--------------------------------
       NOMOR ANTRIAN
           A-001
           Tunai
--------------------------------
Antrian di depan Anda: 2 orang
Mohon menunggu nomor Anda dipanggil pada layar display.
Simpan karcis ini.
```

### 3. Display (`/display.html`)

Fungsi:

- Header: brand dan jam (`HH:MM:SS`) + tanggal panjang Bahasa Indonesia.
- Panel utama "NOMOR ANTRIAN":
  - Nomor terakhir dipanggil ukuran sangat besar (gradient text).
  - "SILAKAN MENUJU" + nama Teller (misal `Teller 1`).
  - Nama layanan tiket terakhir.
- Panel kanan "PANGGILAN SEBELUMNYA": hingga 6 panggilan setelah panggilan terbaru, masing-masing menampilkan nomor dan tujuan (`ke Teller N`).
- Footer: chip ringkasan jumlah menunggu per layanan + status nomor aktif di setiap Teller (chip disorot saat ada nomor aktif), serta teks berjalan statis.
- Animasi `flash` pada panel utama setiap ada event `announce` (border glow + nomor membesar-mengecil).
- Audio:
  - Nada chime dua sinus (880 Hz dan 1174,66 Hz) via Web Audio API.
  - Diikuti pengumuman suara via Web Speech API.
  - Tombol **Suara: ON/OFF** di header.
  - Karena kebijakan autoplay browser, setiap kali halaman dimuat muncul overlay **Aktifkan Suara Display**; satu klik pada "Aktifkan Suara" membuka izin audio untuk sesi tersebut. Tombol "Lanjutkan tanpa suara" menutup overlay dan menyimpan preferensi mati.
  - Preferensi disimpan di `localStorage` key `displaySound` (`'1'`/`'0'`). Jika `'0'`, overlay tidak ditampilkan.
- Data yang dipakai: `calls[0]` sebagai panggilan terbaru; `calls[1..6]` sebagai riwayat.
- Riwayat dan panggilan terbaru bertahan setelah tiket berstatus `done`; tiket `skipped` tidak ditampilkan di display.
- Responsif: di bawah lebar 900px, layout menjadi satu kolom dan riwayat dibatasi.

### 4. Teller (`/teller.html`)

Fungsi:

- Header:
  - Dropdown **Counter** berisi `Teller 1` s/d `Teller 4`; nilai disimpan di `localStorage` key `tellerCounter`.
  - Checkbox **Suara di perangkat ini** (default mati); nilai disimpan di `localStorage` key `tellerSound`. Bila aktif, panel teller ikut mengucapkan pengumuman (tanpa chime) saat event `announce` diterima — berguna bila speaker ada di meja teller.
  - Indikator koneksi Online/Terputus.
- Kartu "Sedang dilayani — Teller N":
  - Menampilkan nomor yang sedang dipanggil di counter terpilih, nama layanan, dan jam panggil (`dipanggil HH:MM`).
  - Tombol **Panggil Ulang**, **Lewati**, **Selesai** (otomatis nonaktif bila tidak ada nomor aktif di counter tersebut).
- Kartu "Ambil nomor berikutnya":
  - Dropdown filter layanan: "Semua layanan" atau per layanan (`A - Tunai`, dst.).
  - Tombol besar **Panggil Berikutnya**.
- Daftar antrian per layanan (grid kartu):
  - Jumlah menunggu per layanan.
  - Menampilkan maksimal 10 nomor menunggu, diurutkan dari yang paling lama; chip pertama (yang akan dipanggil berikutnya) disorot biru.
  - Jika lebih dari 10, tampil `+N lagi`.
- Toast untuk hasil setiap aksi (sukses/error).

Catatan perilaku:

- Filter layanan hanya memengaruhi pencarian kandidat saat memanggil; filter tidak mengubah tampilan daftar antrian.
- Jika dua teller memilih nomor counter yang sama, keduanya berbagi nomor aktif counter tersebut (perilaku mengikuti counter, bukan identitas petugas).
- Memanggil **Panggil Berikutnya** saat masih ada nomor aktif di counter yang sama akan otomatis menandai nomor aktif lama sebagai `done` dan memanggil nomor baru.

---

## Aturan Antrian dan Status Tiket

### Status tiket

| Status | Arti | Muncul di waiting | Muncul di calls/display |
|---|---|---|---|
| `waiting` | Menunggu dipanggil | Ya | Tidak |
| `called` | Sedang dipanggil/dilayani di sebuah counter | Tidak | Ya |
| `done` | Selesai dilayani atau superseded oleh panggilan berikutnya di counter yang sama | Tidak | Ya |
| `skipped` | Dilewati petugas | Tidak | Tidak |

Catatan:

- Tiket `skipped` **tidak** dikembalikan ke antrian; tiket tersebut hilang dari tampilan dan tidak akan dipanggil lagi. (Lihat bagian [Batasan](#batasan-dan-rencana-pengembangan).)
- Tiket yang di-`done` karena tombol Selesai maupun karena digantikan panggilan baru di counter yang sama sama-sama berstatus `done`.

### Urutan pemanggilan

- Kandidat: tiket `waiting` (difilter layanan bila filter dipilih).
- Dipilih yang `createdAt` paling kecil (FIFO global lintas layanan bila tanpa filter; FIFO per layanan bila difilter).
- Posisi "antrian di depan Anda" dihitung saat tiket dibuat: jumlah tiket `waiting` lain pada layanan yang sama (hanya tiket yang sudah ada saat itu; tiket layanan lain tidak dihitung).
- Satu counter hanya punya satu tiket `called` aktif pada satu waktu.
- Pemanggilan ulang tidak mengubah `calledAt` dan tidak membuat tiket baru; hanya mengirim event `announce` lagi.
- Di layar display, "panggilan terbaru" adalah tiket `called`/`done` dengan `calledAt` terbesar.

### Reset

- **Otomatis harian**: fungsi `ensureDate()` membandingkan `state.date` dengan tanggal lokal hari ini (`YYYY-MM-DD`). Jika berbeda, state diganti state baru (nomor kembali ke `001`, semua tiket hilang), disimpan, dan disiarkan. Dipanggil pada setiap aksi kiosk/teller dan oleh interval 30 detik.
- **Saat start server**: bila `data/state.json` bertanggal selain hari ini (atau rusak/tidak ada), server mulai dengan state baru.
- **Manual**: event `admin:reset` dari halaman utama (dengan dialog konfirmasi).

---

## Format Nomor Antrian

```text
<kode layanan>-<tiga digit nomor>
```

Contoh: `A-001`, `A-002`, `B-001`, `C-010`.

- Kode layanan diambil dari konstanta `SERVICES` di `server.js` (bawaan `A`, `B`, `C`).
- Penomoran per layanan, mulai dari 1 setiap hari, padding 3 digit (di atas 999 menjadi 4 digit otomatis karena `padStart` tidak memotong).
- Pengucapan suara: setiap digit dibaca terpisah. `A-001` → "A, nol nol satu". `C-010` → "C, nol satu nol".
- `A-1000` → "A, satu nol nol nol".

Nama counter untuk suara: `Teller 1` → "Teller satu", berlaku untuk angka 1–10 (peta kata di frontend).

---

## Struktur Data dan Penyimpanan

### File state: `data/state.json`

```json
{
  "date": "2026-12-24",
  "seq": 3,
  "lastNumber": {
    "A": 2,
    "B": 1,
    "C": 0
  },
  "tickets": [
    {
      "id": 1,
      "number": "A-001",
      "service": "A",
      "serviceName": "Tunai",
      "status": "done",
      "counter": 1,
      "createdAt": 1792800000000,
      "calledAt": 1792800060000,
      "doneAt": 1792800180000
    },
    {
      "id": 2,
      "number": "A-002",
      "service": "A",
      "serviceName": "Tunai",
      "status": "called",
      "counter": 1,
      "createdAt": 1792800010000,
      "calledAt": 1792800190000,
      "doneAt": null
    },
    {
      "id": 3,
      "number": "B-001",
      "service": "B",
      "serviceName": "Non Tunai",
      "status": "skipped",
      "counter": 2,
      "createdAt": 1792800020000,
      "calledAt": 1792800200000,
      "doneAt": null,
      "skippedAt": 1792800210000
    }
  ]
}
```

Keterangan field:

| Field | Tipe | Keterangan |
|---|---|---|
| `date` | string | Tanggal state (`YYYY-MM-DD`, waktu lokal server). |
| `seq` | number | Counter id tiket, terus naik; tidak direset selain reset state. |
| `lastNumber` | object | Nomor terakhir yang dikeluarkan per kode layanan. |
| `tickets` | array | Semua tiket hari ini (termasuk `done` dan `skipped`). |
| `tickets[].id` | number | ID internal unik. |
| `tickets[].number` | string | Nomor antrian yang ditampilkan. |
| `tickets[].service` | string | Kode layanan. |
| `tickets[].serviceName` | string | Nama layanan saat tiket dibuat. |
| `tickets[].status` | string | `waiting` \| `called` \| `done` \| `skipped`. |
| `tickets[].counter` | number \| null | Counter tempat tiket dipanggil. |
| `tickets[].createdAt` | number | Timestamp epoch ms saat tiket dibuat. |
| `tickets[].calledAt` | number \| null | Timestamp saat dipanggil. |
| `tickets[].doneAt` | number \| null | Timestamp saat selesai/digantikan. |
| `tickets[].skippedAt` | number | Ada hanya bila status `skipped`. |

Catatan penyimpanan:

- Penulisan file dilakukan sinkron (`fs.writeFileSync`) setiap ada perubahan state. Cocok untuk volume antrian bank dan sederhana; tidak untuk skala besar.
- Folder `data/` dibuat otomatis (`fs.mkdirSync(..., { recursive: true })`).
- Tidak ada pembersihan tiket lama di hari yang sama; `tickets` tumbuh sampai reset harian.
- State hanya disimpan ke file saat ada perubahan; state baru hasil deteksi ganti tanggal langsung disimpan oleh `ensureDate()`.
- Menghapus `data/state.json` (saat server mati) akan memulai antrian dari nol.

### Payload `state` yang disiarkan server

```json
{
  "date": "2026-12-24",
  "services": [
    { "code": "A", "name": "Tunai", "desc": "Setoran, penarikan, dan transfer" },
    { "code": "B", "name": "Non Tunai", "desc": "Pembukaan rekening dan layanan kartu" },
    { "code": "C", "name": "Customer Service", "desc": "Informasi dan pengaduan" }
  ],
  "waiting": {
    "A": [ /* tiket waiting layanan A, urut createdAt naik */ ],
    "B": [],
    "C": []
  },
  "calls": [
    /* maksimal 12 tiket berstatus called/done, urut calledAt turun */
  ],
  "counters": {
    "1": { "current": { /* tiket called di counter 1 */ } },
    "2": { "current": null },
    "3": { "current": null },
    "4": { "current": null }
  }
}
```

Pembatasan payload:

- `waiting` berisi seluruh tiket `waiting` per layanan (di klien kiosk hanya jumlahnya yang dipakai; di teller ditampilkan maksimal 10 chip per layanan).
- `calls` dibatasi 12 tiket terbaru (display memakai 1 terbaru + 6 riwayat).
- `counters` memuat objek `current` (tiket `called` aktif) per counter 1–4.

---

## Protokol Realtime (Socket.IO)

URL koneksi: origin server yang sama (`io()` tanpa argumen di frontend). Client library tersedia di `/socket.io/socket.io.js`.

### Event dari server ke client

| Event | Payload | Penerima | Kapan |
|---|---|---|---|
| `state` | `publicState` (lihat di atas) | Semua | Saat koneksi baru, dan setiap ada perubahan state (take, call, recall?, done, skip, reset, ganti hari). *Recall tidak mengubah state sehingga tidak memicu `state`.* |
| `announce` | `{ ticket, counterName, kind: "call" \| "recall", at }` | Semua | Saat `teller:call` berhasil dan saat `teller:recall` berhasil. `ticket` adalah objek tiket lengkap. |

Catatan: `announce` disiarkan ke semua klien; display memakainya untuk flash + suara. Panel teller juga mendengarkan tetapi hanya bersuara bila toggle "Suara di perangkat ini" aktif. Kiosk/dashboard mengabaikan `announce`.

### Event dari client ke server (dengan acknowledgement)

Semua handler kecuali `admin:reset` mengirim balasan lewat callback ack berupa objek `{ ok, ... }`.

| Event | Payload | Balasan sukses | Balasan gagal | Efek |
|---|---|---|---|---|
| `kiosk:take` | `{ service: "A" }` | `{ ok: true, ticket, position }` | `{ ok: false, error }` | Membuat tiket `waiting` baru; `position` = jumlah tiket `waiting` lain di layanan sama. Error bila kode layanan tidak dikenal. |
| `teller:call` | `{ counter: 1, service: "A" \| null }` | `{ ok: true, ticket }` | `{ ok: false, error }` | Menandai tiket aktif lama di counter itu `done` (bila ada), memanggil tiket `waiting` tertua (sesuai filter). Error bila counter di luar 1–4, layanan tidak valid, atau tidak ada antrian menunggu. |
| `teller:recall` | `{ counter: 1 }` | `{ ok: true, ticket }` | `{ ok: false, error }` | Menyiarkan ulang `announce` untuk tiket aktif di counter. Error bila tidak ada tiket aktif/counter tidak valid. |
| `teller:done` | `{ counter: 1 }` | `{ ok: true, ticket }` | `{ ok: false, error }` | Menandai tiket aktif di counter sebagai `done` (+ `doneAt`). Error bila tidak ada tiket aktif. |
| `teller:skip` | `{ counter: 1 }` | `{ ok: true, ticket }` | `{ ok: false, error }` | Menandai tiket aktif di counter sebagai `skipped` (+ `skippedAt`). Error bila tidak ada tiket aktif. |
| `admin:reset` | tidak ada (callback langsung) atau `{}` + callback | `{ ok: true }` | — | Mengganti state dengan state baru, simpan, siarkan `state`. |

Pesan error yang mungkin:

- `Layanan tidak dikenal.`
- `Counter tidak valid.`
- `Layanan tidak valid.`
- `Tidak ada antrian yang menunggu.`
- `Tidak ada nomor yang sedang dipanggil di counter ini.`
- `Tidak ada nomor yang sedang dilayani.`

Perilaku `admin:reset`: handler menerima `(payload, ack)`; jika argumen pertama adalah fungsi, dianggap callback; jika bukan, argumen kedua dipakai sebagai callback. Frontend mengirim `socket.emit('admin:reset', callback)`.

### Contoh klien Socket.IO (Node.js)

Install di project terpisah: `npm install socket.io-client`.

```js
const { io } = require('socket.io-client');
const socket = io('http://localhost:3000');

const emitAck = (event, payload) =>
  new Promise((resolve) => socket.emit(event, payload, resolve));

socket.on('state', (state) => {
  console.log('menunggu A:', state.waiting.A.length, '| panggilan terakhir:', state.calls[0]?.number);
});

socket.on('announce', (p) => {
  console.log(`[${p.kind}] ${p.ticket.number} -> ${p.counterName}`);
});

(async () => {
  await new Promise((r) => socket.on('connect', r));

  console.log(await emitAck('kiosk:take', { service: 'A' }));       // ambil nomor
  console.log(await emitAck('teller:call', { counter: 1, service: null })); // panggil berikutnya
  console.log(await emitAck('teller:recall', { counter: 1 }));       // panggil ulang
  console.log(await emitAck('teller:done', { counter: 1 }));         // selesai
  console.log(await emitAck('teller:skip', { counter: 1 }));         // lewati (jika masih ada)

  // reset hanya untuk demo:
  // await new Promise((r) => socket.emit('admin:reset', r));
})();
```

Rekomendasi transport: client Node di atas memakai polling lalu upgrade WebSocket (default Socket.IO). Bila ingin paksa WebSocket: `io(url, { transports: ['websocket'] })`.

---

## HTTP API

Hanya ada satu endpoint dinamis; sisanya file statis dari folder `public/`.

### `GET /api/info`

Respons `200 application/json`:

```json
{
  "port": 3000,
  "addresses": ["100.86.251.21", "192.168.110.102", "10.242.184.239", "172.21.16.1"]
}
```

- `port`: port server aktif.
- `addresses`: semua alamat IPv4 non-internal dari `os.networkInterfaces()` (bisa termasuk adapter virtual/VPN).

### File statis

| Path | File |
|---|---|
| `/` | `public/index.html` |
| `/index.html` | `public/index.html` |
| `/kiosk.html` | `public/kiosk.html` |
| `/display.html` | `public/display.html` |
| `/teller.html` | `public/teller.html` |
| `/style.css` | `public/style.css` |
| `/socket.io/socket.io.js` | Disajikan otomatis oleh Socket.IO |

Server mendengarkan di `0.0.0.0` sehingga dapat diakses dari perangkat lain di jaringan yang sama.

---

## Kustomisasi

### Mengubah layanan

Edit konstanta `SERVICES` di `server.js`:

```js
const SERVICES = [
  { code: 'A', name: 'Tunai', desc: 'Setoran, penarikan, dan transfer' },
  { code: 'B', name: 'Non Tunai', desc: 'Pembukaan rekening dan layanan kartu' },
  { code: 'C', name: 'Customer Service', desc: 'Informasi dan pengaduan' },
];
```

Aturan:

- `code` sebaiknya satu huruf besar unik (dipakai sebagai prefix nomor dan kunci `waiting`).
- Setelah mengubah layanan, restart server. Data state lama yang memuat kode layanan lama tetap dimuat, tetapi tidak tampil di UI baru; reset manual disarankan setelah perubahan konfigurasi.
- Warna kartu layanan di kiosk mengikuti style `.service-code` (sama untuk semua layanan). Bila ingin warna per layanan, tambahkan style berdasarkan `data-code`.

### Mengubah counter

Di `server.js`:

```js
const COUNTERS = [1, 2, 3, 4];
```

Frontend teller memiliki daftar counter tersendiri di dalam `teller.html`:

```js
const COUNTERS = [1, 2, 3, 4];
```

Keduanya harus disamakan. Display dan dashboard mengikuti jumlah counter dari server (`state.counters`), jadi tidak perlu diubah.

### Mengubah nama bank dan cabang

Nama bank/cabang adalah teks statis di frontend:

- Kiosk: header (`BANK NUSANTARA`, `Kiosk Antrian`), inisial logo `BN`, dan `buildReceipt()` (`BANK NUSANTARA`, `Kantor Cabang Utama`).
- Display: header (`BANK NUSANTARA`, `Display Antrian`), inisial `BN`.
- Teller: header (`BANK NUSANTARA`, `Panel Teller`), inisial `BN`.
- Dashboard: header (`BANK NUSANTARA`, `Sistem Antrian Berbasis Web`), inisial `BN`; judul `<title>`.
- Judul tab browser ada di `<title>` masing-masing HTML.

### Mengubah hitung mundur kiosk

Di `kiosk.html`: ubah nilai `25` pada `let secondsLeft = 25;`, `startCountdown()`, dan teks `<span id="countdown">25</span>`.

### Mengubah tema warna

Variabel CSS di `public/style.css`:

```css
:root {
  --navy: #0b2a4a;
  --navy-2: #103a66;
  --blue: #1565c0;
  --blue-2: #0d47a1;
  --sky: #e9f2fc;
  --amber: #f5a623;
  --green: #1b9e5a;
  --green-dark: #128048;
  --red: #c62828;
  --text: #16222e;
  --muted: #6a7b8d;
  --line: #dbe4ee;
  --bg: #f1f6fb;
  --radius: 18px;
  --shadow: 0 12px 32px rgba(11, 42, 74, 0.12);
}
```

Beberapa warna display dan kiosk juga di-hardcode di `<style>` masing-masing halaman (misal background `#071626`, gradient nomor display, warna tombol panggil `#f5a623`).

### Mengubah format nomor

Di `server.js`, `takeTicket()`:

```js
const number = `${serviceCode}-${String(state.lastNumber[serviceCode]).padStart(3, '0')}`;
```

Ubah `padStart(3, '0')` untuk jumlah digit. Pastikan fungsi `spellTicket()` di `display.html` dan `teller.html` tetap bisa memisahkan `kode` dan digit berdasarkan tanda `-`.

### Mengubah peta ucapan angka

Di `display.html` dan `teller.html`:

```js
const DIGITS = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'];
const COUNTER_WORDS = { 1: 'satu', 2: 'dua', 3: 'tiga', 4: 'empat', 5: 'lima', 6: 'enam', 7: 'tujuh', 8: 'delapan', 9: 'sembilan', 10: 'sepuluh' };
```

### Menambah logo

Ganti `<div class="brand-mark">BN</div>` dengan `<img src="/logo.png" alt="Logo" class="brand-mark" />` di tiap halaman dan letakkan file logo di `public/`. Atur `object-fit: contain` bila perlu.

---

## Suara dan Pengumuman

### Teks pengumuman

Fungsi `buildSpeech(p)` di `display.html` dan `teller.html`:

```js
const prefix = p.kind === 'recall' ? 'Panggilan ulang. ' : '';
return `${prefix}Nomor antrian, ${spellTicket(p.ticket.number)}, silakan menuju, ${counterSpeech(p.counterName)}.`;
```

Contoh hasil:

| Kondisi | Ucapan |
|---|---|
| Panggil `A-001` ke Teller 1 | "Nomor antrian, A, nol nol satu, silakan menuju, Teller satu." |
| Panggil ulang `A-001` ke Teller 1 | "Panggilan ulang. Nomor antrian, A, nol nol satu, silakan menuju, Teller satu." |
| Panggil `B-010` ke Teller 2 | "Nomor antrian, B, nol satu nol, silakan menuju, Teller dua." |

### Nada chime (khusus display)

- Dua nada sinus: 880 Hz lalu 1.174,66 Hz dengan jeda 0,18 detik.
- Gain di-ramp dari 0,0001 ke 0,25 lalu decay eksponensial ke 0,001 selama 0,5 detik.
- Setelah total ±650ms, pengumuman suara diputar.
- Implementasi memakai `AudioContext` yang dibuat malas dan di-`resume()` saat aktivasi.

### Pemilihan voice

`speak()` memilih voice pertama dengan `lang` berawalan `id` (`/^id([-_]|$)/i`), jika tidak ada mencari nama voice yang mengandung "indones". Bila tidak ditemukan, `utter.lang = 'id-ID'` tetap diset dan browser memakai voice default.

Setelan utterance: `lang = 'id-ID'`, `rate = 0.92`, `pitch = 1`.

### Batasan browser

- Chrome/Edge memblokir suara tanpa interaksi pengguna. Karena itu display menampilkan overlay aktivasi suara sekali setiap halaman dimuat. Untuk display TV tanpa interaksi rutin, gunakan browser kiosk dan klik aktivasi sekali setelah boot, atau perluas kode agar melakukan aktivasi otomatis di lingkungan yang mengizinkan (misal kebijakan autoplay khusus).
- Daftar voice dapat dimuat asinkron; kode memanggil `getVoices()` saat bicara dan saat aktivasi.
- `speechSynthesis.cancel()` dipanggil sebelum bicara dan jeda 80ms untuk menghindari bug antrean di Chromium.
- Jika tidak ada voice Indonesia di OS, pengucapan bisa terdengar dengan aksen voice default.
- Di Windows, tambahkan bahasa Indonesia melalui Settings → Time & Language → Language & region bila voice `id-ID` belum ada.

### Toggle suara

| Halaman | Kontrol | localStorage | Default |
|---|---|---|---|
| Display | Tombol `Suara: ON/OFF` + overlay aktivasi | `displaySound` | Aktif bila pengguna mengaktifkan; bila `'0'` overlay tidak tampil |
| Teller | Checkbox "Suara di perangkat ini" | `tellerSound` | Mati (`'0'`) |

Teller hanya bicara (tanpa chime) saat `announce` masuk dan toggle aktif. Jika display dan teller sama-sama bersuara di ruangan yang sama, akan terjadi pengumuman ganda; matikan salah satunya.

---

## Cetak Karcis Thermal

### Cara kerja

- Karcis yang tampil di modal dan yang dicetak berasal dari HTML yang sama (`buildReceipt()`), ditempatkan di dua elemen:
  - `#receipt` untuk pratinjau modal.
  - `#ticketPrint` untuk output print.
- CSS print di `kiosk.html`:

```css
@media print {
  body.kiosk { background: #fff !important; }
  body.kiosk > * { display: none !important; }
  body.kiosk .ticket-print { display: block; }
  .ticket-print { width: 76mm; padding: 3mm 2mm; color: #000; font-family: "Courier New", monospace; }
  .ticket-print .receipt { border: 0; border-radius: 0; padding: 0; background: #fff; }
  @page { margin: 0; }
}
```

- Pratinjau di layar memakai border dashed, font monospace, dan ditempel pada `#receipt`; saat print, border dihilangkan.

### Mencetak

1. Pastikan driver printer thermal terpasang dan printer dipilih sebagai default atau dipilih di dialog print.
2. Di dialog print browser:
   - Matikan **Headers and footers**.
   - Matikan **Background graphics** (opsional, karcis tidak bergantung warna).
   - Margin: **None**.
   - Paper size: sesuaikan printer (bawaan CSS 76mm; untuk kertas 58mm ubah `width: 76mm` menjadi misal `52mm`).
3. Opsi cepat:
   - Centang **Cetak otomatis tanpa klik** di modal kiosk untuk memanggil `window.print()` otomatis setelah tiket terbit (masih memunculkan dialog print).
   - Untuk cetak langsung tanpa dialog, jalankan browser dengan flag `--kiosk-printing` (Chrome/Edge) dan pastikan printer default sudah diset.
4. Untuk kiosk layar penuh:

```bat
"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk --kiosk-printing "http://localhost:3000/kiosk.html"
```

atau Edge:

```bat
msedge.exe --kiosk --edge-kiosk-type=fullscreen --kiosk-printing "http://localhost:3000/kiosk.html"
```

Catatan:

- Panjang kertas: `@page` hanya mengatur margin, bukan tinggi; sebagian driver thermal memotong sesuai konten, sebagian lain memakai ukuran roll default. Sesuaikan di driver printer bila perlu.
- Nama bank di karcis diatur di `buildReceipt()` (`BANK NUSANTARA` / `Kantor Cabang Utama`).

---

## Deployment Multi-Perangkat (LAN/WiFi)

1. Jalankan server di satu komputer (misal PC admin) dan biarkan menyala.
2. Pastikan komputer server dan perangkat lain (kiosk, TV display, PC teller) berada di jaringan yang sama.
3. Buka halaman utama dari perangkat lain memakai IP LAN server, misal `http://192.168.110.102:3000`. Daftar IP dan tautan cepat tersedia di panel **Alamat Akses di Jaringan Lokal**, atau lihat log server saat start.
4. Bila tidak bisa diakses:
   - Izinkan Node.js di Windows Firewall (centang Private network), atau buat rule manual (PowerShell sebagai Administrator):

     ```powershell
     New-NetFirewallRule -DisplayName "Antrian Bank 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
     ```

   - Pastikan jaringan ditandai "Private" bukan "Public" (Windows bisa memblokir koneksi masuk di profil Public).
   - Pastikan pemisahan klien (AP isolation) di router/WiFi tidak mengaktifkan isolasi antar perangkat.
   - Pilih IP adapter yang benar (bukan adapter VPN/WSL/Hyper-V/Docker).
5. Buka tiap perangkat ke URL perannya:
   - Kiosk: `http://<IP>:3000/kiosk.html`
   - Display: `http://<IP>:3000/display.html` (tekan F11 / mode kiosk)
   - Teller: `http://<IP>:3000/teller.html`
6. Untuk TV display, aktifkan mode kiosk browser agar tidak ada address bar dan tidak sleep:

```bat
msedge.exe --kiosk --edge-kiosk-type=fullscreen "http://localhost:3000/display.html"
```

Matikan screen saver/sleep di Windows untuk perangkat display dan kiosk.

7. IP LAN bisa berubah bila DHCP memberi alamat baru. Solusi: reserve IP di router (DHCP reservation) atau gunakan hostname komputer. Bila IP berubah, kolom alamat di dashboard akan mengikuti IP baru saat halaman dimuat ulang; halaman lain yang sudah terbuka tetap terhubung ke IP lama dan perlu dibuka ulang dengan alamat baru.

8. Latensi: semua perangkat sebaiknya berada di jaringan lokal yang sama; tidak ada kebutuhan internet. Socket.IO melakukan reconnect otomatis bila koneksi putus sementara.

---

## Menjalankan Otomatis Saat Komputer Menyala

Beberapa opsi (pilih salah satu, sesuaikan path):

### Opsi A — Task Scheduler Windows

1. Buat file `start-antrian.bat`:

   ```bat
   @echo off
   cd /d C:\Users\duwiarsana\bank-queue-system
   npm start
   ```

2. Buka Task Scheduler → Create Task:
   - Trigger: **At startup** (atau At log on).
   - Action: Start program `C:\Users\duwiarsana\bank-queue-system\start-antrian.bat`.
   - Centang **Run whether user is logged on or not** bila ingin berjalan tanpa login.
   - Start in: `C:\Users\duwiarsana\bank-queue-system`.

### Opsi B — PM2 (Node process manager)

```bash
npm install -g pm2
pm2 start server.js --name antrian-bank
pm2 save
pm2 startup
# jalankan perintah yang disarankan pm2 untuk mendaftarkan startup
```

Perintah berguna:

```bash
pm2 status
pm2 logs antrian-bank
pm2 restart antrian-bank
pm2 stop antrian-bank
```

### Opsi C — NSSM (Windows service)

Pasang NSSM, lalu:

```bat
nssm install AntrianBank "C:\Program Files\nodejs\node.exe" "C:\Users\duwiarsana\bank-queue-system\server.js"
nssm set AntrianBank AppDirectory "C:\Users\duwiarsana\bank-queue-system"
nssm start AntrianBank
```

### Opsi D — Shortcut Startup

Letakkan shortcut ke `start-antrian.bat` (dengan jendela disembunyikan bila perlu) di folder `shell:startup`.

Saran tambahan: buat browser kiosk/display juga auto-start dengan flag kiosk seperti bagian sebelumnya.

---

## Troubleshooting

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| `EADDRINUSE: address already in use :::3000` | Port 3000 dipakai proses lain atau server lama masih jalan | Hentikan proses lama, atau jalankan dengan port lain (`$env:PORT = 8080; npm start`). Cek proses pemakai port: `Get-NetTCPConnection -LocalPort 3000 -State Listen`. |
| `'npm' is not recognized` | Node.js belum terpasang / PATH belum memuat npm | Install Node.js LTS, buka ulang terminal, cek `node -v` dan `npm -v`. |
| Perangkat lain tidak bisa membuka alamat IP | Firewall, jaringan berbeda, AP isolation, salah adapter | Lihat bagian deployment; izinkan port 3000 di firewall profil Private; coba `ping <IP-server>`. |
| Dashboard menampilkan banyak alamat IP | Adapter virtual (VPN/WSL/Hyper-V/Docker) | Pilih IP yang satu subnet dengan perangkat klien, biasanya 192.168.x.x. |
| Display tidak bersuara | Belum klik "Aktifkan Suara", suara OFF, volume, atau autoplay diblokir | Klik tombol/overlay aktivasi sekali setiap halaman dimuat; cek tombol `Suara: ON`, volume sistem, dan voice id-ID. |
| Suara display ganda | Toggle suara di teller juga aktif di perangkat yang sama/speaker sama | Matikan salah satu (checkbox suara teller atau tombol suara display). |
| Pengucapan aneh / aksen asing | Voice `id-ID` tidak tersedia di OS | Tambahkan language pack Indonesia di Windows atau ganti peta kata/voice di kode. |
| Karcis tidak tercetak | Dialog print ke printer lain, header/footer ikut tercetak, atau belum pilih printer | Pilih printer thermal; matikan headers & footers; margin None; coba cetak manual lewat tombol **Cetak Karcis**. |
| Cetak otomatis tidak jalan | Popup/dialog print diblokir atau butuh flag kiosk-printing | Test manual tombol cetak; untuk silent print tambahkan `--kiosk-printing`. |
| Kiosk menampilkan "Gagal mengambil nomor antrian" | Koneksi ke server putus | Cek indikator online di dashboard/teller; pastikan server hidup dan jaringan stabil; muat ulang halaman. |
| Teller "Tidak ada antrian yang menunggu" padahal ada | Filter layanan aktif dan layanan itu kosong | Ubah filter ke "Semua layanan" atau layanan yang punya antrian. |
| Nomor kembali ke A-001 padahal hari sama | Server restart dengan `data/state.json` terhapus/rusak, atau tombol reset diklik | Jangan hapus `data/` saat berjalan; reset manual memang menghapus seluruh antrian hari itu. |
| Nomor tiba-tiba reset sendiri | Ganti tanggal pada jam server melewati tengah malam | Memang by design: reset otomatis harian. |
| Semua halaman tidak update | Server mati atau perangkat beda jaringan | Cek pill Online; pastikan semua membuka origin server yang sama. |
| Tick `skipped` hilang dan tidak dipanggil lagi | Behavior saat ini: lewati = buang dari antrian | Lihat bagian Batasan; implementasikan pengembalian ke antrian bila diperlukan. |
| Tampilan display miring/terpotong di TV | Rasio layar dan zoom | Gunakan fullscreen (F11/kiosk), zoom 100%, resolusi disarankan 1920×1080. |

Diagnostik cepat:

```powershell
# cek server hidup
Invoke-WebRequest http://localhost:3000/api/info -UseBasicParsing

# cek port
Get-NetTCPConnection -LocalPort 3000 -State Listen

# tes socket & alur lengkap via Node (butuh socket.io-client)
node -e "console.log('node ok')"
```

---

## Keamanan

Sistem ini dirancang untuk **jaringan lokal tepercaya** dan tidak memiliki autentikasi/otorisasi.

- **Tidak ada login**: siapa pun yang dapat mengakses halaman utama bisa menekan reset antrian. Batasi akses jaringan atau tambahkan proteksi sebelum dipakai di jaringan publik.
- **Tidak ada enkripsi (HTTP biasa)**: jangan ekspos port server ke internet tanpa reverse proxy TLS dan mekanisme autentikasi.
- **Validasi input terbatas**: server memvalidasi kode layanan dan nomor counter, serta membatasi jumlah data yang disiarkan; tetapi tidak ada rate limiting terhadap spam ambil nomor/panggil.
- **Escape HTML**: frontend melakukan escaping (`esc()`) untuk nilai yang berasal dari server sebelum dimasukkan ke `innerHTML`. Teks statis seperti nama bank dan deskripsi layanan berasal dari konstanta server.
- **Token/rahasia**: tidak ada rahasia di dalam repo. `.env` dan `data/` diabaikan git.
- **Penyimpanan kredensial GitHub**: hanya relevan saat push; jangan pernah menaruh token di dalam kode atau file repo.

Bila sistem akan dipakai produksi, minimal tambahkan: halaman login petugas/admin, HTTPS, dan pembatasan akses kiosk (misal jaringan VLAN terpisah atau token perangkat).

---

## Batasan dan Rencana Pengembangan

Batasan saat ini:

- Konfigurasi layanan dan counter berupa konstanta di kode; belum ada panel admin untuk mengubahnya.
- Satu counter hanya menangani satu tiket aktif; belum ada antrian per counter.
- Tiket `skipped` tidak bisa dipanggil kembali atau dikembalikan ke antrian (status final).
- Tidak ada prioritas layanan, estimasi waktu tunggu, atau panggilan berdasarkan layanan khusus per teller.
- Tidak ada statistik/rekap harian, ekspor CSV/Excel, atau halaman laporan.
- Riwayat yang dikirim ke klien dibatasi 12 panggilan terakhir; riwayat lengkap hanya tersimpan di `data/state.json`.
- Suara membutuhkan interaksi pengguna di browser (kebijakan autoplay) dan voice `id-ID` di OS.
- Identitas petugas teller tidak disimpan; counter dipegang oleh tab/perangkat, bukan akun.
- Print thermal bergantung pada dialog print browser atau flag `--kiosk-printing`; belum ada integrasi ESC/POS langsung.
- Tanpa autentikasi, tanpa HTTPS, tanpa rate limiting.
- Penyimpanan file JSON sinkron di folder lokal; tidak cocok untuk multi-server/cluster.
- Belum ada dukungan tema terang/gelap otomatis atau multi-bahasa.
- Halaman utama mengambil daftar IP hanya sekali saat load.

Ide pengembangan lanjutan:

- Panel pengaturan layanan, counter, dan nama bank dari UI admin.
- Autentikasi teller/admin sederhana (PIN atau akun) dan audit log panggilan.
- Rekap harian (jumlah tiket per layanan, rata-rata waktu tunggu) dan ekspor CSV.
- Mengembalikan tiket `skipped` ke antrian atau daftar panggil ulang.
- Estimasi waktu tunggu di kiosk.
- Cetak langsung via WebUSB/Web Serial/ESC-POS atau bridge lokal (misal QZ Tray).
- PWA/service worker untuk kiosk yang lebih tahan gangguan jaringan.
- Antrean panggilan bersuara via WebSocket audio terpusat (satu speaker server) sebagai alternatif speech per perangkat.
- Dukungan database SQLite untuk volume besar dan multi-user.

---

## Checklist Pengujian Manual

Gunakan checklist ini setelah instalasi atau perubahan kode:

**Dasar**

- [ ] `npm install` dan `npm start` berhasil tanpa error.
- [ ] `http://localhost:3000` menampilkan dashboard, online, dan alamat LAN.
- [ ] `/kiosk.html`, `/display.html`, `/teller.html` terbuka tanpa error di console browser.

**Kiosk**

- [ ] Kartu layanan tampil sesuai konfigurasi (A, B, C) dengan jumlah menunggu live.
- [ ] Ambil nomor layanan A → tiket `A-001`, posisi di depan 0.
- [ ] Ambil lagi layanan A → `A-002`, posisi di depan 1.
- [ ] Ambil layanan B → `B-001`, posisi 0.
- [ ] Klik ganda cepat tidak menghasilkan dua tiket.
- [ ] Modal hitung mundur berjalan dan menutup otomatis di 0.
- [ ] Tombol Cetak Karcis menampilkan hanya karcis di print preview.
- [ ] Centang cetak otomatis tersimpan setelah reload.

**Teller**

- [ ] Ganti counter tersimpan setelah reload.
- [ ] Panggil Berikutnya tanpa antrian → toast error.
- [ ] Panggil Berikutnya dengan antrian → nomor tertua dipanggil, nomor lama (jika ada) menjadi selesai.
- [ ] Filter layanan B lalu panggil → hanya mengambil tiket B.
- [ ] Panggil Ulang → muncul toast dan display ber-flash + bersuara (jika audio aktif).
- [ ] Selesai → nomor aktif bersih, tombol nonaktif.
- [ ] Lewati → tiket masuk status skipped dan hilang dari daftar menunggu.
- [ ] Daftar antrian per layanan menampilkan chip pertama disorot dan `+N lagi` bila lebih dari 10.
- [ ] Toggle suara teller berfungsi dan tersimpan.

**Display**

- [ ] Nomor besar menampilkan panggilan terakhir beserta Teller tujuan.
- [ ] Riwayat panggilan sebelumnya maksimal 6 item.
- [ ] Overlay aktivasi suara muncul saat pertama load; setelah diklik, panggilan berikutnya bersuara.
- [ ] Chime terdengar sebelum pengumuman.
- [ ] Panggilan ulang mengucapkan "Panggilan ulang."
- [ ] Tombol Suara ON/OFF berfungsi; pilihan OFF dipertahankan setelah reload (tanpa overlay).
- [ ] Footer menampilkan jumlah menunggu per layanan dan nomor aktif tiap Teller.

**Dashboard & Reset**

- [ ] Statistik live sama dengan kondisi di kiosk/teller/display.
- [ ] Reset meminta konfirmasi; setelah ya, semua antrian kosong dan nomor kembali ke `001`.
- [ ] Setelah reset, `data/state.json` berisi state kosong bertanggal hari ini.

**Ketahanan**

- [ ] Restart server di hari yang sama mempertahankan antrian dan nomor terakhir.
- [ ] Restart server dengan `data/state.json` bertanggal kemarin memulai state baru.
- [ ] Mematikan lalu menyalakan server: halaman klien kembali Online otomatis (Socket.IO reconnect) dan state tersinkron.

**Multi-perangkat**

- [ ] HP/tablet di jaringan yang sama membuka `http://<IP-LAN>:3000/kiosk.html`.
- [ ] Aksi dari satu perangkat langsung terlihat di perangkat lain dalam hitungan detik.
- [ ] Firewall tidak memblokir koneksi saat perangkat lain mengakses.

**Cetak**

- [ ] Print preview hanya memuat karcis (tanpa UI kiosk).
- [ ] Hasil cetak thermal terbaca, tidak terpotong, lebar sesuai kertas.
- [ ] Flag `--kiosk-printing` mencetak langsung ke printer default (bila diuji).

---

## Riwayat Pengujian Otomatis

Pengujian yang pernah dijalankan pada versi ini (Node.js v22.13.1):

1. **HTTP smoke test** — status `200` untuk `/`, `/kiosk.html`, `/display.html`, `/teller.html`, `/api/info`.
2. **Socket.IO flow test** — skenario:
   - Ambil `A-001` (posisi 0), `A-002` (posisi 1), `B-001` (posisi 0).
   - Panggil counter 1 tanpa filter → `A-001`; panggil lagi → `A-002` (dan `A-001` menjadi `done`).
   - Panggil counter 2 dengan filter B → `B-001`.
   - Event `announce` yang diterima: `A-001 -> Teller 1 (call)`, `A-002 -> Teller 1 (call)`, `B-001 -> Teller 2 (call)`.
   - Panggil ulang counter 1 → sukses untuk `A-002`; selesai → sukses.
   - Lewati tanpa tiket aktif → gagal dengan pesan yang benar.
   - Panggil layanan C yang kosong → gagal dengan pesan yang benar.
   - Lewati counter 2 → sukses untuk `B-001`.
   - Counter tidak valid (9) → gagal; layanan tidak valid (`Z`) → gagal.
   - Reset admin → sukses; panggilan kosong dan antrian A kosong.
3. **Syntax check** — `node --check` untuk `server.js` dan seluruh script inline di keempat file HTML: semua lolos.

Catatan: pengujian di atas tidak mencakup pemutaran audio nyata, dialog print, atau tampilan visual di browser; bagian tersebut perlu verifikasi manual dengan checklist di atas.

---

## Kontribusi

1. Fork / clone repository.
2. Buat branch fitur: `git checkout -b fitur/nama-fitur`.
3. Lakukan perubahan dan uji memakai checklist manual.
4. Commit dengan pesan jelas, lalu buka pull request.

Tidak ada proses build/lint/formatter khusus; jaga gaya kode agar konsisten dengan file yang ada (JavaScript tanpa framework, HTML/CSS statis).

---

## Lisensi

Belum ada lisensi yang ditetapkan. Hubungi pemilik repository bila ingin menggunakan kode ini di luar keperluan pribadi/organisasi Anda.
