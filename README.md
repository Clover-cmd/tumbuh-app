# Tumbuh

**Lihat tabunganmu tumbuh, satu setoran setiap kali.**

Tumbuh adalah aplikasi keuangan open source yang mengubah setiap target tabungan menjadi tanaman. Target yang baru dimulai tampak sebagai benih, lalu tumbuh menjadi tunas, tanaman muda, tanaman lebat, kuncup, dan akhirnya siap panen ketika target tercapai.

Aplikasi ini local-first: tidak ada akun, tidak ada backend, dan data keuangan tetap berada di browser pengguna.

## Fitur

- Taman tabungan dengan tanaman SVG prosedural untuk setiap target
- Tambah, edit, arsipkan, dan hapus target tabungan
- Setor (“siram”) dan tarik tabungan dengan tanggal serta catatan
- Estimasi tanggal panen dan kebutuhan setoran per hari/minggu
- Dompet, pemasukan, pengeluaran, kategori, anggaran, dan tagihan terjadwal
- Grafik pertumbuhan tabungan, setoran mingguan, arus kas, dan kategori pengeluaran
- Kalender/heatmap setoran 12 minggu
- Backup dan impor JSON dengan validasi
- Ekspor transaksi CSV
- PWA yang dapat dipasang dan dipakai offline setelah kunjungan pertama
- Desain bersih tanpa emoji dekoratif

## Menjalankan secara lokal

Prasyarat: Node.js 20 atau lebih baru.

```bash
npm install
npm run dev
```

Buka alamat lokal yang ditampilkan Vite.

## Perintah

```bash
npm run test       # menjalankan unit test
npm run typecheck  # memeriksa TypeScript
npm run build      # membuat build produksi di dist/
npm run preview    # melihat build produksi secara lokal
```

## Struktur proyek

```text
src/
  App.tsx              Antarmuka dan alur aplikasi
  domain.ts            Model data, perhitungan, validasi impor, data contoh
  domain.test.ts       Unit test domain
  components/
    Plant.tsx          Tanaman SVG prosedural
    Charts.tsx         Grafik garis, batang, dan kategori
public/
  manifest.webmanifest Konfigurasi PWA
  sw.js                Service worker offline
```

## Privasi

Data disimpan di `localStorage` browser pada perangkat pengguna. Tumbuh tidak mengirim data keuangan ke server. Gunakan fitur ekspor JSON untuk membuat backup sebelum mengganti perangkat atau membersihkan data browser.

## Roadmap

- [ ] Pengingat menyiram terjadwal
- [ ] Koleksi tanaman yang sudah dipanen
- [ ] Impor CSV dari bank/e-wallet
- [ ] Mode gelap
- [ ] Sinkronisasi opsional terenkripsi
- [ ] Paket Android melalui Capacitor atau TWA

## Kontribusi

Kontribusi sangat diterima. Baca [CONTRIBUTING.md](CONTRIBUTING.md) sebelum membuka pull request.

## Lisensi

MIT. Lihat [LICENSE](LICENSE).
