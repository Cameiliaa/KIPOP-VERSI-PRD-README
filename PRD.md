PRODUCT REQUIREMENTS DOCUMENT (PRD)
Fitur: Lapor Pohon Berisiko Terintegrasi — Situs Web K-POP DLH Kota Malang
Versi: 1.0
Status: Draft
Jenis Produk: Fitur layanan pengaduan publik pada situs web K-POP (pemetaan dan pengelolaan pohon Kota Malang)
1. Product Overview
1.1 Latar Belakang
Warga yang menemukan pohon berisiko (misalnya condong, lapuk, atau dahannya patah) membutuhkan jalur yang jelas untuk melaporkannya kepada Dinas Lingkungan Hidup (DLH) Kota Malang.
Pada situs K-POP saat ini, tombol peta dan pelaporan tidak mudah ditemukan. Menu "Afiliasi Pohon" mengalihkan pengguna ke Google Form eksternal yang ambigu: tidak ada keterangan siapa penerima laporan dan tidak ada tanda terima atau cara memantau tindak lanjut. Akibatnya, warga ragu dan mengurungkan niat melapor.
Untuk mengatasi hal tersebut, dikembangkan fitur Lapor Pohon Berisiko Terintegrasi yang memungkinkan warga mengirim laporan lengkap dengan lokasi dan foto langsung di situs resmi, menerima Kode Tiket, dan memantau status tindak lanjut.
1.2 Product Vision
Menyediakan jalur pelaporan pohon berisiko yang mudah ditemukan, tepercaya, dan transparan, sehingga setiap laporan warga dapat diterima, dipantau, dan ditindaklanjuti oleh DLH Kota Malang.
1.3 Target Pengguna
Warga Kota Malang yang menemukan pohon berisiko dan ingin melaporkannya kepada pihak berwenang. Pengguna sekunder: petugas DLH Kota Malang (Bidang RTH) yang menerima dan menindaklanjuti laporan.
2. User Problem
Berdasarkan analisis alur pengguna (Worksheet 10) dan inventaris konten (Worksheet 9), ditemukan permasalahan utama:
1.	Tombol peta dan pelaporan tersamar sehingga sulit ditemukan sejak halaman pertama.
2.	Menu "Afiliasi Pohon" mengalihkan pengguna ke Google Form eksternal yang ambigu.
3.	Tidak ada keterangan instansi yang menerima laporan.
4.	Tidak ada tanda terima yang membuktikan laporan masuk.
5.	Tidak ada cara memantau tindak lanjut penanganan pohon.
6.	Menu kerja sama organisasi (Afiliasi Pohon) tercampur dengan layanan pengaduan publik.
Problem Statement
Warga membutuhkan jalur pelaporan pohon berisiko yang terintegrasi di situs resmi, jelas penerimanya, mendukung lokasi dan foto, serta memberi bukti tanda terima dan pemantauan status, agar mereka percaya dan mau melapor.
3. User Persona
Catatan: persona adalah asumsi kerja dan belum divalidasi melalui riset pengguna.
Nama: Sari
Usia: 28 tahun
Pekerjaan: Warga Kota Malang
Karakteristik
•	Menggunakan smartphone untuk aktivitas sehari-hari.
•	Tidak memiliki akun pada situs K-POP.
•	Menemukan pohon berisiko saat berada di jalan atau lingkungan sekitar.
Goals
•	Melaporkan pohon berisiko dengan cepat dan mudah.
•	Memastikan laporan sampai ke pihak yang berwenang.
•	Mengetahui perkembangan penanganan laporan.
Pain Points
•	Tidak tahu ke mana harus melapor.
•	Bingung dengan formulir eksternal tanpa keterangan penerima.
•	Tidak ada bukti laporan sudah diterima.
•	Tidak percaya laporan akan ditindaklanjuti.
4. Product Goals
Produk memiliki tujuan sebagai berikut:
1.	Menyediakan jalur pelaporan pohon berisiko yang mudah ditemukan dari beranda.
2.	Memungkinkan pelaporan lengkap (lokasi dan foto) tanpa dialihkan ke formulir eksternal.
3.	Menyatakan dengan jelas instansi penerima laporan.
4.	Memberikan bukti tanda terima berupa Kode Tiket.
5.	Memungkinkan warga memantau status tindak lanjut laporan.
6.	Memisahkan layanan pengaduan publik dari menu kemitraan.
Success Metrics
Indikator	Target Awal
Laporan yang terkirim memiliki lokasi dan minimal satu foto	100%
Laporan yang terkirim menerima Kode Tiket	100%
Pengguna menemukan jalur lapor dari beranda tanpa bantuan	Meningkat dibanding baseline
Pengguna menyelesaikan pelaporan tanpa meninggalkan situs	100%
Laporan yang statusnya dapat dilacak	100%

