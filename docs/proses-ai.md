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
| Kaca bening, bukan huruf dan tombol tebal | Mencari sebab gerakan tersendat dari rekaman layar tim |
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

## Logo sebagai judul

Tim meminta logo asli Kilo Laundry di halaman pembuka, karena logo itu jati diri usahanya. Gambar yang ada kecil dan buram, jadi AI menggambarnya ulang sebagai vektor: titiknya diukur dari gambar asli, lalu keduanya ditumpuk untuk melihat selisihnya. Percobaan pertama menaruh logo di samping judul besar, tetapi namanya muncul dua kali dan saling berebut perhatian. Karena itu logonya sendiri yang menjadi judul. Mesin, kaus, dan keranjang di logo lalu mengapung sebagai benda 3D tepat di bawahnya.

Versi pertama menaruh logo besar di tengah. Tim menolaknya, karena di komputer logo itu menutupi pemandangan. Sekarang hanya gambar logonya yang tampil, kecil, di kiri atas, dengan nama usaha di sampingnya. Tinggi teks dan tinggi logo dibuat sama, lalu diukur di tujuh ukuran layar. Adegan 3D dinaikkan sedikit untuk mengisi langit yang jadi kosong.

## Antarmuka yang dibuat ulang

Setelah dunia 3D jadi, tim menilai tombol dan kartunya masih terlihat murah. Kritik itu benar: kartu krem dengan garis putus-putus terlihat seperti kupon kertas yang ditempel di atas laut. AI membuat tiga rancangan baru yang bisa dicoba, lalu tiga penilai AI terpisah memberi nilai dari sudut yang berbeda: pemilik usaha, juri lomba, dan pengguna ponsel.

| | Contoh | Hasil |
|---|---|---|
| Lama | ![Antarmuka lama](gambar/antarmuka-lama.webp) | Kartu kertas. **Ditolak tim** |
| A | ![Antarmuka A](gambar/antarmuka-A.webp) | Panel mesin cuci. Disukai pemilik usaha, terlalu ramai untuk juri |
| B | ![Antarmuka B](gambar/antarmuka-B.webp) | Tulisan di dalam air. Paling berkesan, tetapi tombolnya sulit dikenali |
| C | ![Antarmuka C](gambar/antarmuka-C.webp) | Lembar biru dan putih. Paling mudah dipakai, tetapi mirip aplikasi pengiriman |
| Campuran | ![Antarmuka campuran](gambar/antarmuka-akhir.webp) | Air dari B, tombol yang jelas dari C, kenop dan pintu mesin dari A |

AI sempat memilih dan membangun C lebih dulu. Dua dari tiga penilai menyebut lembarannya kembali terasa seperti kertas di atas laut, jadi bagian itu dibongkar dan diganti dengan campuran di atas. Tanda pada bagian cara pesan juga bukan ikon gambar, melainkan foto dari model 3D halaman ini sendiri.

## Dari tebal menjadi kaca

Tim merekam layar saat menggulir dan menilai tulisannya tersendat dan antarmukanya terlalu tebal. AI tidak langsung menebak. Rekaman itu dipotong menjadi irisan gambar per frame, dan sebabnya terlihat jelas: satu klik roda tetikus melompatkan tulisan 100 piksel dalam satu frame, sedangkan dunia 3D menyusul dengan halus. Keduanya tidak pernah bergerak bersama.

AI lalu mempelajari gerakan empat situs pilihan tim (kriss.ai, activetheory.net, igloo.inc, landonorris.com) dan mengajukan empat pertanyaan dengan gambar. Tim memilih kaca bening, gulir yang meluncur bebas, tulisan yang muncul di tempat, dan huruf tebal hanya untuk nama dan judul.

![Antarmuka kaca](gambar/antarmuka-kaca.webp)

| Diukur di komputer yang sama | Lama | Baru |
|---|---|---|
| Lompatan terbesar halaman per frame, 8 klik roda | 100 px | 6 px |
| Frame yang ikut bergerak | 8 | 187 |
| Frame lebih lambat dari 35 ms, perjalanan pertama | 25 | 2 sampai 3 |

