# Fitur lengkap

Rincian dari ringkasan di [README](../README.md#fitur).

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

## Dari mana harganya

Harga berasal dari daftar harga di aplikasi pesanan toko, dibaca 24 Desember 2026. Semuanya ada di `src/data/services.ts`. Kalau berubah, cukup ganti di sana: penghitung, daftar harga, layar mesin, pesan WhatsApp, dan versi tanpa JavaScript ikut menyesuaikan.