Catatan: Target merupakan hipotesis awal dan perlu divalidasi melalui pengujian produk.
5. Functional Requirements
FR-01: Akses dan Navigasi Pelaporan
Sistem harus menyediakan jalur pelaporan yang mudah ditemukan sejak halaman pertama.
•	Tombol utama "Laporkan Pohon" pada beranda dan navigasi.
•	Tombol "Peta Pohon" pada beranda dan navigasi.
•	Tautan "Lacak Laporan" pada navigasi.
•	Tidak ada pengalihan ke formulir atau situs eksternal untuk pelaporan.
FR-02: Formulir Pelaporan Terintegrasi
Sistem harus menyediakan formulir pelaporan di dalam situs.
Data laporan terdiri dari:
•	Lokasi pohon (koordinat).
•	Alamat atau patokan lokasi (opsional).
•	Kategori bahaya.
•	Deskripsi kondisi (opsional).
•	Foto kondisi pohon.
•	Nama dan kontak pelapor (opsional).
•	Waktu pengiriman.
•	Kode Tiket dan status.
Ketentuan:
•	Header formulir menyatakan penerima laporan: Bidang RTH — DLH Kota Malang.
•	Field wajib: lokasi, kategori bahaya, dan foto.
•	Kategori bahaya dipilih dari daftar yang tersedia (usulan awal, perlu dikonfirmasi DLH).
•	Pelapor tidak wajib memiliki akun.
FR-03: Penentuan Lokasi
•	Lokasi dapat ditentukan otomatis melalui GPS.
•	Lokasi dapat ditentukan atau diperbaiki dengan menggeser pin pada peta.
•	Jika izin GPS ditolak, pengguna tetap dapat menandai lokasi secara manual.
•	Lokasi harus berada di wilayah Kota Malang.
•	Lokasi dapat terisi otomatis dari pintasan "Laporkan Pohon Ini" pada Peta Pohon.
FR-04: Unggah Foto
•	Pengguna dapat mengunggah foto kondisi pohon (usulan awal: 1–3 foto, format JPG/PNG/WebP, maksimal 5 MB per foto).
•	Foto ditampilkan sebagai pratinjau dan dapat dihapus sebelum pengiriman.
•	Foto yang tidak valid ditolak dengan pesan yang jelas.
FR-05: Konfirmasi dan Kode Tiket
•	Setelah laporan berhasil dikirim, sistem menampilkan halaman konfirmasi.
•	Sistem membuat Kode Tiket unik untuk setiap laporan.
•	Halaman konfirmasi menampilkan Kode Tiket, ringkasan laporan, penerima laporan, dan status awal Diterima.
•	Pengguna dapat menyalin Kode Tiket.
FR-06: Lacak Status Laporan
Sistem harus memungkinkan pengguna memantau tindak lanjut laporan menggunakan Kode Tiket.
•	Pengguna memasukkan Kode Tiket.
•	Status ditampilkan sebagai tahap: Diterima, Diverifikasi, Ditangani.
•	Waktu setiap perubahan status ditampilkan.
•	Jika kode tidak ditemukan, sistem menampilkan pesan yang jelas.
•	Pelapor tidak dapat mengubah status laporan.
FR-07: Peta Pohon
•	Sistem menampilkan peta interaktif Kota Malang dengan pin titik pohon.
•	Pengguna dapat memfilter berdasarkan lokasi atau kecamatan.
•	Pengguna dapat membuka K-POP Detail Card yang menampilkan jenis, kondisi, dan riwayat perawatan pohon (prioritas rendah).
•	Tersedia pintasan "Laporkan Pohon Ini".
FR-08: Pemisahan Menu Afiliasi Pohon
•	Menu Afiliasi Pohon (kerja sama organisasi) berada pada Tentang & Kemitraan.
•	Menu tersebut tidak menjadi jalur pelaporan pengaduan publik.
•	Halaman Afiliasi Pohon menjelaskan tujuannya dan menautkan ke "Laporkan Pohon" bagi warga yang ingin melapor.
6. Non-Functional Requirements
NFR-01: Performance
•	Halaman utama dan peta harus dapat dimuat dengan cepat.
•	Proses unggah dan pengiriman memberikan indikator loading.
NFR-02: Usability
•	Jalur pelaporan mudah ditemukan dan dapat diselesaikan dengan langkah sederhana.
•	Pesan kesalahan jelas dan dekat dengan field terkait.
NFR-03: Responsive
•	Sistem dapat digunakan melalui smartphone, tablet, dan desktop.
•	Prioritas pada smartphone karena pelapor umumnya berada di lokasi pohon.
•	Peta dan formulir menyesuaikan ukuran layar.
NFR-04: Reliability
•	Data laporan dan foto harus tersimpan secara persisten.
•	Kegagalan pengiriman tidak boleh menghilangkan input pengguna.
•	Satu proses pengiriman hanya menghasilkan satu laporan.
NFR-05: Security & Privacy
•	Pelacakan hanya dapat dilakukan dengan Kode Tiket yang cocok.
•	Nama dan kontak pelapor tidak ditampilkan secara publik.
•	Unggahan file divalidasi di sisi server.
•	Diterapkan pembatasan sederhana untuk mencegah penyalahgunaan (spam laporan).
NFR-06: Accessibility
•	Status tidak hanya dibedakan berdasarkan warna.
•	Fungsi utama dapat dioperasikan dengan keyboard.
•	Field memiliki label yang jelas.
7. Business Rules
1.	Setiap laporan wajib memiliki lokasi, kategori bahaya, dan minimal satu foto.
2.	Lokasi laporan harus berada di wilayah Kota Malang.
3.	Setiap laporan memiliki Kode Tiket yang unik.
4.	Status awal laporan adalah Diterima.
5.	Status hanya dapat maju sesuai urutan: Diterima → Diverifikasi → Ditangani.
6.	Status hanya diperbarui oleh petugas DLH, bukan oleh pelapor.
7.	Setiap perubahan status dicatat beserta waktunya.
8.	Laporan yang terkirim tidak boleh dialihkan ke formulir eksternal.
9.	Penerima laporan (Bidang RTH — DLH Kota Malang) harus dinyatakan sebelum laporan dikirim.
10.	Data pribadi pelapor bersifat opsional dan tidak ditampilkan pada hasil pelacakan.
8. User Stories
US-01: Menemukan Jalur Lapor
Sebagai warga, saya ingin menemukan tombol pelaporan pohon di beranda agar saya tidak perlu mencari-cari menu.
US-02: Mengetahui Penerima
Sebagai warga, saya ingin mengetahui instansi yang menerima laporan agar saya yakin laporan sampai ke pihak berwenang.
US-03: Menandai Lokasi
Sebagai warga, saya ingin menandai lokasi pohon melalui GPS atau peta agar petugas dapat menemukan pohonnya.
US-04: Melampirkan Foto
Sebagai warga, saya ingin mengunggah foto kondisi pohon agar petugas dapat menilai tingkat bahayanya.
US-05: Mendapat Tanda Terima
Sebagai warga, saya ingin menerima Kode Tiket setelah mengirim laporan agar saya memiliki bukti laporan masuk.
US-06: Memantau Laporan
Sebagai warga, saya ingin melacak status laporan agar saya tahu perkembangan penanganannya.
US-07: Melapor dari Peta
Sebagai warga, saya ingin melaporkan pohon langsung dari peta agar lokasinya terisi otomatis.
US-08: Membedakan Menu
Sebagai warga, saya ingin menu kerja sama organisasi terpisah dari pelaporan agar saya tidak salah memilih menu.
9. Scope
In Scope
•	Tombol dan jalur "Laporkan Pohon" pada beranda.
•	Formulir pelaporan terintegrasi dengan kategori bahaya.
•	Penentuan lokasi melalui GPS dan pin peta.
•	Unggah foto kondisi pohon.
•	Keterangan penerima laporan.
•	Halaman konfirmasi dan Kode Tiket.
•	Lacak status laporan.
•	Peta Pohon dengan filter dan detail pohon.
•	Pemisahan menu Afiliasi Pohon.
•	Tampilan responsif.
Out of Scope
•	Akun atau login pelapor.
•	Notifikasi otomatis (WhatsApp, SMS, email, atau push).
•	Integrasi dengan kanal pengaduan nasional atau aplikasi pemerintah lain.
•	Deteksi kondisi pohon dengan kecerdasan buatan.
•	Komentar, obrolan, atau pemungutan suara atas laporan.
•	Penugasan petugas dan manajemen operasional DLH.
10. Assumptions & Dependencies
Assumptions
•	Pelapor tidak perlu login.
•	Pelapor memiliki perangkat dengan kamera atau galeri foto.
•	Pelapor melapor satu pohon atau satu lokasi untuk setiap laporan.
•	Daftar kategori bahaya dan batas unggah foto akan dikonfirmasi bersama DLH Kota Malang.
Dependencies
•	Layanan peta dan data batas wilayah Kota Malang.
•	Data pohon untuk Peta Pohon dan K-POP Detail Card.
•	Database dan penyimpanan file untuk laporan dan foto.
•	Mekanisme petugas DLH memperbarui status laporan (belum didefinisikan; perlu klarifikasi).
•	Izin lokasi dari browser atau perangkat jika menggunakan GPS.
11. Expected Deliverables
Implementasi fitur harus menghasilkan:
1.	Beranda dengan tombol utama "Laporkan Pohon".
2.	Halaman Peta Pohon.
3.	Halaman formulir Laporkan Pohon.
4.	Halaman Konfirmasi dan Kode Tiket.
5.	Halaman Lacak Laporan.
6.	Halaman Tentang & Kemitraan dengan Afiliasi Pohon.
7.	Sistem penyimpanan laporan dan foto.
8.	Mekanisme pembaruan status laporan.
12. Product Acceptance Criteria
Fitur dinyatakan memenuhi kebutuhan produk apabila:
1.	Warga dapat menemukan tombol "Laporkan Pohon" dari beranda.
2.	Warga dapat mengirim laporan lengkap (lokasi, kategori, foto) tanpa dialihkan ke situs eksternal.
3.	Penerima laporan dinyatakan jelas sebelum pengiriman.
4.	Lokasi dapat ditentukan lewat GPS maupun peta.
5.	Warga menerima halaman konfirmasi dan Kode Tiket setelah pengiriman.
6.	Warga dapat melacak status laporan dengan Kode Tiket.
7.	Status laporan hanya maju sesuai urutan dan tidak dapat diubah oleh pelapor.
8.	Data laporan tetap tersimpan setelah halaman dimuat ulang.
9.	Menu Afiliasi Pohon terpisah dari jalur pelaporan.
10.	Fitur dapat digunakan melalui smartphone dan desktop.
End of PRD v1.0