- **Kaca tidak membuat lambat.** Pengukuran pertama menunjukkan sebaliknya. Setelah diulang bergantian di halaman yang sama, selisihnya hanya sekitar 1 frame per detik (97 dibanding 98).
- **Judul putih di bawah air** kembali sulit dibaca di permukaan yang terang (kontras 1,5). Judulnya dipindah ke air yang dalam, dan kacanya dibuat lebih biru. Semua tulisan di tiap adegan lalu diukur terhadap gambar di belakangnya.

## Dibuat ringan untuk ponsel

Diukur dengan browser yang diperlambat 6 kali. Ponsel mendapat bentuk 3D yang lebih sederhana, bayangan yang dihitung setiap dua gambar, dan ketajaman yang dipilih sebelum adegan tampil. Hasilnya naik dari sekitar 39 menjadi 68 gambar per detik. Kalau perangkat tetap terlalu lambat, dunia 3D dibuat ulang dengan versi lebih ringan sementara gambar terakhirnya tetap terlihat.

## Dibandingkan dengan igloo.inc

Tim melihat gambar 3D kami kotak-kotak, sedangkan igloo.inc tetap tajam. AI mengukur kedua situs di komputer yang sama (GTX 750 Ti, 24 Desember 2026), lalu mencari sebabnya satu per satu. Yang dipelajari hanya cara kerjanya, tidak ada kode atau gambar yang diambil.

| | igloo.inc | Kami, sebelum | Kami, sesudah |
| --- | --- | --- | --- |
| Titik gambar per piksel CSS, ponsel 412 x 915 | 1,5 | 1,6, atau 1,2 kalau prosesornya lambat | 2,25 |
| Gambar per detik, desktop 1440 x 810 | 100 | 43 | 67 |
| Ukuran gambar 3D di layar 1920 x 1080 | tidak diukur | 1574 x 885, lalu direntangkan | 1920 x 1080 |
| Segitiga per gambar, desktop | 48 ribu | 1,06 juta | 0,78 juta |

- **Sebab pertama: aturan yang salah.** Waktu prosesor dan waktu kartu grafis dijumlahkan, padahal keduanya bekerja bersamaan. Ponsel dengan prosesor lambat jadi mendapat gambar kabur walau kartu grafisnya menganggur. Kesalahan ini terulang di browser yang diperlambat 6 kali, lalu dikunci dengan tes.
- **Sebab kedua: air terlalu mahal.** Igloo.inc hemat sejak awal, jadi tidak perlu mengecilkan gambar. Hitungan bayangan di air kami disusun ulang, jaring ombaknya dibuat lebih renggang, dan peta bayangan dikecilkan. Biaya per titik turun sekitar setengahnya, tampilannya sama.
- **Aturan baru.** Di komputer gambar 3D tidak pernah lebih kasar dari layar biasa. Kalau terlalu berat, efeknya yang diringankan. Kalau lancar, ketajamannya naik sendiri, dan turun lagi kalau ternyata jadi tersendat.
- **Detail.** Tulisan di layar mesin dibuat lebih besar dan tajam, kerah baju diwarnai per titik, kaus mendapat tekstur rajut halus, dan busanya tidak lagi bulat sempurna. Tekstur rajut pertama terlalu kasar dan justru terlihat kotak-kotak, jadi dibuat ulang.

## Dari kaca bening menjadi kaca cair

Tim mengirim contoh gambar kaca cair dan meminta empat hal: kaca seperti di gambar, bunyi saat tombol ditekan, layar muat tanpa tulisan, dan kaki halaman yang hanya berisi Privasi dan Kredit. Sebelum mengerjakan, AI mengajukan pertanyaan. Tim memilih tulisan yang berganti warna mengikuti adegan, kaca kuat di menu dan tombol tetapi tenang di kartu, ikon dengan pil yang meluncur, bunyi tetes air, dan suara laut yang jauh lebih pelan.

- CSS tidak bisa membelokkan gambar di semua browser. Karena itu dunia 3D sendiri yang menggambar kacanya: gambar yang sudah jadi disalin, diburamkan, lalu dibelokkan di tepi tiap kartu. Biayanya sekitar 0,6 milidetik per gambar di GTX 750 Ti pada 1920 x 1080.
- AI membuat 12 contoh bunyi dengan ElevenLabs dan memilih lima dari kurva nadanya. AI tidak bisa mendengar, jadi telinga tim yang memutuskan.
- Suara laut diturunkan menjadi sepertiganya.

## Air yang mulus

