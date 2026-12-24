# Proses pembuatan dengan AI

Catatan jujur tentang cara halaman ini dibuat: apa yang diputuskan tim, apa yang dikerjakan AI, dan apa yang gagal di tengah jalan.

## Alat

- **Claude Code** (model Claude Opus) untuk riset, contoh tampilan, kode, dan pengujian.
- Kerangka kerja *superpowers*: tanya jawab dulu, lalu dokumen desain, rencana, tes, baru kode.
- Semua model 3D ditulis sebagai kode. Tidak ada gambar dari generator gambar.

## Siapa memutuskan apa

| Tim | AI |
|---|---|
| Tema, tujuan, dan usaha yang ditampilkan | Mencari data cabang di Google Maps |
| Hero berisi mesin cuci, baju, dan keranjang di atas air yang berombak | Membuat contoh tampilan yang bisa dicoba di ponsel |
| Konsep "satu perjalanan laut", bukan halaman biasa dengan hero 3D | Mengusulkan tiga konsep dengan untung ruginya |
| Tampilan akhir: mainan mengilap di laut biru | Menulis dokumen desain, rencana, dan kode |
| Huruf harus unik, bukan huruf yang biasa dipilih AI | Mencari huruf dan memeriksa lisensinya |
| Contoh gerakan dari beberapa video referensi | Memilih yang cocok untuk laundry dan membuang sisanya |

## Tampilan yang dicoba

| | Contoh | Hasil |
|---|---|---|
| A | ![Tampilan A](gambar/tampilan-A.webp) | Logo yang hidup: warna datar, garis tinta |
| B | ![Tampilan B](gambar/tampilan-B.webp) | Mainan mengilap. **Dipilih** |
| C | ![Tampilan C](gambar/tampilan-C.webp) | Laut realistis saat matahari terbenam |
| D | ![Tampilan D](gambar/tampilan-D.webp) | Benda A di laut C. **Ditolak** |
| B2 | ![Tampilan B2](gambar/tampilan-B2.webp) | B dengan laut biru. **Tampilan akhir** |

Tampilan D ditolak tim karena lautnya realistis, sedangkan bendanya terlihat seperti dibuat dari kertas. Pelajarannya: benda dan dunianya harus memakai satu gaya. Karena itu laut di halaman ini digambar dengan gaya yang sama seperti mesin cucinya.

## Yang salah dan cara memperbaikinya

- **Lisensi huruf.** AI awalnya mencatat DT Strait Sans sebagai huruf berlisensi terbuka. Saat diperiksa ulang ke situs pembuatnya sebelum rilis, ternyata lisensinya komersial. Huruf itu dihapus dari kode dan dari riwayat Git, dan tidak pernah dipublikasikan.
- **Baju berotot.** Lipatan kain pada baju 3D pertama terlihat seperti otot perut. Arah lipatannya dibuat ulang dari lubang lengan dan dibedakan kiri dan kanan.
- **Busa seperti batu.** Busa yang menutup layar terlihat seperti batu abu-abu. Bentuknya dibuat bulat dengan bayangan biru muda.
- **Lompat halaman.** Saat 3D berhenti di tengah jalan, versi ringan muncul di bagian yang salah. Sekarang pengunjung tetap di bagian yang sama dan pilihan kilonya tidak hilang. Ada tes otomatisnya.
- **Judul sulit dibaca.** Judul putih di bawah air hilang di pantulan cahaya, jadi diberi bayangan biru tua.
- **Tablet.** Kartu cabang menutupi pelampung. Tablet sekarang memakai tata letak ponsel.

## Aturan yang dijaga

- Hanya fakta yang bisa dicek. Harga, daftar layanan, dan cara pengeringan tidak ditulis sebelum dikonfirmasi pihak laundry.
- Tidak ada ulasan buatan. Hanya rating Google dengan tanggal dan tautan.
- Harga promo lama dari 2022 tidak dipakai.

## Pengujian

- Tes otomatis untuk jam buka (termasuk tengah malam, hari Sabtu, dan pengunjung dari zona waktu lain), pembacaan berat dan harga, jarak, pesan WhatsApp, posisi perjalanan, dan kenop.
- Halaman difoto di ukuran ponsel kecil, ponsel, ponsel miring, tablet, dan desktop, dalam versi 3D dan ringan.
- Kecepatan di komputer dengan kartu grafis GTX 750 Ti: sekitar 48 sampai 100 fps pada tampilan desktop.
- Kunjungan pertama sekitar 1,1 MB untuk versi 3D dan 0,3 MB untuk versi ringan.
- Uji di ponsel sungguhan: menunggu tim.
