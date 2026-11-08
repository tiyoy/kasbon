# KasbonTracker PWA

Aplikasi Pencatat Hutang/Kasbon Harian & Rekap Mingguan Siap Tagih via WhatsApp, dibangun dengan filosofi **Offline-First**, **Mobile-First**, dan **Smart Expression Parser**.

---

## 🌟 Fitur Utama

### 1. Smart Nominal & Expression Parser
Mendukung input teks bebas dan formula matematika informal khas Indonesia:
- **Satuan Informal**: `15k`, `20rb`, `1.5jt`, `15000`
- **Ekspresi Matematika**: `15rb + 15rb + 20rb + 22rb`, `15k + 162k - 100k`
- **Perkalian & Kurung**: `170rb - (15rb x 5) - 22rb`
- **Itemized Text**: `Gorengan 20rb + Dunhill 44rb + Teh Manis 5 (25k)`
- **Preset Cepat**: Tombol `+5k`, `+10k`, `+20k`, `+50k`, `+100k` dan tombol multiplier `x1.000`
- **Preview Real-Time**: Hasil perhitungan total langsung muncul seketika saat Anda mengetik

### 2. Manajer Kasbon & Deposito Berbasis Kontak (Contact Ledger & Deposit)
- Daftar kontak lengkap dengan saldo kasbon aktif (`Rp 222.000`, `Rp 140.000`, `Rp 73.000`, dst.) atau status **Saldo Deposito** (`Rp 78.000 Deposito`, dsb.)
- **Fitur Deposito Perorangan**: Pelanggan dapat menaruh uang muka / saldo simpanan terlebih dahulu yang otomatis memotong tagihan kasbon berikutnya.
- Modal **Top-Up Deposito Cepat** dengan preset chip nominal (`50k`, `100k`, `200k`, `500k`).
- Riwayat transaksi belanja, pembayaran, dan deposit harian (Senin - Minggu).
- Filter status kontak & transaksi: **Semua**, **Belum Lunas**, **Ada Deposito**, dan **Lunas**.
- Fitur **Pelunasan Sebagian** dan **Lunas Total (100%)** atau **Bayar 50% (Setengah)**.
- Efek selebrasi konfeti saat kasbon berhasil dilunasi penuh!
- Filter riwayat di detail kontak: Kasbon (+) vs Pembayaran (-) vs Deposito (★).
- Fitur Hapus Kontak dengan dialog konfirmasi aman.

### 3. Rekap & Penagihan Fleksibel (Mingguan & Bulanan)
- **Toggle Periode Rekap**: Beralih instan antara mode **Rekap Mingguan** (ISO Week) dan **Rekap Bulanan** (Januari - Desember).
- Statistik periode: Total Kasbon Baru, Total Pembayaran, Total Deposito Masuk, dan Selisih Bersih (Net).
- Visualisasi Grafik Batang Interaktif (Aktivitas 7 Hari Terakhir & Distribusi Mingguan).
- **Bagikan ke WhatsApp (1-Klik)**: Draf pesan siap kirim via tautan `wa.me` langsung ke nomor WhatsApp kontak, mendukung format mingguan maupun bulanan.
- **Nota / Struk Kasir Digital**: Format struk kasir termal yang rapi, dapat disalin teksnya, dicetak via printer kasir, atau **diunduh sebagai Gambar PNG** via HTML5 Canvas.
- **Ekspor Excel / CSV**: Unduh rekap bulanan, mingguan, atau seluruh riwayat transaksi ke format `.csv` dengan UTF-8 BOM (kompatibel Excel & Google Sheets).
- **Cetak / PDF**: Tampilan khusus print yang rapi.

### 4. Leaderboard & Peringkat Kasbon (Ranking)
- **Visual Podium Top 3**: Tampilan podium ala olimpiade (Juara 1 Emas 👑🥇, Juara 2 Perak 🥈, Juara 3 Perunggu 🥉) dengan avatar dan nominal kasbon.
- **4 Kategori Peringkat**:
  - 🔴 **Kasbon Terbesar**: Pantau debitur utama yang memiliki hutang aktif paling banyak.
  - 🟢 **Top Pembayar**: Peringkat pelanggan paling tertib yang akumulasi pelunasannya paling tinggi.
  - 🌟 **Sultan Deposito**: Peringkat pelanggan dengan saldo uang muka / simpanan titipan terbanyak.
  - ⚡ **Paling Sering**: Peringkat pelanggan dengan frekuensi belanja / transaksi tertinggi.
- **Progress Bar Kelancaran Bayar**: Visualisasi tingkat persentase pembayaran per orang.
- **Aksi Cepat Langsung**: Tombol 1-klik tagih WhatsApp atau buka detail transaksi langsung dari daftar peringkat.
- **Statistik Eksekutif**: Debitur utama toko, pembayar terbaik, dan rasio pemulihan kasbon toko (% recovery rate).

### 5. Navbar Bawah Modern dengan Tombol Aksi Pusat (+)
- **5 Navigasi Sejajar**: `[Kasbon]` - `[Rekap]` - `[(+) Aksi Cepat]` - `[Ranking]` - `[Pengaturan]`.
- **Tombol Pusat (+) Floating**: Membuka lembar aksi cepat (*bottom sheet*) untuk:
  - 📝 Catat Kasbon Baru
  - 💸 Catat Pembayaran / Pelunasan
  - 🌟 Top Up Saldo Deposito
  - 👤 Tambah Kontak Baru

### 6. PWA (Progressive Web App) & Offline-First
- Berjalan 100% tanpa koneksi internet (*Offline-First*) berkat Service Worker
- Dilengkapi indikator status jaringan (*Online / Offline*)
- Dapat diinstal ke *Layar Utama* smartphone (Android/iOS) atau Desktop layaknya aplikasi native
- **Cadangan Data (Backup & Restore)**: Ekspor dan Impor data dalam format JSON
- Fitur **Profil Usaha**: Nama warung / toko dapat disesuaikan dan akan otomatis tercetak di kop struk serta pesan WhatsApp

---

## ⌨️ Shortcut Keyboard

| Shortcut | Aksi |
|---|---|
| `Ctrl + N` atau `Cmd + N` | Buka modal Catat Kasbon Baru |
| `Ctrl + K` atau `Cmd + K` atau `/` | Fokus ke kolom pencarian kontak |
| `Esc` | Tutup semua modal yang sedang terbuka |

---

## 🚀 Cara Menjalankan

1. **Buka Langsung**:
   Klik dua kali file `index.html` pada browser Anda (Chrome, Edge, Firefox, Safari).

2. **Jalankan via Local Web Server (Direkomendasikan untuk uji PWA & Service Worker)**:
   ```bash
   # Menggunakan Python
   python -m http.server 3000

   # Atau menggunakan Node.js (npx serve)
   npx serve .
   ```
   Buka `http://localhost:3000` pada browser.