Tim mengirim dua rekaman layar: air di maket terasa mulus, air di halaman terasa tersendat, dan cipratan mengulang saat diklik lagi. Dugaan pertama "kartu grafis kurang cepat" ternyata salah: maket malah menggambar lebih sedikit gambar per detik. Rekaman dan kodenya diperiksa satu per satu, dan sebabnya ada empat.

- **Cincin air terpotong.** Hanya ada empat tempat untuk cincin, dipakai bersama oleh klik dan gerakan mouse. Klik kelima menghapus cincin pertama di tengah jalan. Sekarang setiap cincin berjalan sampai selesai. Semua cincin digambar ke satu gambar kecil dari atas, dan laut membacanya sekali, berapa pun jumlahnya.
- **Mouse membuat riak terus.** Setiap 0,2 detik satu cincin. Sekarang hanya satu cekungan lembut yang meluncur mengikuti mouse, seperti di maket.
- **Laut terlalu cepat.** Ombak besar terlihat berat kalau pelan. Waktu laut diperlambat, klik tetap cepat.
- **Jarak antar gambar tidak rata.** Layar 100 Hz menerima gambar setelah 1, 2, 1, lalu 3 ketukan. Kalau itu sering terjadi, halaman menggambar di setiap ketukan kedua: lebih sedikit gambar, tetapi jaraknya sama. Di GTX 750 Ti pada 1920 x 1080 dengan mouse diam, dulu 60 gambar per detik dan hanya 67% berjarak sama, sekarang 50 gambar per detik dan semuanya berjarak sama. Kalau komputernya hanya sibuk sebentar, kecepatan penuh dicoba lagi sendiri.

Tesnya ditulis dulu dan dibiarkan gagal, baru kodenya: cincin tidak pernah terpotong, permukaan air tidak pernah melompat, dan hasilnya sama di 30 dan 100 gambar per detik. Rekaman klik cepat dari versi lama dan baru lalu dibandingkan gambar demi gambar.

Dua agen pemeriksa membaca kode barunya dan menemukan yang terlewat. Cipratan dan cekungan muncul sampai 200 piksel dari mouse, karena tinggi air diukur di satu titik yang jauh. Halaman juga tetap di kecepatan setengah setelah komputer sibuk sebentar. Setiap temuan dibuatkan tes yang gagal dulu, baru diperbaiki.

## Judul dari air, tali jemuran, dan tombol Kembali

Tim mengirim rekaman sebuah situs pemenang penghargaan dan meminta AI menganalisisnya, lalu bertanya apa yang sebaiknya ditambahkan. AI mencatat apa yang membuat situs itu terasa hidup dan mengajukan pilihan yang cocok dengan cerita laundry. Tim memilih empat, dan menolak dua: gelembung yang menghindari mouse dan jejak sabun.

- **Tombol Kembali.** Dulu halaman ini satu gulungan panjang, jadi tombol Kembali langsung keluar dari situs. Sekarang setiap pilihan menu menjadi satu langkah di riwayat browser. Air naik saat maju dan turun saat kembali.
- **Judul dari air.** Judul digambar ke dalam dunia 3D, tepat di atas teks aslinya, supaya bisa dibengkokkan. Di layar yang gambar 3D-nya lebih kasar dari hurufnya, teks asli yang tampil dan gambarnya hanya dipakai saat diaduk, jadi judul yang diam selalu tajam.
- **Kartu di tali.** Kartu, kaca, tali, dan jepitnya mengikuti satu hitungan ayunan, jadi tepi kacanya tidak pernah terlepas dari tulisannya. Percobaan pertama melewatkan tali di depan judul pada ponsel miring dan di depan angka pelampung pada tablet. Arah tali sekarang dihitung dari bentuk layar dan punya tes.
- **Tulisan datang terlalu cepat.** Judul adegan baru sudah terlihat sebelum airnya lewat. Sekarang tulisannya menunggu air.
- **Kecepatan.** Diukur bergantian dengan versi sebelumnya di GTX 750 Ti: 100 gambar per detik di 1035 x 940 dan 50 di 1920 x 1080, sama seperti sebelumnya, juga saat judul diaduk dan kartu berayun.

## Hanya 3D

