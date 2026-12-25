# Kilo Laundry

Landing page 3D untuk **Kilo Laundry**, usaha laundry UMKM di Denpasar, Bali, dengan dua cabang.
Dibuat untuk lomba **VibeIT 2026: Vibe Coding Landing Page UMKM**, Informatics Expo UII 2026.

![Bagian pertama halaman: logo Kilo Laundry, mesin cuci, baju, dan keranjang yang mengapung di laut](docs/gambar/beranda.webp)

**Situs:** menyusul setelah dipublikasikan. Sementara itu halamannya bisa [dijalankan di komputer sendiri](#menjalankan-di-komputer-sendiri).

## Tentang karya

Seluruh halaman adalah satu perjalanan laut. Mesin cuci, baju, dan keranjang mengapung di atas ombak. Saat halaman digulir, kamera menyelam lewat pintu mesin cuci, berputar bersama cucian di dalam tabung, turun ke bawah laut, lalu muncul lagi saat matahari terbenam di depan dua cabang.

Tujuannya sederhana: calon pelanggan cepat paham layanannya, tahu cabang mana yang buka, lalu memesan lewat WhatsApp.

![Di layar lebar: penghitung kilo, cara pesan, dua cabang, dan penutup](docs/gambar/adegan.webp)

![Di ponsel: beranda, penghitung kilo, cara pesan, cabang pertama, dan penutup](docs/gambar/ponsel.webp)

## Fitur

- **Antarmuka kaca cair.** Menu, tombol, dan kartu membelokkan gambar 3D di belakangnya seperti tetes air, dengan tepi yang terang. Pil gelap di menu meluncur ke bagian yang sedang dibuka. Tulisan diam di tempat, muncul pelan saat adegannya tiba, dan pergi sebelum adegan berikutnya.
- **Gulir yang meluncur.** Satu klik roda tetikus menjadi satu luncuran halus, jadi tulisan dan dunia 3D selalu bergerak bersama.
- **Penghitung kilo di mesin cuci.** Putar kenop 3D, geser, tekan tombol, atau ketik beratnya. Pesan WhatsApp langsung tertulis.
- **Daftar harga lengkap.** Tujuh layanan kiloan dan sebelas harga satuan. Tekan satu layanan, penghitung dan layar mesin 3D langsung memakai harganya.
- **Dua cabang.** Status buka atau tutup selalu dihitung dengan waktu Bali (WITA), lengkap dengan alamat, WhatsApp, dan tautan Google Maps.
- **Cari cabang terdekat.** Jarak dihitung di perangkat pengunjung. Lokasi tidak dikirim ke mana pun. Di ponsel, halaman lalu berlayar ke kartu cabang itu.
- **Pemilih cabang.** Halaman menyarankan cabang yang buka atau yang terdekat. Nama cabang selalu terlihat sebelum WhatsApp dibuka, dan pesan baru terkirim kalau pengunjung menekan kirim. Berat dan harga hanya ikut tertulis kalau pengunjung memang sudah memilihnya.
- **Selalu 3D.** Setiap pengunjung melihat dunia 3D yang sama. Ponsel mendapat bentuk yang lebih sederhana. Perangkat lambat mendapat gambar yang lebih lembut, bukan gambar diam. Kalau 3D berhenti di tengah jalan, dunianya dibuat ulang di tempat yang sama, dan lebih ringan kalau berhenti lagi. Browser yang sedang tidak bisa menampilkan 3D dicoba lagi sendiri, dan sementara itu tetap mendapat alamat, jam buka, dan tombol WhatsApp kedua cabang.
- **Tombol Kembali yang ikut bercerita.** Memilih menu membuat air naik menutup adegan lama. Tombol Kembali di browser membuat air turun lagi, dan pengunjung kembali ke titik yang sama persis dengan kilo yang sama.
- **Judul dari air.** Nama dan judul besar bisa diaduk dengan mouse atau jari. Hurufnya membengkok dan bening sebentar, lalu pulih. Untuk pembaca layar judulnya tetap teks biasa.
- **Kartu cabang di tali jemuran.** Kartunya dijepit di tali antara dua pelampung dan berayun pelan. Tombolnya terisi air saat disentuh.
- **Gelembung yang bisa dipecahkan.** Di akhir halaman, cap "BERSIH" jatuh di kaus yang melayang di dalam gelembung sabun. Selaput gelembungnya melekuk di bawah mouse atau jari, dan kausnya menoleh. Klik untuk memecahkannya: selaputnya robek dari titik yang diklik, kaus berputar sambil berganti warna, gelembung baru menutup dari bawah, lalu cap berikutnya turun: bersih, wangi, rapi.
- **Suara laut.** Ombak di permukaan, putaran air di dalam tabung, gelembung di bawah laut. Ikut posisi halaman dan dibuat langsung di browser. Tombol berbunyi seperti tetes air. Suara menyala sejak kunjungan pertama; kebanyakan browser baru mengizinkannya setelah sentuhan, klik, atau tombol keyboard pertama. Tombol Suara mematikannya, juga untuk kunjungan berikutnya.
- **Layar muat yang jujur.** Jendela ponsel menjadi pintu mesin cuci yang terisi air sesuai berkas yang sudah datang, lalu pengunjung menyelam lewat pintu itu.
- **Bisa dipakai dengan keyboard** dan pembaca layar. Semua teks adalah HTML biasa, bukan gambar. Tanpa JavaScript, harga, jam buka, dan nomor WhatsApp tetap terbaca.

Harga berasal dari daftar harga di aplikasi pesanan toko, dibaca 24 Desember 2026. Semuanya ada di `src/data/services.ts`. Kalau berubah, cukup ganti di sana: penghitung, daftar harga, layar mesin, pesan WhatsApp, dan versi tanpa JavaScript ikut menyesuaikan.

## Menjalankan di komputer sendiri

Perlu [Node.js](https://nodejs.org) 24 atau lebih baru.

```bash
npm install
npm run dev
```

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | menjalankan situs untuk pengembangan |
| `npm run build` | membuat versi jadi di folder `dist` |
| `npm run preview` | melihat hasil build |
| `npm run one-file -- [alamat]` | membuat seluruh situs menjadi satu file HTML yang bisa dikirim dan dibuka tanpa server dan tanpa internet. Dengan `--ukur` di belakangnya, file itu mengukur kelancarannya sendiri di ponsel |
| `npm test` | menjalankan tes otomatis |
| `npm run lint` | memeriksa gaya kode |
| `npm run bake` | membuat ulang bentuk 3D (`public/models.kl`, dan `public/models-hp.kl` yang lebih ringan untuk ponsel) |
| `npm run signs` | memotret tanda cara pesan dan cucian di layar muat dari model 3D halaman ini (perlu `npm run dev` dan Microsoft Edge atau Chrome) |
| `npm run door` | menggambar ulang layar muat (perlu Microsoft Edge atau Chrome) |

## Susunan kode

```
src/data       fakta cabang, layanan, dan harga: satu-satunya tempat untuk mengubahnya
src/lib        logika murni: kilo, harga, jam buka, jarak, pesan WhatsApp
src/state      pesanan, dan tempat terakhir pengunjung
src/trip       gulir yang meluncur, posisi perjalanan, kapan tulisan muncul
src/sections   isi halaman
src/ui         tombol, menu, dan komponen kecil
src/loader     layar muat, tampil sebelum berkas lain datang
src/sound      suara laut yang dibuat di browser dan bunyi tombol
src/world      dunia 3D: laut, mesin, kain, kamera
scripts        pembuat bentuk 3D, gambar tanda, dan gambar layar muat
tests          tes otomatis
```

## Teknologi

React, TypeScript, Vite, Tailwind CSS, Three.js, GSAP, dan Motion. Tidak ada server dan tidak ada pelacak. Semua model 3D dibuat sendiri dengan kode, tanpa model atau gambar unduhan.

## Penggunaan AI

Karya ini dibuat dengan pendekatan *vibe coding* memakai Claude Code. Tim memberi arahan, memilih desain, dan menilai hasil. AI membantu riset, membuat contoh tampilan, menulis kode, dan menguji. Catatan lengkapnya, termasuk yang gagal, ada di [docs/proses-ai.md](docs/proses-ai.md).

## Tim

Nama tim, sekolah, dan anggota akan ditambahkan.

## Sumber dan kredit

- Alamat, jam buka, nomor WhatsApp, dan rating: halaman Google Maps kedua cabang, dibaca 24 Desember 2026.
- Nama dan logo Kilo Laundry adalah milik pemilik usahanya. Logo di halaman ([public/logo.svg](public/logo.svg)) digambar ulang sebagai vektor dari gambar logo toko, tanpa mengubah bentuk dan warnanya. Di halaman hanya gambarnya yang dipakai; versi dengan tulisannya ada di [docs/logo-lengkap.svg](docs/logo-lengkap.svg).
- Huruf judul: DT Getai Grotesk Display oleh Sylvester Tan, [Death of Typography](https://deathoftypography.com/getai-grotesk-display/), [SIL Open Font License](public/fonts/OFL.txt).
- Bunyi tombol di `public/bunyi` dibuat dengan [ElevenLabs](https://elevenlabs.io) memakai paket gratis: hanya untuk pemakaian nonkomersial dan dengan menyebut sumbernya. Sebelum halaman ini dipakai toko untuk usaha, bunyinya perlu dibuat ulang dengan paket berbayar atau diganti.
- Pustaka: React, Three.js, Motion, Tailwind CSS, dan Vite (lisensi MIT), GSAP ([lisensi standar tanpa biaya](https://gsap.com/standard-license)).
