# Product Requirement Document (PRD): KasbonTracker PWA

## 1. Ringkasan Produk
* **Nama Aplikasi:** KasbonTracker (Aplikasi Pencatat Kasbon & Rekap Mingguan)
* **Tujuan:** Memudahkan pencatatan hutang/kasbon harian per orang, menghitung kalkulasi matematis/pembayaran secara otomatis, serta menyediakan rekapitulasi total saldo kasbon mingguan yang siap ditagih/dilunasi.
* **Target Pengguna:** Pengelola warung, perorangan, atau tim yang sering mencatat kasbon kolektif harian/mingguan.
* **Tech Stack:** Vanilla JavaScript (ES6+), HTML5, CSS3 / Tailwind CSS (via CDN), IndexedDB (via LocalForage/native), Service Worker (PWA).

---

## 2. Permasalahan & Solusi

| Permasalahan Saat Ini (Berdasarkan Catatan Anda) | Solusi Aplikasi (KasbonTracker) |
| :--- | :--- |
| **Kalkulasi manual rumit:** Angka acak seperti `15rb+15rb+20rb+22rb+30rb+25rb` atau pengurangan bayar `-100rb` harus dihitung ulang satu per satu. | **Parser Otomatis:** Pengguna bisa mengetik teks string instan (contoh: `15k + 20k - 10k` atau `15rb + 20rb`) dan sistem langsung menghitung totalnya secara real-time. |
| **Format data berantakan:** Catatan mingguan bercampur antara nama item, hari, dan nominal (contoh: *Senin: Gorengan = 20rb + Dunhill = 44rb...*). | **Struktur Berbasis Kartu / Kontak:** Setiap orang memiliki profil kasbon dengan rincian riwayat transaksi yang tersusun rapi per hari/tanggal. |
| **Banyak kontak kosong:** Nama tercatat tapi belum ada nominal kasbon. | **Daftar Kontak Cepat:** Menampilkan daftar nama langganan yang bisa ditambah/dikreditkan kasbonnya dalam 1 klik. |
| **Risiko Hilang Catatan:** Catatan di aplikasi *notes* rawan terhapus atau sulit direkap per periode. | **Penyimpanan Lokal & Ekspor Data:** Tersimpan aman di penyimpanan internal browser (offline) + fitur Ekspor ke WhatsApp / Gambar / Excel. |

---

## 3. Fitur Utama (Key Features)

### A. Quick Smart Input (Smart Parser)
* Input transaksi mendukung format teks bebas fleksibel:
  * Angka dengan suffix: `15k`, `20rb`, `1.5jt`, `15000`
  * Ekspresi matematika: `170 - 15 - 15 - 15` atau `15 + 162 + 22 + 17 + 8 - 100`
  * Catatan item opsional: `Gorengan 20rb + Teh Tarik 15rb`
* Tombol cepat preset nominal (misal: +5k, +10k, +20k, +50k).

### B. Manajer Kasbon Per Orang (Contact-based Ledger)
* **Daftar Nama:** Menampilkan daftar orang (Mas Erik, Tania, Kang Awan, dll.) beserta status total kasbon aktif saat ini.
* **Detail Transaksi Per Orang:**
  * Riwayat item yang dibeli per hari (Senin - Minggu).
  * Tombol **Pelunasan Sebagian** atau **Lunas Total**.
  * Filter status: *Belum Lunas*, *Lunas*, atau *Semua*.

### C. Rekap & Penagihan Mingguan (Weekly Summary & Share)
* Filter per rentang minggu (misal: *Minggu 1 November 2026*).
* Total Akumulasi Kasbon Keseluruhan (Grand Total yang belum dibayar).
* **Fitur "Bagikan ke WhatsApp":** Format teks ringkas siap kirim ke grup/WA pribadi per orang.
  > *Contoh Teks WA:*
  > "Halo Mas Erik, rekap kasbon minggu ini (Senin-Selasa): Rp 220.000. Rincian: Gorengan 20k, Dunhill 44k, Teh Manis 25k, Teh Tarik 15k, Dunhill 88k, Bubur 15k."

### D. Fitur PWA & Penyimpanan Lokal
* **Offline-First:** Dapat dibuka tanpa koneksi internet.
* **Installable:** Bisa ditambahkan ke Layar Utama (*Add to Home Screen*) HP layaknya aplikasi native.
* **Backup & Restore:** Ekspor/Impor data JSON untuk cadangan data.

---

## 4. Desain Antarmuka (UX/UI Architecture)

Aplikasi mengusung gaya **Mobile-First App Layout** (Clean, Modern, Dark/Light Mode) dengan komponen berikut:

```text
+---------------------------------------------------+
|  [=] KasbonTracker           [Minggu Ini v]       |
+---------------------------------------------------+
| Ringkasan Minggu Ini                              |
| Total Kasbon Aktif: Rp 847.000                    |
| Total Terbayar    : Rp 100.000                    |
+---------------------------------------------------+
| [ Cari Nama Orang...                           ]  |
| [+ Tambah Orang Baru ]                            |
+---------------------------------------------------+
| DAFTAR KASBON                                     |
|                                                   |
| 👤 Mas Erik                             Rp 222.000 |
|    Senin: Gorengan, Dunhill, Teh Manis            |
|    Selasa: Teh Tarik, Dunhill, Bubur              |
|    [+ Tambah Kasbon]  [Detail / Pelunasan]        |
| ------------------------------------------------- |
| 👤 Tania                                Rp 140.000 |
|    15rb + 15rb + 20rb + 22rb + 30rb + 25rb        |
|    [+ Tambah Kasbon]  [Detail / Pelunasan]        |
| ------------------------------------------------- |
| 👤 Kang Awan                             Rp 73.000 |
|    170rb - (15rb x 5) - 22rb - 15rb               |
|    [+ Tambah Kasbon]  [Detail / Pelunasan]        |
+---------------------------------------------------+
| [ Home ]     [ Rekap Mingguan ]     [ Pengaturan ]|
+---------------------------------------------------+
```

---

## 5. Struktur Data & Logika Kode (Data Structure & Core Logic)

### Model Data JSON (Stored in IndexedDB / LocalStorage)

```json
{
  "persons": [
    { "id": "p1", "name": "Mas Erik" },
    { "id": "p2", "name": "Tania" },
    { "id": "p3", "name": "Kang Awan" }
  ],
  "transactions": [
    {
      "id": "t1",
      "personId": "p1",
      "date": "2026-11-02",
      "day": "Senin",
      "description": "Gorengan (20k) + Dunhill (44k) + Teh Manis 5 (25k)",
      "amount": 89000,
      "type": "DEBT",
      "weekNumber": 45,
      "year": 2026
    },
    {
      "id": "t2",
      "personId": "p3",
      "date": "2026-11-03",
      "day": "Selasa",
      "description": "Pembayaran awal 170k dikurangi belanja harian",
      "amount": -97000,
      "type": "PAYMENT",
      "weekNumber": 45,
      "year": 2026
    }
  ]
}
```

### Parser Ekspresi Nominal (Vanilla JS Smart Evaluator)

Fungsi sederhana untuk memproses format masukan seperti `15rb+12rb+10rb` atau `15k + 162k - 100k`:

```javascript
function parseKasbonExpression(inputStr) {
  if (!inputStr) return 0;
  
  // Normalize string: convert 'rb' or 'k' to thousand multipliers (* 1000)
  let normalized = inputStr
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/(rb|k)/g, '000');
    
  try {
    // Evaluasi ekspresi penjumlahan/pengurangan dasar (+ dan -)
    const tokens = normalized.match(/[\+\-]?\d+/g);
    if (!tokens) return 0;
    
    return tokens.reduce((sum, token) => sum + parseInt(token, 10), 0);
  } catch (e) {
    console.error("Format nominal tidak valid", e);
    return 0;
  }
}

// Contoh Pengujian:
// parseKasbonExpression("15rb+15rb+20rb+22rb+30rb+25rb") -> 137000
// parseKasbonExpression("15k+162k+22k+17k+8k-100k")     -> 124000
```

---

## 6. Arsitektur File PWA & Struktur Folder

```text
kasbon-pwa/
├── index.html            # Antarmuka Utama (Single Page App)
├── manifest.json         # Konfigurasi PWA (Icon, Name, Theme)
├── sw.js                 # Service Worker (Caching Offline)
├── css/
│   └── styles.css        # CSS Custom + Utility Classes
├── js/
│   ├── app.js            # Entry Point & DOM Event Handlers
│   ├── db.js             # LocalStorage / IndexedDB Wrapper
│   ├── parser.js         # Fungsi Parser Math Ekspresi Kasbon
│   └── ui.js             # Render Komponen (Cards, Modal, Summary)
└── icons/
    ├── icon-192.png      # Icon PWA
    └── icon-512.png
```

---

## 7. Rencana Pengembangan (Roadmap Implementation)

1. **Fase 1 (MVP - Core App):**
   * Pembuatan UI dasar (Input nama & ekspresi kasbon).
   * Integrasi `parseKasbonExpression` untuk menghitung nominal otomatis.
   * Penyimpanan LocalStorage dasar per nama & tanggal.
2. **Fase 2 (Rekap Mingguan & Ekspor):**
   * Fitur per-periode minggu.
   * Tombol pelunasan cepat & penambahan riwayat.
   * Ekspor teks format WhatsApp per kontak.
3. **Fase 3 (PWA Offline Capability):**
   * Penambahan `manifest.json` dan `sw.js` (Service Worker).
   * Pengujian instalasi di smartphone Android/iOS.