- **Keputusan tim.** Awalnya ada versi ringan dengan gambar diam, untuk perangkat lambat dan pengunjung yang meminta gerakan dikurangi. Tim memutuskan halaman ini hanya punya satu wajah: 3D. Versi ringan, tautannya, dan sebelas gambar diamnya dihapus.
- **Pertanyaan yang muncul.** Apa yang terjadi kalau 3D gagal? Sekarang dunia yang berhenti dibuat ulang di tempat yang sama, lalu dengan bentuk yang lebih sederhana. Perangkat yang sangat lambat mendapat gambar yang lebih lembut. Browser tanpa 3D mendapat satu kartu kecil dengan kedua cabang dan tombol WhatsApp. Semuanya dicoba dengan sengaja: chip grafis dimatikan, berkas dihilangkan, dan gambar diperlambat.
- **Halaman yang diterjemahkan.** Saat menguji, halaman ternyata hilang seluruhnya kalau browser menerjemahkannya lalu pengunjung menekan "Cari yang terdekat". Penyebabnya: browser membungkus setiap teks, dan React tidak bisa lagi menghapus kata "disarankan". Turis di Bali sering memakai terjemahan, jadi setiap teks yang bisa berubah sekarang punya elemen sendiri. Judul di dalam 3D juga ikut diterjemahkan.

## Gelembung yang bisa dipecahkan

Tim menilai adegan terakhir terasa kosong dan ingin gelembungnya bereaksi saat disentuh, dengan animasi saat diklik. Cara bereaksinya diserahkan ke AI.

- **Satu hitungan, banyak gambar.** Waktu robek, putaran kaus, warna baru, selaput baru, dan cap ditentukan di satu berkas tanpa 3D, dengan tesnya sendiri. Klik kedua di tengah animasi tidak mengulangnya, sesuai permintaan tim untuk cipratan air.
- **Cap di kain.** Dulu tulisan "BERSIH" adalah teks HTML yang melayang di atas gambar. Sekarang capnya tercetak di kain, jadi ikut berputar, terlipat, dan terkena cahaya yang sama.
- **Yang ditemukan sambil jalan.** Bagian dalam kerah terlihat bergerigi, puncak Gunung Agung berdiri tepat di belakang kerah seperti topi, dan di ponsel kecil laut berakhir sebelum tepi bawah layar. Ketiganya diperbaiki; yang terakhir punya tes.
- **Biaya.** Diukur bergantian dengan versi sebelumnya di GTX 750 Ti: di desktop waktu gambarnya sama, di ukuran ponsel sekitar 1 milidetik lebih lama, hanya di adegan ini.

## Dinilai dengan rubrik lomba

Tim meminta AI menilai halaman ini dengan sistem penilaian di buku panduan, terutama UI/UX di ponsel dan komputer. Tiga agen menilai sendiri-sendiri dari gambar dan kode. Nilainya hanya perkiraan AI, jadi yang dipakai adalah daftar kekurangannya. Setiap temuan dicek dulu di halaman, lalu tim memilih untuk memperbaikinya.

- **Cabang terdekat.** Di ponsel, tombolnya menyebut Kilo Laundry 2, tetapi kartu di layar tetap cabang pertama. Sekarang halaman berlayar ke kartu yang benar, dan setiap kartu punya tautan ke cabang satunya. Jawaban lokasi yang datang terlambat tidak menarik pengunjung kembali.
- **Pesanan yang tidak dipilih.** Tombol WhatsApp di awal halaman menulis "5 kg, Rp 35.000", padahal pengunjung belum memilih apa pun. Sekarang berat dan harga hanya ditulis kalau memang dipilih.
- **Cap setengah jadi.** Cap "BERSIH" mengikuti gulir, jadi bisa berhenti di tengah jalan. Sekarang gulir hanya memanggilnya, dan capnya jatuh menurut waktu. Tesnya berhenti di setiap titik adegan: capnya selalu utuh atau belum ada.
- **Ponsel miring.** Menu menutupi tombol pesan. Menunya pindah ke kiri, dan kartu di kanan mendapat seluruh tinggi layar.
- **Komputer.** Tiga langkah cara pesan tampil sekaligus dan bernomor, bukan bergantian di satu kartu kecil. Kata dan tombol di awal halaman berdiri bersama, tulisan kecil diperbesar, dan kartu terakhir tidak lagi terpotong oleh kaki halaman.
- **Kontras.** Dua tulisan kecil di bawah laut kurang jelas (3,8 dan 4,2 banding 1). Kacanya digelapkan sedikit, dan keduanya sekarang di atas 4,5.

