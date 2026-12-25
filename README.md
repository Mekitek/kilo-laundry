# Kilo Laundry

Landing page 3D untuk **Kilo Laundry**, UMKM laundry kiloan di Denpasar, Bali, dengan dua cabang.
Karya untuk **VibeIT 2026: Vibe Coding Landing Page UMKM**, Informatics Expo UII 2026.

![Bagian pertama halaman: logo Kilo Laundry, mesin cuci, baju, dan keranjang yang mengapung di laut](docs/gambar/beranda.webp)

| | |
|---|---|
| **Situs** | https://mekitek.github.io/kilo-laundry/ |
| **Video demo** | *menyusul* |
| **Kode sumber** | https://github.com/Mekitek/kilo-laundry |
| **Tim** | nanobananatiga, SMA Negeri 2 Denpasar |

**Isi:** [Tentang karya](#tentang-karya) · [Tampilan](#tampilan) · [Fitur](#fitur) · [Penggunaan AI](#penggunaan-ai) · [Teknologi](#teknologi) · [Menjalankan](#menjalankan-di-komputer-sendiri) · [Tim](#tim) · [Sumber dan kredit](#sumber-dan-kredit)

## Tentang karya

**Tujuan.** Calon pelanggan cepat paham layanannya, tahu cabang mana yang buka, lalu memesan lewat WhatsApp.

**Ide.** Seluruh halaman adalah satu perjalanan laut. Mesin cuci, baju, dan keranjang mengapung di atas ombak. Saat halaman digulir, kamera menyelam lewat pintu mesin cuci, berputar bersama cucian di dalam tabung, turun ke bawah laut, lalu muncul lagi saat matahari terbenam di depan dua cabang.

**Alur pengunjung.** Pilih layanan dan berat, lihat perkiraan harga, pilih cabang, lalu kirim pesan WhatsApp yang sudah tertulis.

## Tampilan

![Di layar lebar: penghitung kilo, cara pesan, dua cabang, dan penutup](docs/gambar/adegan.webp)

![Di ponsel: beranda, penghitung kilo, cara pesan, cabang pertama, dan penutup](docs/gambar/ponsel.webp)

## Fitur

**Untuk memesan**

- **Penghitung kilo di mesin cuci.** Putar kenop 3D, geser, tekan tombol, atau ketik beratnya. Harganya langsung terhitung.
- **Daftar harga lengkap.** Tujuh layanan kiloan dan sebelas harga satuan.
- **Pesan WhatsApp yang sudah tertulis.** Pesan baru terkirim kalau pengunjung menekan kirim.
- **Dua cabang.** Status buka atau tutup menurut waktu Bali (WITA), alamat, WhatsApp, dan Google Maps.
- **Cabang terdekat.** Jaraknya dihitung di perangkat pengunjung. Lokasi tidak dikirim ke mana pun.

**Dunia 3D dan antarmuka**

- **Bisa disentuh.** Judul bisa diaduk seperti air, kartu cabang berayun di tali jemuran, dan gelembung di akhir halaman bisa dipecahkan.
- **Kaca cair.** Menu, tombol, dan kartu membelokkan gambar 3D di belakangnya seperti tetes air.
- **Perpindahan dari air.** Memilih menu membuat air naik menutup adegan lama. Tombol Kembali di browser menurunkannya lagi, ke titik yang sama persis.
- **Suara laut.** Dibuat langsung di browser, dengan tombol untuk mematikannya.

**Untuk semua pengunjung**

- **Ponsel dan perangkat lambat.** Dunia 3D-nya sama, dengan bentuk yang lebih sederhana atau gambar yang lebih lembut.
- **Kalau 3D gagal.** Dunianya dibuat ulang di tempat yang sama. Alamat, jam buka, dan WhatsApp tetap bisa dipakai.
- **Keyboard dan pembaca layar.** Semua teks adalah HTML biasa. Harga, jam buka, dan nomor WhatsApp juga terbaca tanpa JavaScript.

Penjelasan setiap fitur ada di [docs/fitur.md](docs/fitur.md).

## Penggunaan AI

Karya ini dibuat dengan pendekatan *vibe coding* memakai **Claude Code**. Tim memberi arahan, memilih desain, dan menilai hasil. AI membantu riset, membuat contoh tampilan, menulis kode, dan menguji.

Tiga contoh cara masalah diselesaikan:

1. **Gulir tersendat.** Tim merekam layar. AI memotong rekamannya per gambar sampai sebabnya terlihat. Lompatan terbesar halaman turun dari 100 menjadi 6 piksel per gambar.
2. **Antarmuka terasa murah.** Tim menolak kartu yang mirip kupon kertas. AI membuat tiga rancangan baru untuk dicoba, dan arahnya berakhir di kaca cair.
3. **Laut tidak muncul di ponsel sungguhan.** Tim menemukannya di ponsel Android. AI membuktikan empat kesalahan di kode dan memperbaikinya.

Catatan lengkapnya, termasuk yang gagal, ada di [docs/proses-ai.md](docs/proses-ai.md).

## Teknologi

| Bagian | Dipakai |
|---|---|
| Halaman | React, TypeScript, Vite, Tailwind CSS |
| Dunia 3D | Three.js |
| Gerakan | GSAP dan Motion |

Tidak ada server dan tidak ada pelacak. Semua model 3D dibuat sendiri dengan kode, tanpa model atau gambar unduhan.

## Menjalankan di komputer sendiri

Perlu [Node.js](https://nodejs.org) 24 atau lebih baru.

```bash
npm install
npm run dev
```

<details>
<summary>Semua perintah</summary>

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | menjalankan situs untuk pengembangan |
| `npm run build` | membuat versi jadi di folder `dist` |
| `npm run preview` | melihat hasil build |
| `npm run one-file -- [alamat]` | membuat seluruh situs menjadi satu file HTML yang bisa dikirim dan dibuka tanpa server dan tanpa internet. Dengan `--ukur` di belakangnya, file itu mengukur kelancarannya sendiri di ponsel |
| `npm run live` | membangun situs dan menaruhnya di branch `gh-pages`. Setelah `git push origin gh-pages`, situs di GitHub Pages ikut baru |
| `npm test` | menjalankan tes otomatis |
| `npm run lint` | memeriksa gaya kode |
| `npm run bake` | membuat ulang bentuk 3D (`public/models.kl`, dan `public/models-hp.kl` yang lebih ringan untuk ponsel) |
| `npm run signs` | memotret tanda cara pesan dan cucian di layar muat dari model 3D halaman ini (perlu `npm run dev` dan Microsoft Edge atau Chrome) |
| `npm run door` | menggambar ulang layar muat (perlu Microsoft Edge atau Chrome) |

</details>

<details>
<summary>Susunan kode</summary>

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

Harga, jam buka, dan alamat cukup diganti di `src/data`. Seluruh halaman ikut menyesuaikan.

</details>

## Tim

**nanobananatiga**, SMA Negeri 2 Denpasar

- Putu Bagus Kenzie Pradipta Kusuma
- I Made Pandu Widyananda Siwidana

## Sumber dan kredit

- Alamat, jam buka, nomor WhatsApp, dan rating: halaman Google Maps kedua cabang, dibaca 24 Desember 2026.
- Nama dan logo Kilo Laundry adalah milik pemilik usahanya dan dipakai dengan izinnya. Logo di halaman ([public/logo.svg](public/logo.svg)) digambar ulang sebagai vektor dari gambar logo toko, tanpa mengubah bentuk dan warnanya. Di halaman hanya gambarnya yang dipakai; versi dengan tulisannya ada di [docs/logo-lengkap.svg](docs/logo-lengkap.svg).
- Huruf judul: DT Getai Grotesk Display oleh Sylvester Tan, [Death of Typography](https://deathoftypography.com/getai-grotesk-display/), [SIL Open Font License](public/fonts/OFL.txt).
- Bunyi tombol di `public/bunyi` dibuat dengan [ElevenLabs](https://elevenlabs.io) memakai paket gratis: hanya untuk pemakaian nonkomersial dan dengan menyebut sumbernya. Sebelum halaman ini dipakai toko untuk usaha, bunyinya perlu dibuat ulang dengan paket berbayar atau diganti.
- Pustaka: React, Three.js, Motion, Tailwind CSS, dan Vite (lisensi MIT), GSAP ([lisensi standar tanpa biaya](https://gsap.com/standard-license)).
