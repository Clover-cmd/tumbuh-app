# Berkontribusi ke Tumbuh

Terima kasih sudah ingin membantu Tumbuh berkembang.

## Memulai

1. Fork repository ini.
2. Clone fork kamu.
3. Jalankan `npm install`.
4. Buat branch baru, misalnya `feat/pengingat-siram`.
5. Jalankan `npm run dev` untuk mengembangkan aplikasi.

## Sebelum membuka pull request

Jalankan semua pemeriksaan berikut:

```bash
npm run test
npm run typecheck
npm run build
```

## Prinsip desain dan produk

- Local-first dan privat: jangan menambahkan pengiriman data keuangan ke server tanpa diskusi terlebih dahulu.
- Bersih dan dewasa: hindari emoji dekoratif, karakter lucu, dan elemen visual yang tidak membantu pengguna memahami uangnya.
- Grafik harus berlabel dan bisa dibaca, bukan sekadar dekorasi.
- Setiap fitur keuangan baru perlu unit test untuk perhitungan intinya.
- Jaga aplikasi tetap ringan dan mudah dipasang sebagai PWA.

## Melaporkan bug

Sertakan langkah reproduksi, hasil yang diharapkan, hasil sebenarnya, browser, dan ukuran layar. Jangan sertakan data keuangan pribadi atau file backup asli.