## Yang salah dan cara memperbaikinya

- **Lisensi huruf.** AI awalnya mencatat DT Strait Sans sebagai huruf berlisensi terbuka. Saat diperiksa ulang ke situs pembuatnya sebelum rilis, ternyata lisensinya komersial. Huruf itu dihapus dari kode dan dari riwayat Git, dan tidak pernah dipublikasikan.
- **Baju berotot.** Lipatan kain pada baju 3D pertama terlihat seperti otot perut. Arah lipatannya dibuat ulang dari lubang lengan dan dibedakan kiri dan kanan.
- **Busa seperti batu.** Busa yang menutup layar terlihat seperti batu abu-abu. Bentuknya dibuat bulat dengan bayangan biru muda.
- **Lompat halaman.** Saat 3D berhenti di tengah jalan, halaman muncul lagi di bagian yang salah. Sekarang pengunjung tetap di bagian yang sama dan pilihan kilonya tidak hilang. Perhitungan posisinya punya tes otomatis, perpindahannya dicek langsung di browser.
- **Judul sulit dibaca.** Judul putih di bawah air hilang di pantulan cahaya, jadi diberi bayangan biru tua.
- **Layar muat.** Versi pertama menumpuk di atas mesin dan tombol, angkanya melompat dari 5 ke 74 ke 100, lalu membeku. Tim menolaknya. Penyebabnya diukur dengan browser yang diperlambat 6 kali: pembuatan dunia 3D menahan halaman 2 detik sekaligus. Pekerjaan itu dipecah menjadi 18 langkah, dan layar muat dibuat baru dari gambar yang tetap bergerak walau halaman sibuk. Percobaan kedua memakai gambar SVG langsung dan butuh lebih dari 1,4 detik untuk muncul, jadi gambarnya dijadikan berkas WebP kecil. Cucian di balik pintunya dipotret dari model 3D yang sama. Belakangan tim menilai pintunya terlalu dekat, jadi pintu diperkecil dari 121 % menjadi 85 % tinggi layar: seluruh bingkai dan gagangnya kini terlihat, juga di ponsel dan tablet.
- **Kaca bergeser ke kiri.** Tim melihat efek kaca berada 12 piksel di kiri bingkainya. Penyebabnya: gambar 3D dihitung selebar jendela termasuk bilah gulir, padahal tampil tanpa bilah itu. Browser penguji menyembunyikan bilah gulir, jadi tidak pernah terlihat di sana. Sekarang ukuran diambil dari kanvas sendiri, ada tesnya, dan pengujian juga dijalankan dengan bilah gulir.
- **Laut tidak muncul di ponsel sungguhan.** Tim membuka halaman di ponsel Android dan hanya melihat kartu "Lautnya belum bisa tampil". Sebab pertama di ponsel itu tidak bisa dibaca dari jauh, tetapi empat kesalahan di kode bisa dibuktikan di browser penguji: izin gambar 3D hanya ditanyakan sekali, percobaan ulang habis dalam 2,4 detik, percobaan ulang di ponsel sama beratnya dengan yang pertama, dan kartunya tidak pernah mencoba lagi. Sekarang halaman bertanya dengan sabar, dunia berikutnya benar-benar lebih ringan (lebih sedikit titik, lalu tanpa penghalus tepi), kartunya terus mencoba sendiri, dan alasannya tertulis kecil di kartu. Delapan cerita buruk (kartu grafis ditolak, direbut, direbut empat kali, direbut saat halaman di latar belakang) dimainkan di browser: tujuh berakhir di 3D, dan yang ditolak terus-menerus berakhir di kartu yang masih mencoba lagi.
- **Kelancaran di ponsel.** Tim meminta kelancaran setara pemenang Awwwards. AI mengukur situs ini, igloo.inc, dan landonorris.com dengan geseran jari yang sama di browser ukuran ponsel yang prosesornya diperlambat 4 kali. Yang ditemukan: penjaga kecepatan menganggap 45 gambar per detik sudah cukup, ketajaman awal acak karena chip gambar diukur saat masih tidur, ganti ukuran gambar terjadi di tengah geseran, dan satu ganti warna menu memulai 119 animasi. Setelah diperbaiki, gambar yang butuh lebih dari 16,7 milidetik kerja prosesor turun dari 8 sampai 9% menjadi 4 sampai 6%, setara igloo.inc (5 sampai 10%), dan air di ponsel 13 sampai 15% lebih ringan per gambar dengan tampilan yang sama. Dua kali AI hampir salah: alat ukurnya sendiri yang membuat jeda 200 milidetik, dan program lain di komputer yang membuat chip terlihat lambat. Keduanya ketahuan karena versi lama dan baru selalu diukur bergantian.
- **Berkas WhatsApp berhenti di pintu mesin.** Versi satu berkas dibuka dari chat WhatsApp di dua ponsel dan tidak pernah selesai memuat. Gambar dan huruf di dalam berkas tampil, tetapi model 3D-nya diminta lewat `fetch`, dan penampil di dalam aplikasi bisa menghentikan semua permintaan, termasuk ke alamat `data:`. Dengan permintaan diblokir, berkas lama berhenti di layar yang sama persis. Sekarang berkas itu membongkar isinya sendiri tanpa permintaan apa pun, dan aturan di dalamnya melarang permintaan di semua browser, jadi kesalahan seperti ini langsung terlihat saat diuji. Kalau halaman tetap berhenti, alasannya tertulis kecil di atas pintu.
- **Gunung melayang.** Tim melihat Gunung Agung melayang di atas laut. Penyebabnya: laut memudar menjadi warna langit sekitar 45 satuan dari kamera, sedangkan gunungnya berdiri 80 satuan jauhnya, jadi di bawah kakinya terlihat seleret langit. Sekarang gunungnya berdiri di air yang masih terlihat, dengan ukuran dan arah yang sama di gambar, dan kakinya hilang pelan di kabut. Di jendela yang hampir persegi puncaknya juga tertutup pelampung kedua, jadi gunungnya pindah ke antara dua pelampung. Dua pemeriksa lalu menemukan puncaknya juga tertutup judul "cucianmu." di layar lebar dan pelampung kedua di ponsel; itu ikut diperbaiki. Setiap kesalahan punya tes yang gagal dulu sebelum diperbaiki.
- **Tablet.** Kartu cabang menutupi pelampung. Tablet sekarang memakai tata letak ponsel.

## Aturan yang dijaga

- Hanya fakta yang bisa dicek. Harga baru ditulis setelah tim mengirim rekaman daftar harga dari aplikasi pesanan toko. Yang tidak ada di sana, seperti berat minimum dan lama pengerjaan, tidak ditulis.
- Tidak ada ulasan buatan. Hanya rating Google dengan tanggal dan tautan.
- Harga promo lama dari 2022 tidak dipakai.

## Pengujian

- Tes otomatis untuk jam buka (termasuk tengah malam, hari Sabtu, dan pengunjung dari zona waktu lain), pembacaan berat dan harga, jarak, pesan WhatsApp, posisi perjalanan, luncuran gulir, giliran tulisan, dan kenop.
- Halaman difoto di ukuran ponsel kecil, ponsel, ponsel miring, tablet, dan desktop.
- Kecepatan di komputer dengan kartu grafis GTX 750 Ti: 48 sampai 100 fps di 1920 x 1080, dan 90 sampai 100 fps di ukuran ponsel.
- Kunjungan pertama (diukur 24 Desember 2026 pada build akhir): sekitar 0,85 MB di ponsel dan 1,3 MB di desktop.
- Dua agen penguji mencoba halaman sebagai pengunjung dan membaca kodenya. Semua temuan diulang dulu di browser, baru diperbaiki. Contohnya: jempol yang menggulir di atas mistar tidak lagi mengubah berat, berat yang diketik langsung masuk ke pesan WhatsApp, keyboard ponsel tidak lagi memindahkan pengunjung ke adegan lain, dan halaman yang dimuat ulang kembali ke tempat dan kilo yang sama.
- Ada versi satu file yang mengukur dirinya sendiri (`--ukur`): ia menggulir seluruh halaman di ponsel yang membukanya, lalu menampilkan gambar per detik dan jeda terlama. Tidak ada data yang dikirim.
- Uji di ponsel sungguhan: dilakukan tim di Android sejak hari pertama. Temuan terakhir (laut tidak muncul) sudah diperbaiki dan menunggu dicoba lagi di ponsel yang sama.
