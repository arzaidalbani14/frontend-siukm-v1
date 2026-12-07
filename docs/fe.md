# Daftar Endpoint untuk Integrasi Front-end

Daftar ini merangkum seluruh endpoint yang sudah dibuat dan diuji (50 endpoint, 8 modul), lengkap dengan contoh request dan respons dalam JSON mentah. Contoh respons diambil dari spesifikasi rinci di [spec-api-umum.md](spec-api-umum.md) dan folder `spec-api-admin/`, `spec-api-bendahara/`, `spec-api-anggota/`. Jika dokumen ini berbeda dengan kode atau spesifikasi rinci, kode yang benar.

Semua path relatif terhadap `/api/v1` (dev: `http://localhost:3000/api/v1`).

Singkatan hak akses: **A** = Admin/Pengurus, **B** = Bendahara, **G** = Anggota (hanya yang berstatus `AKTIF` kecuali dinyatakan lain).

Cara membaca contoh:
- **Request** untuk `POST`/`PUT` adalah body JSON. Untuk `GET`, request ditulis sebagai objek parameter query (kirim sebagai `?kunci=nilai`).
- **Respons** hanya menampilkan satu atau dua item pada daftar.
- Nilai ID, nama, dan angka hanyalah contoh.

## Daftar isi

1. [Konvensi umum](#0-konvensi-umum)
2. [Umum dan Autentikasi](#1-umum-dan-autentikasi)
3. [Anggota dan Profil](#2-anggota-dan-profil)
4. [Pengguna dan Peran](#3-pengguna-dan-peran)
5. [Kegiatan](#4-kegiatan)
6. [Pengumuman](#5-pengumuman)
7. [Presensi dan Rekap](#6-presensi-dan-rekap)
8. [Iuran](#7-iuran)
9. [Laporan, Dashboard, dan Ekspor](#8-laporan-dashboard-dan-ekspor)
10. [Menu per peran](#9-menu-per-peran)
11. [Belum ada di API](#10-belum-ada-di-api)
12. [Page yang akan dibuat](#11-page-yang-akan-dibuat)
13. [Pemetaan page ke endpoint](#12-pemetaan-page-ke-endpoint)
14. [Status implementasi front-end: yang belum ada](#13-status-implementasi-front-end-yang-belum-ada)

---

## 0. Konvensi umum

- **Autentikasi:** header `Authorization: Bearer <token>`. Hanya `GET /health`, `POST /auth/register`, dan `POST /auth/login` yang publik.
- **Sliding expiration:** bila respons membawa header `X-Token-Baru`, ganti token yang tersimpan dengan nilainya. Token berlaku 1 jam.
- **ID:** string UUID 36 karakter. Jangan diparse sebagai angka.
- **Uang:** string dua desimal, mis. `"20000.00"`. Jangan diubah ke float. Format `Rp` hanya saat tampil.
- **Tanggal:** `DATE` berformat `YYYY-MM-DD`. Waktu berformat ISO 8601 UTC; tampilkan dalam WIB (`DD/MM/YYYY`). Saat kirim boleh pakai offset, mis. `2026-11-14T19:00:00+07:00`.
- **Nama field:** `snake_case`, sama dengan kolom database.
- **Paginasi:** `?page=1&limit=20` (limit maksimal 100).
- **Berkas:** ekspor dan bukti pembayaran mengembalikan biner, bukan JSON. Unduh dengan `fetch` sebagai blob (butuh token), bukan `<a href>` atau `<img src>`.
- **Konfirmasi:** hapus (anggota, kegiatan, pengumuman draf, periode) dan terbitkan pengumuman wajib dialog konfirmasi di front-end.
- **Kode status:** 200/201 sukses; 400 validasi; 401 belum login atau token tidak valid (arahkan ke login); 403 tidak berhak; 404 tidak ada; 409 duplikat atau data masih dipakai; 413 body JSON lebih dari 100 KB; 422 aturan bisnis (tampilkan `pesan` apa adanya); 429 terlalu banyak percobaan; 500 galat server.

Bentuk respons sukses tanpa paginasi:

```json
{ "sukses": true, "data": {} }
```

Bentuk respons sukses berpaginasi:

```json
{
  "sukses": true,
  "data": [],
  "meta": { "page": 1, "limit": 20, "total": 86, "total_halaman": 5 }
}
```

Bentuk respons galat validasi (400). `galat[]` hanya ada pada 400; tampilkan tiap `pesan` di dekat `field`-nya:

```json
{
  "sukses": false,
  "pesan": "Data yang dikirim tidak valid.",
  "galat": [
    { "field": "email", "pesan": "Format email tidak valid. Contoh: nama@domain.com" }
  ]
}
```

Bentuk respons galat lain (401, 403, 404, 409, 422, 429, 500):

```json
{ "sukses": false, "pesan": "Data tidak ditemukan." }
```

---

## 1. Umum dan Autentikasi

### `GET` `/health`

Cek server hidup. Publik.

Request: tanpa parameter.

Respons 200:

```json
{ "sukses": true, "data": { "status": "ok" } }
```

### `POST` `/auth/register`

Registrasi mandiri (KF-02). Publik, dibatasi 10 per jam per IP. Selalu peran Anggota dan langsung `AKTIF`. Tidak mengembalikan token; arahkan ke login.

Request:

```json
{
  "nama": "Indra",
  "email": "indra@contoh.ac.id",
  "kata_sandi": "KataSandi123",
  "no_kontak": "081234567890"
}
```

`no_kontak` opsional (8-20 karakter angka, spasi, `+`, `-`). `nama` 2-150 karakter, `kata_sandi` 8-72 karakter.

Respons 201:

```json
{
  "sukses": true,
  "data": {
    "id_pengguna": "090a3692-cccd-557d-a83e-7fe3bca11cc9",
    "nama": "Indra",
    "email": "indra@contoh.ac.id",
    "no_kontak": "081234567890",
    "peran": "Anggota",
    "id_anggota": "2cd1b5b5-485a-5f58-9f8d-38a7833dacfc",
    "status_keanggotaan": "AKTIF",
    "hak_akses": [
      "ANGGOTA_PROFIL", "DASHBOARD", "IURAN_PRIBADI",
      "KEGIATAN_LIHAT", "PENGUMUMAN_LIHAT", "PRESENSI_MANDIRI"
    ]
  }
}
```

Galat: 409 `Email sudah terdaftar.`; 422 `Data peran belum tersedia. Hubungi pengurus.`; 429.

### `POST` `/auth/login`

Masuk (KF-01). Publik, dibatasi 10 per 15 menit per IP.

Request:

```json
{ "email": "siti@contoh.ac.id", "kata_sandi": "KataSandi123" }
```

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9....",
    "tipe": "Bearer",
    "berlaku": "1h",
    "pengguna": {
      "id_pengguna": "090a3692-cccd-557d-a83e-7fe3bca11cc9",
      "nama": "Siti",
      "email": "siti@contoh.ac.id",
      "no_kontak": "081234567890",
      "peran": "Anggota",
      "id_anggota": "2cd1b5b5-485a-5f58-9f8d-38a7833dacfc",
      "status_keanggotaan": "AKTIF",
      "hak_akses": [
        "ANGGOTA_PROFIL", "DASHBOARD", "IURAN_PRIBADI",
        "KEGIATAN_LIHAT", "PENGUMUMAN_LIHAT", "PRESENSI_MANDIRI"
      ]
    }
  }
}
```

Galat: 401 `Gagal masuk. Periksa kembali data yang Anda masukkan.` (sama untuk email salah dan sandi salah); 403 `Akun Anda tidak aktif. Silakan hubungi pengurus.`; 429.

### `POST` `/auth/logout`

Keluar (KF-01). Login. Stateless; klien tetap harus membuang token sendiri.

Request: tanpa body.

Respons 200:

```json
{ "sukses": true, "data": { "pesan": "Anda telah keluar." } }
```

### `GET` `/auth/me`

Data diri dan `hak_akses[]` (KF-01, 15). Login, semua peran. Dipakai untuk memulihkan sesi dan menyaring menu. Untuk Admin dan Bendahara, `id_anggota` dan `status_keanggotaan` bernilai `null`.

Request: tanpa parameter.

Respons 200 (contoh Admin):

```json
{
  "sukses": true,
  "data": {
    "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412",
    "nama": "Ketua UKM",
    "email": "ketua@contoh.ac.id",
    "no_kontak": null,
    "peran": "Admin/Pengurus",
    "id_anggota": null,
    "status_keanggotaan": null,
    "hak_akses": [
      "ANGGOTA_KELOLA", "DASHBOARD", "KEGIATAN_KELOLA", "KEGIATAN_LIHAT",
      "LAPORAN_PRESENSI", "PENGUMUMAN_KELOLA", "PENGUMUMAN_LIHAT",
      "PRESENSI_KELOLA", "ROLE_KELOLA"
    ]
  }
}
```

---

## 2. Anggota dan Profil

### Kelola anggota (sisi pengurus)

### `GET` `/anggota`

Daftar anggota berpaginasi (KF-03.1, 03.2). Hak akses: A, B (baca saja). Tanpa alamat.

Request (query):

```json
{ "q": "budi", "status": "AKTIF", "page": 1, "limit": 20 }
```

`q` mencari pada nama, email, dan nomor anggota. `status` bernilai `AKTIF` atau `NONAKTIF`.

Respons 200:

```json
{
  "sukses": true,
  "data": [
    {
      "id_anggota": "9ade72a1-82cc-5305-902f-86ffd4b528bb",
      "id_pengguna": "0052ba03-705c-5e33-9085-849d65e0b58a",
      "nomor_anggota": "UKM-2026-001",
      "nama": "Budi Santoso",
      "email": "budi@contoh.ac.id",
      "no_kontak": "081234567890",
      "status_keanggotaan": "AKTIF",
      "status_akun": "AKTIF",
      "tanggal_bergabung": "2026-08-15"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "total_halaman": 1 }
}
```

### `POST` `/anggota`

Tambah anggota (KF-02.5). Hak akses: A. Admin menetapkan kata sandi awal.

Request:

```json
{
  "nama": "Citra Lestari",
  "email": "citra@contoh.ac.id",
  "kata_sandi": "SandiAwal123",
  "no_kontak": "085512345678",
  "nomor_anggota": "UKM-2026-002",
  "alamat": "Jl. Rawamangun No. 5, Jakarta Timur",
  "tanggal_bergabung": "2026-11-01",
  "status_keanggotaan": "AKTIF"
}
```

Wajib: `nama`, `email`, `kata_sandi`. Sisanya opsional.

Respons 201:

```json
{
  "sukses": true,
  "data": {
    "id_anggota": "2cd1b5b5-485a-5f58-9f8d-38a7833dacfc",
    "id_pengguna": "595e5077-b22c-52de-9b3b-7053940a7c5a",
    "nomor_anggota": "UKM-2026-002",
    "nama": "Citra Lestari",
    "email": "citra@contoh.ac.id",
    "no_kontak": "085512345678",
    "alamat": "Jl. Rawamangun No. 5, Jakarta Timur",
    "tanggal_bergabung": "2026-11-01",
    "status_keanggotaan": "AKTIF",
    "status_akun": "AKTIF",
    "tanggal_daftar": "2026-11-25T03:10:00.000Z"
  }
}
```

Galat: 409 `Email sudah terdaftar.` atau `Nomor anggota sudah dipakai.`

### `GET` `/anggota/:id`

Detail anggota (KF-03.1). Hak akses: A. `:id` adalah `id_anggota`.

Request: tanpa parameter.

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "id_anggota": "2cd1b5b5-485a-5f58-9f8d-38a7833dacfc",
    "id_pengguna": "595e5077-b22c-52de-9b3b-7053940a7c5a",
    "nomor_anggota": "UKM-2026-002",
    "nama": "Citra Lestari",
    "email": "citra@contoh.ac.id",
    "no_kontak": "085512345678",
    "alamat": "Jl. Rawamangun No. 5, Jakarta Timur",
    "tanggal_bergabung": "2026-11-01",
    "status_keanggotaan": "AKTIF",
    "status_akun": "AKTIF",
    "tanggal_daftar": "2026-11-25T03:10:00.000Z"
  }
}
```

### `PUT` `/anggota/:id`

Ubah data anggota (KF-03.1). Hak akses: A. Semua field opsional, minimal satu. `null` mengosongkan field yang boleh kosong.

Request:

```json
{ "no_kontak": "081300000000", "status_keanggotaan": "NONAKTIF" }
```

Field yang boleh dikirim: `nama`, `email`, `no_kontak`, `alamat`, `nomor_anggota`, `tanggal_bergabung`, `status_keanggotaan`, `status_akun`.

Respons 200: detail anggota terbaru.

```json
{
  "sukses": true,
  "data": {
    "id_anggota": "2cd1b5b5-485a-5f58-9f8d-38a7833dacfc",
    "id_pengguna": "595e5077-b22c-52de-9b3b-7053940a7c5a",
    "nomor_anggota": "UKM-2026-002",
    "nama": "Citra Lestari",
    "email": "citra@contoh.ac.id",
    "no_kontak": "081300000000",
    "alamat": "Jl. Rawamangun No. 5, Jakarta Timur",
    "tanggal_bergabung": "2026-11-01",
    "status_keanggotaan": "NONAKTIF",
    "status_akun": "AKTIF",
    "tanggal_daftar": "2026-11-25T03:10:00.000Z"
  }
}
```

Galat: 409 email atau nomor anggota bentrok; 422 `Anda tidak dapat menonaktifkan akun Anda sendiri.`

### `DELETE` `/anggota/:id`

Hapus anggota beserta akunnya (KF-03.1). Hak akses: A. Wajib konfirmasi di front-end.

Request: tanpa body.

Respons 200:

```json
{ "sukses": true, "data": { "pesan": "Anggota berhasil dihapus." } }
```

Galat: 409 `Anggota tidak dapat dihapus karena sudah memiliki data presensi atau tagihan. Nonaktifkan anggota sebagai gantinya.`; 422 `Anda tidak dapat menghapus akun Anda sendiri.` atau `Akun ini memiliki peran pengurus. Ubah perannya terlebih dahulu.`

Catatan:
- `status_keanggotaan = NONAKTIF`: kehilangan fitur anggota tetapi masih bisa login.
- `status_akun = NONAKTIF`: tidak bisa login, token lama langsung ditolak (401).

### Profil sendiri

### `GET` `/profil`

Profil sendiri (KF-03.3). Hak akses: G. Anggota `NONAKTIF` tetap boleh membaca. Admin dan Bendahara menerima 403 (mereka memakai `GET /auth/me`).

Request: tanpa parameter.

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "id_anggota": "9ade72a1-82cc-5305-902f-86ffd4b528bb",
    "id_pengguna": "0052ba03-705c-5e33-9085-849d65e0b58a",
    "nomor_anggota": "UKM-2026-001",
    "nama": "Budi Santoso",
    "email": "budi@contoh.ac.id",
    "no_kontak": "081234567890",
    "alamat": "Jl. Rawamangun No. 12, Jakarta Timur",
    "tanggal_bergabung": "2026-08-15",
    "status_keanggotaan": "AKTIF",
    "tanggal_daftar": "2026-08-15T02:30:00.000Z"
  }
}
```

### `PUT` `/profil`

Ubah profil sendiri (KF-03.3). Hak akses: G dengan keanggotaan `AKTIF`. Hanya `nama`, `no_kontak`, `alamat` yang bisa diubah; field lain dibuang server. Minimal satu field.

Request:

```json
{ "no_kontak": "081399998888", "alamat": "Jl. Pemuda No. 3, Jakarta Timur" }
```

Respons 200: profil terbaru.

```json
{
  "sukses": true,
  "data": {
    "id_anggota": "9ade72a1-82cc-5305-902f-86ffd4b528bb",
    "id_pengguna": "0052ba03-705c-5e33-9085-849d65e0b58a",
    "nomor_anggota": "UKM-2026-001",
    "nama": "Budi Santoso",
    "email": "budi@contoh.ac.id",
    "no_kontak": "081399998888",
    "alamat": "Jl. Pemuda No. 3, Jakarta Timur",
    "tanggal_bergabung": "2026-08-15",
    "status_keanggotaan": "AKTIF",
    "tanggal_daftar": "2026-08-15T02:30:00.000Z"
  }
}
```

Galat: 403 `Keanggotaan Anda tidak aktif. Silakan hubungi pengurus.`

---

## 3. Pengguna dan Peran

Semua endpoint modul ini hanya untuk A (`ROLE_KELOLA`).

### `GET` `/pengguna`

Daftar semua pengguna, termasuk Admin dan Bendahara yang tidak muncul di `/anggota` (KF-15.1).

Request (query):

```json
{ "q": "ketua", "peran": "Admin/Pengurus", "page": 1, "limit": 20 }
```

`peran` bernilai `Admin/Pengurus`, `Bendahara`, atau `Anggota`.

Respons 200:

```json
{
  "sukses": true,
  "data": [
    {
      "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412",
      "nama": "Ketua UKM",
      "email": "ketua@contoh.ac.id",
      "peran": "Admin/Pengurus",
      "status_akun": "AKTIF"
    },
    {
      "id_pengguna": "a78405cf-0ee0-576d-b5bf-18c35d40087f",
      "nama": "Bendahara UKM",
      "email": "bendahara@contoh.ac.id",
      "peran": "Bendahara",
      "status_akun": "AKTIF"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 2, "total_halaman": 1 }
}
```

### `GET` `/pengguna/:id/peran`

Peran dan hak akses satu pengguna, ditambah `peran_tersedia[]` untuk mengisi pilihan (KF-15.1). `:id` adalah `id_pengguna`.

Request: tanpa parameter.

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "id_pengguna": "0052ba03-705c-5e33-9085-849d65e0b58a",
    "nama": "Budi Santoso",
    "peran": { "id_peran": "b2302d66-e6c0-5d21-8c00-96991a0767f8", "nama_peran": "Anggota" },
    "hak_akses": [
      "ANGGOTA_PROFIL", "DASHBOARD", "IURAN_PRIBADI",
      "KEGIATAN_LIHAT", "PENGUMUMAN_LIHAT", "PRESENSI_MANDIRI"
    ],
    "peran_tersedia": [
      { "id_peran": "b60c4abd-5820-5092-bf33-9f397528695d", "nama_peran": "Admin/Pengurus" },
      { "id_peran": "0aad3fa5-6da0-56d6-8b24-65e67de7a417", "nama_peran": "Bendahara" },
      { "id_peran": "b2302d66-e6c0-5d21-8c00-96991a0767f8", "nama_peran": "Anggota" }
    ]
  }
}
```

### `PUT` `/pengguna/:id/peran`

Ubah peran (KF-15.1). Berlaku langsung pada request berikutnya.

Request:

```json
{ "id_peran": "0aad3fa5-6da0-56d6-8b24-65e67de7a417" }
```

Respons 200: bentuk sama dengan `GET /pengguna/:id/peran`, dengan peran terbaru.

```json
{
  "sukses": true,
  "data": {
    "id_pengguna": "0052ba03-705c-5e33-9085-849d65e0b58a",
    "nama": "Budi Santoso",
    "peran": { "id_peran": "0aad3fa5-6da0-56d6-8b24-65e67de7a417", "nama_peran": "Bendahara" },
    "hak_akses": [
      "ANGGOTA_LIHAT", "DASHBOARD", "IURAN_KELOLA", "LAPORAN_KEUANGAN"
    ],
    "peran_tersedia": [
      { "id_peran": "b60c4abd-5820-5092-bf33-9f397528695d", "nama_peran": "Admin/Pengurus" },
      { "id_peran": "0aad3fa5-6da0-56d6-8b24-65e67de7a417", "nama_peran": "Bendahara" },
      { "id_peran": "b2302d66-e6c0-5d21-8c00-96991a0767f8", "nama_peran": "Anggota" }
    ]
  }
}
```

Galat: 422 `Peran tidak ditemukan.` atau `Tidak dapat mengubah peran satu-satunya Admin/Pengurus.`

---

## 4. Kegiatan

### `GET` `/kegiatan`

Daftar kegiatan (KF-04.2, 04.3). Hak akses: A, G.

Request (query):

```json
{
  "status": "BERLANGSUNG",
  "dari": "2026-11-01",
  "sampai": "2026-11-30",
  "q": "latihan",
  "urut": "terbaru",
  "page": 1,
  "limit": 20
}
```

`dari` dan `sampai` memfilter menurut `tanggal_mulai` (tanggal WIB). `urut` bernilai `terbaru` atau `terlama`.

Respons 200 untuk Admin:

```json
{
  "sukses": true,
  "data": [
    {
      "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5",
      "nama_kegiatan": "Latihan Rutin Mingguan",
      "tanggal_mulai": "2026-11-04T09:00:00.000Z",
      "tanggal_selesai": "2026-11-04T11:00:00.000Z",
      "lokasi": "Lapangan Kampus A",
      "status_kegiatan": "BERLANGSUNG",
      "sesi_presensi_dibuka": true,
      "dibuat_oleh": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" }
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "total_halaman": 1 }
}
```

Respons 200 untuk Anggota (ada `sudah_presensi`, tanpa `dibuat_oleh`):

```json
{
  "sukses": true,
  "data": [
    {
      "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5",
      "nama_kegiatan": "Latihan Rutin Mingguan",
      "tanggal_mulai": "2026-11-04T09:00:00.000Z",
      "tanggal_selesai": "2026-11-04T11:00:00.000Z",
      "lokasi": "Lapangan Kampus A",
      "status_kegiatan": "BERLANGSUNG",
      "sesi_presensi_dibuka": true,
      "sudah_presensi": false
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "total_halaman": 1 }
}
```

### `GET` `/kegiatan/:id`

Detail kegiatan (KF-04.3). Hak akses: A, G. Bendahara menerima 403.

Request: tanpa parameter.

Respons 200 untuk Admin:

```json
{
  "sukses": true,
  "data": {
    "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5",
    "nama_kegiatan": "Latihan Rutin Mingguan",
    "deskripsi": "Latihan dasar dan evaluasi pekanan.",
    "tanggal_mulai": "2026-11-04T09:00:00.000Z",
    "tanggal_selesai": "2026-11-04T11:00:00.000Z",
    "lokasi": "Lapangan Kampus A",
    "status_kegiatan": "BERLANGSUNG",
    "sesi_presensi_dibuka": true,
    "dibuat_oleh": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" }
  }
}
```

Respons 200 untuk Anggota (ada `presensi_saya`; bila belum presensi isinya `{ "tercatat": false }`):

```json
{
  "sukses": true,
  "data": {
    "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5",
    "nama_kegiatan": "Latihan Rutin Mingguan",
    "deskripsi": "Latihan dasar dan evaluasi pekanan.",
    "tanggal_mulai": "2026-11-04T09:00:00.000Z",
    "tanggal_selesai": "2026-11-04T11:00:00.000Z",
    "lokasi": "Lapangan Kampus A",
    "status_kegiatan": "BERLANGSUNG",
    "sesi_presensi_dibuka": true,
    "presensi_saya": {
      "tercatat": true,
      "status_kehadiran": "HADIR",
      "metode_presensi": "MANDIRI",
      "waktu_presensi": "2026-11-04T09:05:00.000Z"
    }
  }
}
```

Tombol check-in aktif bila `sesi_presensi_dibuka` bernilai `true` dan `presensi_saya.tercatat` bernilai `false`.

### `POST` `/kegiatan`

Buat kegiatan (KF-04.1). Hak akses: A.

Request:

```json
{
  "nama_kegiatan": "Rapat Pengurus Bulanan",
  "deskripsi": "Evaluasi program dan rencana bulan depan.",
  "tanggal_mulai": "2026-11-14T19:00:00+07:00",
  "tanggal_selesai": "2026-11-14T21:00:00+07:00",
  "lokasi": "Ruang Sekretariat",
  "status_kegiatan": "TERJADWAL"
}
```

Wajib: `nama_kegiatan` (3-200), `tanggal_mulai`, `tanggal_selesai` (tidak boleh sebelum mulai). `status_kegiatan` bernilai `TERJADWAL` (default), `BERLANGSUNG`, `SELESAI`, atau `DIBATALKAN`.

Respons 201:

```json
{
  "sukses": true,
  "data": {
    "id_kegiatan": "2e98975b-730e-5bf6-8034-1bfa24737b9b",
    "nama_kegiatan": "Rapat Pengurus Bulanan",
    "deskripsi": "Evaluasi program dan rencana bulan depan.",
    "tanggal_mulai": "2026-11-14T12:00:00.000Z",
    "tanggal_selesai": "2026-11-14T14:00:00.000Z",
    "lokasi": "Ruang Sekretariat",
    "status_kegiatan": "TERJADWAL",
    "sesi_presensi_dibuka": false,
    "dibuat_oleh": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" }
  }
}
```

### `PUT` `/kegiatan/:id`

Ubah kegiatan (KF-04.1). Hak akses: A. Semua field opsional, minimal satu. Dipakai juga untuk mengganti `status_kegiatan`.

Request:

```json
{ "status_kegiatan": "DIBATALKAN" }
```

Respons 200: detail kegiatan terbaru.

```json
{
  "sukses": true,
  "data": {
    "id_kegiatan": "2e98975b-730e-5bf6-8034-1bfa24737b9b",
    "nama_kegiatan": "Rapat Pengurus Bulanan",
    "deskripsi": "Evaluasi program dan rencana bulan depan.",
    "tanggal_mulai": "2026-11-14T12:00:00.000Z",
    "tanggal_selesai": "2026-11-14T14:00:00.000Z",
    "lokasi": "Ruang Sekretariat",
    "status_kegiatan": "DIBATALKAN",
    "sesi_presensi_dibuka": false,
    "dibuat_oleh": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" }
  }
}
```

### `DELETE` `/kegiatan/:id`

Hapus kegiatan (KF-04.1). Hak akses: A. Wajib konfirmasi di front-end.

Request: tanpa body.

Respons 200:

```json
{ "sukses": true, "data": { "pesan": "Kegiatan berhasil dihapus." } }
```

Galat: 409 `Kegiatan tidak dapat dihapus karena sudah memiliki data presensi. Ubah statusnya menjadi DIBATALKAN sebagai gantinya.`

---

## 5. Pengumuman

### `GET` `/pengumuman`

Daftar pengumuman (KF-05.2). Hak akses: A, G. Admin melihat draf dan terbit; Anggota hanya terbit. `isi` pada daftar dipotong 200 karakter.

Request (query):

```json
{ "status": "TERBIT", "id_kegiatan": "2e98975b-730e-5bf6-8034-1bfa24737b9b", "page": 1, "limit": 20 }
```

`status` bernilai `DRAF` atau `TERBIT`. Untuk Anggota, `DRAF` menghasilkan daftar kosong.

Respons 200 untuk Admin:

```json
{
  "sukses": true,
  "data": [
    {
      "id_pengumuman": "b3ae3f1d-bede-594f-a797-5c20272ff707",
      "judul": "Pendaftaran Pelatihan Dasar Dibuka",
      "isi": "Pendaftaran pelatihan dasar dibuka mulai 2 November...",
      "id_kegiatan": null,
      "penulis": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" },
      "tanggal_terbit": "2026-11-02T01:00:00.000Z",
      "status": "TERBIT"
    },
    {
      "id_pengumuman": "d61e23ba-4640-5c3d-8c6e-dbcab695ff60",
      "judul": "Jadwal Bakti Sosial",
      "isi": "Draf jadwal bakti sosial...",
      "id_kegiatan": "2e98975b-730e-5bf6-8034-1bfa24737b9b",
      "penulis": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" },
      "tanggal_terbit": null,
      "status": "DRAF"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 2, "total_halaman": 1 }
}
```

Respons 200 untuk Anggota (tanpa `penulis` dan `status`):

```json
{
  "sukses": true,
  "data": [
    {
      "id_pengumuman": "b3ae3f1d-bede-594f-a797-5c20272ff707",
      "judul": "Pendaftaran Pelatihan Dasar Dibuka",
      "isi": "Pendaftaran pelatihan dasar dibuka mulai 2 November...",
      "id_kegiatan": null,
      "tanggal_terbit": "2026-11-02T01:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "total_halaman": 1 }
}
```

### `GET` `/pengumuman/:id`

Isi lengkap satu pengumuman (KF-05.2). Hak akses: A, G. Anggota yang meminta draf menerima 404.

Request: tanpa parameter.

Respons 200 untuk Admin:

```json
{
  "sukses": true,
  "data": {
    "id_pengumuman": "b3ae3f1d-bede-594f-a797-5c20272ff707",
    "judul": "Pendaftaran Pelatihan Dasar Dibuka",
    "isi": "Pendaftaran pelatihan dasar dibuka mulai 2 November sampai 10 November 2026 di sekretariat.",
    "id_kegiatan": null,
    "penulis": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" },
    "tanggal_terbit": "2026-11-02T01:00:00.000Z",
    "status": "TERBIT"
  }
}
```

Respons 200 untuk Anggota: sama tanpa `penulis` dan `status`.

### `POST` `/pengumuman`

Buat sebagai draf (KF-05.1). Hak akses: A.

Request:

```json
{
  "judul": "Jadwal Bakti Sosial",
  "isi": "Bakti sosial dilaksanakan 22 November di Kelurahan Rawamangun.",
  "id_kegiatan": "2e98975b-730e-5bf6-8034-1bfa24737b9b"
}
```

`judul` 3-200 karakter, `isi` wajib, `id_kegiatan` opsional.

Respons 201:

```json
{
  "sukses": true,
  "data": {
    "id_pengumuman": "d61e23ba-4640-5c3d-8c6e-dbcab695ff60",
    "judul": "Jadwal Bakti Sosial",
    "isi": "Bakti sosial dilaksanakan 22 November di Kelurahan Rawamangun.",
    "id_kegiatan": "2e98975b-730e-5bf6-8034-1bfa24737b9b",
    "penulis": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" },
    "tanggal_terbit": null,
    "status": "DRAF"
  }
}
```

Galat: 422 `Kegiatan tidak ditemukan.`

### `PUT` `/pengumuman/:id`

Ubah draf (KF-05.1). Hak akses: A. Semua field opsional, minimal satu; `id_kegiatan: null` melepas kaitan.

Request:

```json
{ "judul": "Jadwal Bakti Sosial (Revisi)", "id_kegiatan": null }
```

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "id_pengumuman": "d61e23ba-4640-5c3d-8c6e-dbcab695ff60",
    "judul": "Jadwal Bakti Sosial (Revisi)",
    "isi": "Bakti sosial dilaksanakan 22 November di Kelurahan Rawamangun.",
    "id_kegiatan": null,
    "penulis": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" },
    "tanggal_terbit": null,
    "status": "DRAF"
  }
}
```

Galat: 422 `Pengumuman yang sudah terbit tidak dapat diubah.`

### `DELETE` `/pengumuman/:id`

Hapus draf. Hak akses: A. Wajib konfirmasi di front-end.

Request: tanpa body.

Respons 200:

```json
{ "sukses": true, "data": { "pesan": "Pengumuman berhasil dihapus." } }
```

Galat: 422 `Pengumuman yang sudah terbit tidak dapat dihapus.`

### `POST` `/pengumuman/:id/terbitkan`

Terbitkan draf (KF-05.1). Hak akses: A. Wajib konfirmasi di front-end.

Request: tanpa body.

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "id_pengumuman": "d61e23ba-4640-5c3d-8c6e-dbcab695ff60",
    "judul": "Jadwal Bakti Sosial",
    "isi": "Bakti sosial dilaksanakan 22 November di Kelurahan Rawamangun.",
    "id_kegiatan": "2e98975b-730e-5bf6-8034-1bfa24737b9b",
    "penulis": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" },
    "tanggal_terbit": "2026-11-25T03:30:00.000Z",
    "status": "TERBIT"
  }
}
```

Galat: 422 `Pengumuman sudah terbit.`

---

## 6. Presensi dan Rekap

### `POST` `/kegiatan/:id/checkin`

Self check-in (KF-06.1, 06.3). Hak akses: G dengan keanggotaan `AKTIF`. `:id` adalah `id_kegiatan`. Server mencatat `HADIR`, `MANDIRI`, dan waktu sekarang; nilai apa pun di body diabaikan.

Request: tanpa body.

Respons 201:

```json
{
  "sukses": true,
  "data": {
    "id_presensi": "f73c771e-4b3d-5b59-9b8e-674b77739d8c",
    "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5",
    "status_kehadiran": "HADIR",
    "metode_presensi": "MANDIRI",
    "waktu_presensi": "2026-11-04T09:05:00.000Z"
  }
}
```

Galat: 403 `Keanggotaan Anda tidak aktif. Silakan hubungi pengurus.`; 409 `Presensi sudah tercatat.`; 422 `Sesi presensi belum dibuka atau telah berakhir.` Nonaktifkan tombol setelah sukses atau 409.

### `POST` `/kegiatan/:id/presensi`

Admin mencatat presensi satu anggota (KF-06.2). Hak akses: A. `:id` adalah `id_kegiatan`.

Request:

```json
{
  "id_anggota": "9ade72a1-82cc-5305-902f-86ffd4b528bb",
  "status_kehadiran": "IZIN",
  "waktu_presensi": "2026-11-04T17:15:00+07:00"
}
```

`status_kehadiran` bernilai `HADIR` (default), `IZIN`, `SAKIT`, atau `ALPA`. `status_kehadiran` dan `waktu_presensi` opsional; `waktu_presensi` wajib memuat zona waktu.

Respons 201:

```json
{
  "sukses": true,
  "data": {
    "id_presensi": "f73c771e-4b3d-5b59-9b8e-674b77739d8c",
    "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5",
    "id_anggota": "9ade72a1-82cc-5305-902f-86ffd4b528bb",
    "status_kehadiran": "IZIN",
    "metode_presensi": "MANUAL_ADMIN",
    "waktu_presensi": "2026-11-04T10:15:00.000Z",
    "dicatat_oleh": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" }
  }
}
```

Galat: 404 `Anggota tidak ditemukan.`; 409 `Presensi sudah tercatat.` (gunakan PUT); 422 `Presensi hanya dapat dicatat untuk anggota aktif.` atau `Presensi tidak dapat dicatat untuk kegiatan yang dibatalkan.`

### `PUT` `/kegiatan/:id/presensi`

Koreksi presensi yang sudah ada (KF-06.2). Hak akses: A.

Request:

```json
{ "id_anggota": "9ade72a1-82cc-5305-902f-86ffd4b528bb", "status_kehadiran": "HADIR" }
```

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "id_presensi": "f73c771e-4b3d-5b59-9b8e-674b77739d8c",
    "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5",
    "id_anggota": "9ade72a1-82cc-5305-902f-86ffd4b528bb",
    "status_kehadiran": "HADIR",
    "metode_presensi": "MANUAL_ADMIN",
    "waktu_presensi": "2026-11-04T10:15:00.000Z",
    "dicatat_oleh": { "id_pengguna": "0136369d-f625-5ac7-854d-f28a94c51412", "nama": "Ketua UKM" }
  }
}
```

Galat: 404 `Presensi belum tercatat. Gunakan pencatatan presensi baru.`

### `GET` `/rekap/kegiatan/:id`

Rekap satu kegiatan (KF-07.1, 07.2). Hak akses: A. `daftar` berisi semua anggota aktif tanpa paginasi; `presensi` bernilai `null` bila belum tercatat. Bisa dipakai untuk layar catat dan koreksi.

Request: tanpa parameter.

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "kegiatan": {
      "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5",
      "nama_kegiatan": "Latihan Rutin Mingguan",
      "tanggal_mulai": "2026-11-04T09:00:00.000Z"
    },
    "ringkasan": {
      "jumlah_hadir": 70,
      "jumlah_izin": 4,
      "jumlah_sakit": 2,
      "jumlah_alpa": 1,
      "total_anggota_aktif": 86,
      "persentase_kehadiran": 81.4
    },
    "daftar": [
      {
        "id_anggota": "9ade72a1-82cc-5305-902f-86ffd4b528bb",
        "nomor_anggota": "UKM-2026-001",
        "nama": "Budi Santoso",
        "presensi": {
          "id_presensi": "f73c771e-4b3d-5b59-9b8e-674b77739d8c",
          "status_kehadiran": "HADIR",
          "metode_presensi": "MANDIRI",
          "waktu_presensi": "2026-11-04T09:05:00.000Z",
          "dicatat_oleh": null
        }
      },
      {
        "id_anggota": "2cd1b5b5-485a-5f58-9f8d-38a7833dacfc",
        "nomor_anggota": "UKM-2026-002",
        "nama": "Citra Lestari",
        "presensi": null
      }
    ]
  }
}
```

### `GET` `/rekap/periode`

Rekap rentang tanggal (KF-07.2). Hak akses: A. Kegiatan `DIBATALKAN` tidak dihitung.

Request (query, keduanya wajib):

```json
{ "awal": "2026-11-01", "akhir": "2026-11-30" }
```

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "periode": { "awal": "2026-11-01", "akhir": "2026-11-30" },
    "ringkasan": {
      "jumlah_kegiatan": 3,
      "rata_rata_persentase_kehadiran": 79.2
    },
    "kegiatan": [
      {
        "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5",
        "nama_kegiatan": "Latihan Rutin Mingguan",
        "tanggal_mulai": "2026-11-04T09:00:00.000Z",
        "jumlah_hadir": 70,
        "jumlah_izin": 4,
        "jumlah_sakit": 2,
        "jumlah_alpa": 1,
        "persentase_kehadiran": 81.4
      }
    ]
  }
}
```

Bila tidak ada kegiatan: `jumlah_kegiatan` bernilai `0`, `rata_rata_persentase_kehadiran` bernilai `null`, `kegiatan` bernilai `[]`.

---

## 7. Iuran

Semua endpoint kategori, periode, tagihan, dan riwayat transaksi memakai hak akses B (`IURAN_KELOLA`) kecuali dinyatakan lain.

### 7.1 Kategori iuran

### `GET` `/kategori-iuran`

Daftar kategori (KF-08.1).

Request (query):

```json
{ "aktif": true, "jenis": "BULANAN", "page": 1, "limit": 20 }
```

`jenis` bernilai `BULANAN`, `TAHUNAN`, atau `INSIDENTAL`.

Respons 200:

```json
{
  "sukses": true,
  "data": [
    {
      "id_kategori": "95f8ddf6-530b-548e-98d3-2f14324f09ac",
      "nama_kategori": "Iuran Bulanan",
      "jenis_iuran": "BULANAN",
      "nominal": "20000.00",
      "deskripsi": "Iuran kas rutin tiap bulan.",
      "status_aktif": true
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "total_halaman": 1 }
}
```

### `GET` `/kategori-iuran/:id`

Detail kategori (KF-08.1).

Request: tanpa parameter.

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "id_kategori": "95f8ddf6-530b-548e-98d3-2f14324f09ac",
    "nama_kategori": "Iuran Bulanan",
    "jenis_iuran": "BULANAN",
    "nominal": "20000.00",
    "deskripsi": "Iuran kas rutin tiap bulan.",
    "status_aktif": true
  }
}
```

### `POST` `/kategori-iuran`

Buat kategori (KF-08.1).

Request:

```json
{
  "nama_kategori": "Iuran Tahunan",
  "jenis_iuran": "TAHUNAN",
  "nominal": "150000.00",
  "deskripsi": "Iuran tahunan anggota."
}
```

Wajib: `nama_kategori` (2-100, unik), `nominal` (string atau number, maks 2 desimal, tidak negatif, tanpa pemisah ribuan). `jenis_iuran` default `BULANAN`.

Respons 201:

```json
{
  "sukses": true,
  "data": {
    "id_kategori": "c1d4a9a2-2d6b-5f3e-9a41-7b0c0f6f2e11",
    "nama_kategori": "Iuran Tahunan",
    "jenis_iuran": "TAHUNAN",
    "nominal": "150000.00",
    "deskripsi": "Iuran tahunan anggota.",
    "status_aktif": true
  }
}
```

Galat: 409 `Nama kategori sudah dipakai.`

### `PUT` `/kategori-iuran/:id`

Ubah kategori (KF-08.1). Semua field opsional, minimal satu. Juga jalur untuk menonaktifkan atau mengaktifkan lewat `status_aktif`. Tidak ada DELETE kategori. Mengubah `nominal` tidak mengubah tagihan yang sudah dibuat.

Request:

```json
{ "status_aktif": false }
```

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "id_kategori": "95f8ddf6-530b-548e-98d3-2f14324f09ac",
    "nama_kategori": "Iuran Bulanan",
    "jenis_iuran": "BULANAN",
    "nominal": "20000.00",
    "deskripsi": "Iuran kas rutin tiap bulan.",
    "status_aktif": false
  }
}
```

### 7.2 Periode iuran

### `GET` `/periode-iuran`

Daftar periode (KF-08.2), urut `tanggal_mulai` menurun.

Request (query):

```json
{ "tahun": 2026, "page": 1, "limit": 20 }
```

Respons 200:

```json
{
  "sukses": true,
  "data": [
    {
      "id_periode": "07e4f11d-dc98-52ce-ba85-f6792cce7a8e",
      "nama_periode": "November 2026",
      "tanggal_mulai": "2026-11-01",
      "tanggal_jatuh_tempo": "2026-11-10"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "total_halaman": 1 }
}
```

### `GET` `/periode-iuran/:id`

Detail periode (KF-08.2).

Request: tanpa parameter.

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "id_periode": "07e4f11d-dc98-52ce-ba85-f6792cce7a8e",
    "nama_periode": "November 2026",
    "tanggal_mulai": "2026-11-01",
    "tanggal_jatuh_tempo": "2026-11-10"
  }
}
```

### `POST` `/periode-iuran`

Buat periode (KF-08.2).

Request:

```json
{
  "nama_periode": "Desember 2026",
  "tanggal_mulai": "2026-12-01",
  "tanggal_jatuh_tempo": "2026-12-10"
}
```

`nama_periode` 2-100 karakter dan unik. `tanggal_jatuh_tempo` tidak boleh sebelum `tanggal_mulai`.

Respons 201:

```json
{
  "sukses": true,
  "data": {
    "id_periode": "5b9f0c2e-8a3d-5f6a-b1c7-2d4e6a8c0f13",
    "nama_periode": "Desember 2026",
    "tanggal_mulai": "2026-12-01",
    "tanggal_jatuh_tempo": "2026-12-10"
  }
}
```

Galat: 409 `Nama periode sudah dipakai.`

### `PUT` `/periode-iuran/:id`

Ubah periode (KF-08.2). Semua field opsional, minimal satu. Mengubah `tanggal_jatuh_tempo` langsung mempengaruhi status `MENUNGGAK` pada tagihan periode itu.

Request:

```json
{ "tanggal_jatuh_tempo": "2026-11-15" }
```

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "id_periode": "07e4f11d-dc98-52ce-ba85-f6792cce7a8e",
    "nama_periode": "November 2026",
    "tanggal_mulai": "2026-11-01",
    "tanggal_jatuh_tempo": "2026-11-15"
  }
}
```

### `DELETE` `/periode-iuran/:id`

Hapus periode (KF-08.2). Wajib konfirmasi di front-end.

Request: tanpa body.

Respons 200:

```json
{ "sukses": true, "data": { "pesan": "Periode berhasil dihapus." } }
```

Galat: 409 `Periode tidak dapat dihapus karena sudah memiliki tagihan.`

### 7.3 Tagihan

### `POST` `/tagihan`

Generate tagihan untuk semua anggota aktif pada satu periode dan satu kategori (KF-10). Aman diulang; yang sudah ada dilewati.

Request:

```json
{
  "id_periode": "07e4f11d-dc98-52ce-ba85-f6792cce7a8e",
  "id_kategori": "95f8ddf6-530b-548e-98d3-2f14324f09ac"
}
```

Respons 201:

```json
{
  "sukses": true,
  "data": {
    "id_periode": "07e4f11d-dc98-52ce-ba85-f6792cce7a8e",
    "id_kategori": "95f8ddf6-530b-548e-98d3-2f14324f09ac",
    "jumlah_tagihan_per_anggota": "20000.00",
    "tagihan_dibuat": 84,
    "tagihan_dilewati": 2
  }
}
```

Galat: 404 `Periode tidak ditemukan.` atau `Kategori tidak ditemukan.`; 422 `Kategori iuran tidak aktif.` atau `Tidak ada anggota aktif untuk ditagih.`

### `GET` `/tagihan/status`

Daftar tagihan beserta status real-time `BELUM_BAYAR`, `SEBAGIAN`, `LUNAS`, `MENUNGGAK` (KF-10.2). `meta.ringkasan` menjumlahkan seluruh hasil yang cocok dengan filter, bukan hanya halaman ini.

Request (query):

```json
{
  "id_periode": "07e4f11d-dc98-52ce-ba85-f6792cce7a8e",
  "id_kategori": "95f8ddf6-530b-548e-98d3-2f14324f09ac",
  "status": "MENUNGGAK",
  "q": "budi",
  "page": 1,
  "limit": 20
}
```

Respons 200:

```json
{
  "sukses": true,
  "data": [
    {
      "id_tagihan": "56541d5b-a3f7-51b2-bb6a-9e464d1b58e0",
      "id_anggota": "9ade72a1-82cc-5305-902f-86ffd4b528bb",
      "nama": "Budi Santoso",
      "nama_kategori": "Iuran Bulanan",
      "nama_periode": "November 2026",
      "tanggal_jatuh_tempo": "2026-11-10",
      "jumlah_tagihan": "20000.00",
      "total_dibayar": "5000.00",
      "sisa_tagihan": "15000.00",
      "status_pembayaran": "MENUNGGAK"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "total_halaman": 1,
    "ringkasan": {
      "total_tagihan": "20000.00",
      "total_dibayar": "5000.00",
      "total_sisa": "15000.00"
    }
  }
}
```

### 7.4 Transaksi pembayaran

### `POST` `/transaksi`

Catat pembayaran (KF-09.1, 09.2). Hak akses: B. Memakai `multipart/form-data`, bukan JSON.

Request (field form):

```json
{
  "id_tagihan": "56541d5b-a3f7-51b2-bb6a-9e464d1b58e0",
  "jumlah_bayar": "5000.00",
  "tanggal_bayar": "2026-11-05",
  "metode_bayar": "Transfer",
  "bukti": "(berkas JPG, PNG, atau PDF, maksimal 5 MB)"
}
```

Wajib: `id_tagihan`, `jumlah_bayar` (lebih dari 0, maks 2 desimal, tanpa pemisah ribuan). Opsional: `tanggal_bayar` (default hari ini WIB, tidak boleh masa depan), `metode_bayar` (maks 50 karakter), `bukti`.

Respons 201:

```json
{
  "sukses": true,
  "data": {
    "transaksi": {
      "id_transaksi": "abb637bf-3075-57b9-b672-8d7ba6c1c978",
      "id_tagihan": "56541d5b-a3f7-51b2-bb6a-9e464d1b58e0",
      "tanggal_bayar": "2026-11-05",
      "jumlah_bayar": "5000.00",
      "metode_bayar": "Transfer",
      "ada_bukti": true,
      "dicatat_oleh": { "id_pengguna": "a78405cf-0ee0-576d-b5bf-18c35d40087f", "nama": "Bendahara UKM" }
    },
    "tagihan": {
      "id_tagihan": "56541d5b-a3f7-51b2-bb6a-9e464d1b58e0",
      "jumlah_tagihan": "20000.00",
      "total_dibayar": "5000.00",
      "sisa_tagihan": "15000.00",
      "status_pembayaran": "SEBAGIAN"
    }
  }
}
```

Galat: 400 pada field `bukti` (`Bukti harus berupa berkas JPG, PNG, atau PDF.` atau `Ukuran bukti maksimal 5 MB.`); 404 `Tagihan tidak ditemukan.`; 422 nominal melebihi sisa tagihan:

```json
{
  "sukses": false,
  "pesan": "Nominal pembayaran (Rp 25000.00) melebihi sisa tagihan (Rp 15000.00)"
}
```

Catatan form transaksi:
- Jangan set `Content-Type` manual pada `FormData`; biarkan browser menambahkan boundary.
- Tampilkan pesan 422 di dekat field `jumlah_bayar`.
- Status tagihan sudah diperbarui server; pakai blok `tagihan` pada respons, jangan hitung sendiri.
- Tidak ada edit atau hapus transaksi.

### `GET` `/transaksi`

Riwayat transaksi (KF-09). Hak akses: B. Urut `tanggal_bayar` menurun.

Request (query):

```json
{
  "id_tagihan": "56541d5b-a3f7-51b2-bb6a-9e464d1b58e0",
  "id_anggota": "9ade72a1-82cc-5305-902f-86ffd4b528bb",
  "dari": "2026-11-01",
  "sampai": "2026-11-30",
  "page": 1,
  "limit": 20
}
```

Respons 200:

```json
{
  "sukses": true,
  "data": [
    {
      "id_transaksi": "abb637bf-3075-57b9-b672-8d7ba6c1c978",
      "id_tagihan": "56541d5b-a3f7-51b2-bb6a-9e464d1b58e0",
      "nama_anggota": "Budi Santoso",
      "nama_kategori": "Iuran Bulanan",
      "nama_periode": "November 2026",
      "tanggal_bayar": "2026-11-05",
      "jumlah_bayar": "5000.00",
      "metode_bayar": "Transfer",
      "ada_bukti": true,
      "dicatat_oleh": { "id_pengguna": "a78405cf-0ee0-576d-b5bf-18c35d40087f", "nama": "Bendahara UKM" }
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "total_halaman": 1 }
}
```

### `GET` `/transaksi/:id/bukti`

Berkas bukti pembayaran (KF-09, 12.1). Hak akses: B untuk semua transaksi, G hanya untuk miliknya. `:id` adalah `id_transaksi`. Ambil sebagai blob dengan `fetch` dan token.

Request: tanpa parameter.

Respons 200: berkas biner, bukan JSON.
- `Content-Type`: `image/jpeg`, `image/png`, atau `application/pdf`.
- `Content-Disposition`: `inline; filename="bukti-9.jpg"`.

Galat (JSON): transaksi tidak ada, tanpa bukti, atau milik anggota lain dijawab sama.

```json
{ "sukses": false, "pesan": "Data tidak ditemukan." }
```

### 7.5 Iuran pribadi

### `GET` `/iuran/saya`

Tagihan milik sendiri beserta `pembayaran[]` per tagihan (KF-12.1). Hak akses: G dengan keanggotaan `AKTIF`. `data.ringkasan` (bukan `meta`) menjumlahkan semua tagihan sesuai filter. `pembayaran[].id_transaksi` dipakai untuk `GET /transaksi/:id/bukti`.

Request (query):

```json
{ "status": "MENUNGGAK", "tahun": 2026, "page": 1, "limit": 20 }
```

Respons 200:

```json
{
  "sukses": true,
  "data": {
    "ringkasan": {
      "total_tagihan": "40000.00",
      "total_dibayar": "25000.00",
      "total_sisa": "15000.00",
      "jumlah_belum_lunas": 1,
      "jumlah_menunggak": 1
    },
    "tagihan": [
      {
        "id_tagihan": "56541d5b-a3f7-51b2-bb6a-9e464d1b58e0",
        "nama_kategori": "Iuran Bulanan",
        "nama_periode": "November 2026",
        "tanggal_jatuh_tempo": "2026-11-10",
        "jumlah_tagihan": "20000.00",
        "total_dibayar": "5000.00",
        "sisa_tagihan": "15000.00",
        "status_pembayaran": "MENUNGGAK",
        "pembayaran": [
          {
            "id_transaksi": "abb637bf-3075-57b9-b672-8d7ba6c1c978",
            "tanggal_bayar": "2026-11-05",
            "jumlah_bayar": "5000.00",
            "metode_bayar": "Transfer",
            "ada_bukti": true
          }
        ]
      }
    ]
  },
  "meta": { "page": 1, "limit": 20, "total": 1, "total_halaman": 1 }
}
```

---

## 8. Laporan, Dashboard, dan Ekspor

### `GET` `/laporan/arus-kas`

Laporan pemasukan bulanan atau tahunan (KF-11.1). Hak akses: B. Hanya memuat pemasukan (belum ada pengeluaran dan saldo awal). Bulan atau tahun tanpa transaksi tidak ada di `rincian`; isi nol di klien bila perlu untuk grafik.

Request (query, bulanan):

```json
{ "jenis": "bulanan", "tahun": 2026, "bulan": 11 }
```

`jenis` bernilai `bulanan` (default) atau `tahunan`. `tahun` wajib bila bulanan. `bulan` (1-12) hanya untuk bulanan; bila kosong, 12 bulan pada `tahun` itu.

Respons 200 (bulanan):

```json
{
  "sukses": true,
  "data": {
    "jenis": "bulanan",
    "filter": { "tahun": 2026, "bulan": 11 },
    "ringkasan": {
      "total_pemasukan": "1720000.00",
      "jumlah_transaksi": 86
    },
    "rincian": [
      {
        "tahun": 2026,
        "bulan": 11,
        "nama_bulan": "November",
        "total_pemasukan": "1720000.00",
        "jumlah_transaksi": 86
      }
    ]
  }
}
```

Request (query, tahunan):

```json
{ "jenis": "tahunan" }
```

Respons 200 (tahunan):

```json
{
  "sukses": true,
  "data": {
    "jenis": "tahunan",
    "filter": { "tahun": null },
    "ringkasan": { "total_pemasukan": "9460000.00", "jumlah_transaksi": 473 },
    "rincian": [
      { "tahun": 2026, "total_pemasukan": "9460000.00", "jumlah_transaksi": 473 }
    ]
  }
}
```

### `GET` `/dashboard`

Ringkasan beranda (KF-13). Hak akses: A, B, G. Satu endpoint dengan isi menyesuaikan peran; bedakan lewat `data.peran`.

Request: tanpa parameter.

Respons 200 untuk Admin/Pengurus (tanpa data keuangan):

```json
{
  "sukses": true,
  "data": {
    "peran": "Admin/Pengurus",
    "ringkasan": {
      "total_anggota_aktif": 86,
      "kegiatan_bulan_ini": 7,
      "kegiatan_berlangsung": 2,
      "rata_rata_kehadiran": 82
    },
    "kegiatan_mendatang": [
      {
        "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5",
        "nama_kegiatan": "Latihan Rutin Mingguan",
        "tanggal_mulai": "2026-11-04T09:00:00.000Z",
        "lokasi": "Lapangan Kampus A",
        "status_kegiatan": "BERLANGSUNG"
      }
    ],
    "pengumuman_terbaru": [
      {
        "id_pengumuman": "b3ae3f1d-bede-594f-a797-5c20272ff707",
        "judul": "Pendaftaran Pelatihan Dasar Dibuka",
        "tanggal_terbit": "2026-11-02T01:00:00.000Z"
      }
    ],
    "tren_kehadiran": [
      {
        "id_kegiatan": "966ffd9a-1f98-5e02-a8b7-a4f5a613d2e1",
        "nama_kegiatan": "Latihan Rutin Mingguan",
        "tanggal_mulai": "2026-10-07T09:00:00.000Z",
        "persentase_kehadiran": 76
      }
    ]
  }
}
```

Respons 200 untuk Bendahara (tanpa data kegiatan):

```json
{
  "sukses": true,
  "data": {
    "peran": "Bendahara",
    "ringkasan": {
      "pemasukan_bulan_ini": "1720000.00",
      "jumlah_transaksi_bulan_ini": 86,
      "jumlah_tagihan_belum_lunas": 12,
      "total_sisa_tagihan": "240000.00",
      "jumlah_menunggak": 5,
      "total_menunggak": "100000.00"
    },
    "arus_kas_bulanan": [
      { "tahun": 2026, "bulan": 10, "nama_bulan": "Oktober", "total_pemasukan": "1680000.00" },
      { "tahun": 2026, "bulan": 11, "nama_bulan": "November", "total_pemasukan": "1720000.00" }
    ],
    "tunggakan_teratas": [
      {
        "id_anggota": "9ade72a1-82cc-5305-902f-86ffd4b528bb",
        "nama": "Budi Santoso",
        "jumlah_tagihan_menunggak": 2,
        "total_sisa": "35000.00"
      }
    ]
  }
}
```

Respons 200 untuk Anggota (keanggotaan `NONAKTIF` menerima 403):

```json
{
  "sukses": true,
  "data": {
    "peran": "Anggota",
    "ringkasan": {
      "persentase_kehadiran_saya": 83.3,
      "jumlah_hadir": 5,
      "jumlah_kegiatan_selesai": 6,
      "sisa_iuran": "15000.00",
      "jumlah_tagihan_belum_lunas": 1,
      "ada_tunggakan": true
    },
    "kegiatan_mendatang": [
      {
        "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5",
        "nama_kegiatan": "Latihan Rutin Mingguan",
        "tanggal_mulai": "2026-11-04T09:00:00.000Z",
        "lokasi": "Lapangan Kampus A",
        "status_kegiatan": "BERLANGSUNG",
        "sesi_presensi_dibuka": true,
        "sudah_presensi": false
      }
    ],
    "pengumuman_terbaru": [
      {
        "id_pengumuman": "b3ae3f1d-bede-594f-a797-5c20272ff707",
        "judul": "Pendaftaran Pelatihan Dasar Dibuka",
        "tanggal_terbit": "2026-11-02T01:00:00.000Z"
      }
    ]
  }
}
```

### `GET` `/ekspor/keuangan`

Unduh laporan arus kas (KF-14.1). Hak akses: B.

Request (query): `format` wajib, filter sama dengan `/laporan/arus-kas`.

```json
{ "format": "xlsx", "jenis": "bulanan", "tahun": 2026 }
```

`format` bernilai `pdf` atau `xlsx`.

Respons 200: berkas biner, bukan JSON.
- `Content-Type`: `application/pdf` atau `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`.
- `Content-Disposition`: `attachment; filename="laporan-arus-kas_bulanan_2026.xlsx"`.

Galat selalu JSON (envelope galat 400 pada bagian konvensi).

### `GET` `/ekspor/presensi`

Unduh rekap presensi (KF-14.1). Hak akses: A.

Request (query):

```json
{
  "format": "pdf",
  "awal": "2026-11-01",
  "akhir": "2026-11-30",
  "id_kegiatan": "31902870-2fe4-5dc1-b5a5-7c32670ffda5"
}
```

`awal` dan `akhir` wajib. `id_kegiatan` opsional; bila diisi, hanya satu kegiatan (rekap per anggota) dan `awal` serta `akhir` diabaikan.

Respons 200: berkas biner, bukan JSON.
- `Content-Type`: `application/pdf` atau `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`.
- `Content-Disposition`: `attachment; filename="rekap-presensi_2026-11-01_2026-11-30.pdf"`.

Galat: 404 `Data tidak ditemukan.` bila `id_kegiatan` tidak ada (selalu JSON).

Cara mengunduh berkas:

```ts
const res = await fetch(`${BASE}/ekspor/keuangan?format=xlsx&jenis=bulanan&tahun=2026`, {
  headers: { Authorization: `Bearer ${token}` },
});
if (!res.ok) throw await res.json(); // galat tetap JSON
const nama = /filename="(.+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? 'laporan';
const url = URL.createObjectURL(await res.blob());
```

---

## 9. Menu per peran

Gunakan `hak_akses[]` dari `/auth/login` atau `/auth/me` untuk menyaring menu. Ini hanya tampilan; penegakan ada di back-end.

- **Dashboard** (`DASHBOARD`): A, B, G.
- **Daftar anggota** (`ANGGOTA_KELOLA`, `ANGGOTA_LIHAT`): A, B (baca saja).
- **Atur peran** (`ROLE_KELOLA`): A.
- **Profil saya** (`ANGGOTA_PROFIL`): G.
- **Kegiatan** (`KEGIATAN_LIHAT`, `KEGIATAN_KELOLA`): A, G.
- **Pengumuman** (`PENGUMUMAN_LIHAT`, `PENGUMUMAN_KELOLA`): A, G.
- **Check-in** (`PRESENSI_MANDIRI`): G.
- **Catat dan koreksi presensi, rekap, ekspor presensi** (`PRESENSI_KELOLA`, `LAPORAN_PRESENSI`): A.
- **Kategori, periode, tagihan, transaksi** (`IURAN_KELOLA`): B.
- **Laporan dan ekspor keuangan** (`LAPORAN_KEUANGAN`): B.
- **Iuran saya** (`IURAN_PRIBADI`): G.

---

## 10. Belum ada di API

Jangan membuat halaman untuk fitur berikut sampai ada keputusan dan endpoint-nya:

- Verifikasi atau penolakan pendaftaran oleh Admin (registrasi langsung `AKTIF`).
- Notifikasi dalam aplikasi (belum ada tabel notifikasi).
- Ubah atau reset kata sandi.
- Koreksi atau hapus transaksi.
- Pengeluaran kas dan saldo awal (laporan hanya pemasukan).
- Admin dan Bendahara tidak bisa memakai `/profil`, dan Bendahara tidak bisa melihat kegiatan atau pengumuman.

## 11. Page yang akan dibuat

### Role Admin
- Dashboard 
# Di menu Keanggotaan terdapat:
- Keanggotaan  /  Daftar Anggota
- Keanggotaan  /  Daftar Anggota  /  Tambah Anggota
- Keanggotaan  /  Daftar Anggota  /  Ubah Anggota
- Keanggotaan  /  Daftar Anggota  /  Rina Putri (profil anggota)
- Keanggotaan  /  Verifikasi Pendaftaran
- Keanggotaan  /  Peran & Hak Akses
# Di menu Kegiatan terdapat:
- Kegiatan  /  Daftar Kegiatan  /  Tambah Kegiatan
- Kegiatan  /  Daftar Kegiatan  /  Ubah Kegiatan
- Kegiatan  /  Daftar Kegiatan  /  Pelatihan Dasar (nama kegiatan)
- Kegiatan  /  Daftar Kegiatan  /  Pelatihan Dasar  /  Presensi (rekap presensi)
- Kegiatan  /  Rekap Kehadiran
# Menu Pengumuman:
- Pengumuman
- Pengumuman  /  Buat Pengumuman

### Role Bendahara
# Menu Keuangan:
- Keuangan  /  Kategori Iuran (tambah kategori iuran via elemen modal)
- Keuangan  /  Periode Iuran (tambah periode iuran via elemen modal)
- Keuangan  /  Catat Pembayaran
- Keuangan  /  Status Pembayaran
# Menu Laporan:
- Laporan  /  Laporan Arus Kas

### Role Anggota 
- Dashboard
- Kegiatan
- Pengumuman
- Iuran Saya
- Profil Saya

---

## 12. Pemetaan page ke endpoint

Dibuat dari daftar di bagian 11 dan 50 endpoint di dokumen ini. Notasi: `METHOD` `/path`. Endpoint yang dipanggil saat halaman dibuka disebut "dimuat", sisanya adalah aksi pengguna.

### 12.1 Kerangka aplikasi (semua peran, bukan page tersendiri)

- Saat aplikasi dibuka dan ada token: `GET` `/auth/me` (nama, peran, `hak_akses[]` untuk menyaring sidebar).
- Tombol keluar: `POST` `/auth/logout`, lalu hapus token di klien.
- Setiap respons: simpan `X-Token-Baru` bila ada; 401 mengarahkan ke Login.

### 12.2 Role Admin

- **Dashboard**
  - Dimuat: `GET` `/dashboard` (`data.peran` bernilai `Admin/Pengurus`: kartu ringkasan, `kegiatan_mendatang`, `pengumuman_terbaru`, `tren_kehadiran`).
- **Keanggotaan / Daftar Anggota**
  - Dimuat: `GET` `/anggota` (`q`, `status`, `page`, `limit`).
  - Hapus (dialog konfirmasi): `DELETE` `/anggota/:id`.
- **Keanggotaan / Daftar Anggota / Tambah Anggota**
  - Simpan: `POST` `/anggota`.
- **Keanggotaan / Daftar Anggota / Ubah Anggota**
  - Dimuat (isi form): `GET` `/anggota/:id`.
  - Simpan: `PUT` `/anggota/:id`.
- **Keanggotaan / Daftar Anggota / Rina Putri (profil anggota)**
  - Dimuat: `GET` `/anggota/:id`. Hanya biodata, status, dan tanggal bergabung (lihat 12.5 untuk riwayat).
  - Tombol Ubah dan Hapus memakai `PUT` dan `DELETE` `/anggota/:id`.
- **Keanggotaan / Verifikasi Pendaftaran**
  - Tidak ada endpoint (lihat 12.5).
- **Keanggotaan / Peran dan Hak Akses**
  - Dimuat daftar pengguna: `GET` `/pengguna` (`q`, `peran`, `page`, `limit`).
  - Buka satu pengguna: `GET` `/pengguna/:id/peran` (peran sekarang, `hak_akses[]`, `peran_tersedia[]`).
  - Simpan: `PUT` `/pengguna/:id/peran`.
- **Kegiatan / Daftar Kegiatan** (belum ada di daftar Anda, lihat 12.6)
  - Dimuat: `GET` `/kegiatan` (`status`, `dari`, `sampai`, `q`, `urut`, `page`, `limit`).
  - Hapus (dialog konfirmasi): `DELETE` `/kegiatan/:id`.
  - Ganti status cepat (mis. `DIBATALKAN`): `PUT` `/kegiatan/:id`.
- **Kegiatan / Daftar Kegiatan / Tambah Kegiatan**
  - Simpan: `POST` `/kegiatan`.
- **Kegiatan / Daftar Kegiatan / Ubah Kegiatan**
  - Dimuat: `GET` `/kegiatan/:id`.
  - Simpan: `PUT` `/kegiatan/:id`.
- **Kegiatan / Daftar Kegiatan / Pelatihan Dasar (detail kegiatan)**
  - Dimuat: `GET` `/kegiatan/:id`.
  - Ringkasan kehadiran: `GET` `/rekap/kegiatan/:id` (blok `ringkasan`).
  - Pengumuman terkait (opsional): `GET` `/pengumuman` dengan `id_kegiatan`.
  - Ubah, hapus, atau batalkan: `PUT` dan `DELETE` `/kegiatan/:id`.
- **Kegiatan / Daftar Kegiatan / Pelatihan Dasar / Presensi (rekap presensi)**
  - Dimuat: `GET` `/rekap/kegiatan/:id` (`ringkasan` dan `daftar[]` semua anggota aktif, `presensi` bernilai `null` bila belum tercatat).
  - Catat presensi baru: `POST` `/kegiatan/:id/presensi`.
  - Koreksi presensi yang sudah ada: `PUT` `/kegiatan/:id/presensi`.
  - Unduh: `GET` `/ekspor/presensi` (`format`, `id_kegiatan`, plus `awal` dan `akhir` yang tetap wajib dikirim).
- **Kegiatan / Rekap Kehadiran**
  - Dimuat: `GET` `/rekap/periode` (`awal`, `akhir` wajib).
  - Klik satu baris kegiatan: pindah ke page Presensi di atas (`GET` `/rekap/kegiatan/:id`).
  - Unduh PDF atau Excel: `GET` `/ekspor/presensi` (`format`, `awal`, `akhir`).
- **Pengumuman**
  - Dimuat: `GET` `/pengumuman` (`status` `DRAF` atau `TERBIT`, `id_kegiatan`, `page`, `limit`).
  - Terbitkan (dialog konfirmasi): `POST` `/pengumuman/:id/terbitkan`.
  - Hapus draf (dialog konfirmasi): `DELETE` `/pengumuman/:id`.
- **Pengumuman / Buat Pengumuman**
  - Simpan (selalu menjadi draf): `POST` `/pengumuman`. Tombol "Terbitkan" harus memanggil `POST` `/pengumuman/:id/terbitkan` setelahnya (dua panggilan berurutan).
  - Dropdown kegiatan terkait: `GET` `/kegiatan`.

### 12.3 Role Bendahara

- **Keuangan / Kategori Iuran** (tambah lewat modal)
  - Dimuat: `GET` `/kategori-iuran` (`aktif`, `jenis`, `page`, `limit`).
  - Modal tambah: `POST` `/kategori-iuran`.
  - Modal ubah, aktifkan, atau nonaktifkan: `PUT` `/kategori-iuran/:id`. Kategori tidak bisa dihapus.
  - Isi modal ubah: `GET` `/kategori-iuran/:id` (atau pakai baris dari daftar).
- **Keuangan / Periode Iuran** (tambah lewat modal)
  - Dimuat: `GET` `/periode-iuran` (`tahun`, `page`, `limit`).
  - Modal tambah: `POST` `/periode-iuran`.
  - Modal ubah: `PUT` `/periode-iuran/:id`.
  - Hapus (dialog konfirmasi): `DELETE` `/periode-iuran/:id`. Periode yang sudah bertagihan menjawab 409.
  - Buat tagihan untuk periode ini: `POST` `/tagihan` (butuh pilihan kategori; lihat 12.6).
- **Keuangan / Catat Pembayaran**
  - Cari tagihan yang akan dibayar: `GET` `/tagihan/status` (`q` nama anggota, `status`, `id_periode`, `id_kategori`).
  - Dropdown filter: `GET` `/periode-iuran` dan `GET` `/kategori-iuran`.
  - Simpan (multipart, ada unggah bukti): `POST` `/transaksi`. Hasilnya memuat blok `tagihan` yang sudah diperbarui.
  - Pesan 422 nominal berlebih tampil di dekat field `jumlah_bayar`.
- **Keuangan / Status Pembayaran**
  - Dimuat: `GET` `/tagihan/status` (`id_periode`, `id_kategori`, `status` `BELUM_BAYAR`, `SEBAGIAN`, `LUNAS`, `MENUNGGAK`, `q`, `page`, `limit`). `meta.ringkasan` untuk kartu total.
  - Dropdown filter: `GET` `/periode-iuran` dan `GET` `/kategori-iuran`.
  - Tombol bayar pada baris: pindah ke Catat Pembayaran dengan `id_tagihan` terisi.
- **Laporan / Laporan Arus Kas**
  - Dimuat: `GET` `/laporan/arus-kas` (`jenis`, `tahun`, `bulan`).
  - Unduh PDF atau Excel: `GET` `/ekspor/keuangan` (`format` dan filter yang sama).
  - Grafik memakai `rincian[]`; bulan tanpa transaksi tidak dikirim, isi nol di klien.

### 12.4 Role Anggota

- **Dashboard**
  - Dimuat: `GET` `/dashboard` (`data.peran` bernilai `Anggota`: kehadiran saya, sisa iuran, `ada_tunggakan`, `kegiatan_mendatang` dengan `sesi_presensi_dibuka` dan `sudah_presensi`, `pengumuman_terbaru`).
  - Check-in cepat dari kartu kegiatan: `POST` `/kegiatan/:id/checkin`.
- **Profil Saya**
  - Dimuat: `GET` `/profil`.
  - Simpan: `PUT` `/profil`.
- **Kegiatan**
  - Dimuat: `GET` `/kegiatan` (`status`, `dari`, `sampai`, `q`, `urut`, `page`, `limit`; tiap item punya `sudah_presensi`).
  - Detail dan check-in: lihat 12.6 (page detail belum ada di daftar Anda). Endpoint-nya `GET` `/kegiatan/:id` (ada `presensi_saya`) dan `POST` `/kegiatan/:id/checkin`.
- **Pengumuman**
  - Dimuat: `GET` `/pengumuman` (hanya yang terbit).
  - Baca lengkap: `GET` `/pengumuman/:id` (page detail belum ada di daftar Anda).
- **Iuran Saya**
  - Dimuat: `GET` `/iuran/saya` (`status`, `tahun`, `page`, `limit`; `data.ringkasan` dan `data.tagihan[]` dengan `pembayaran[]`).
  - Lihat bukti (blob dengan token): `GET` `/transaksi/:id/bukti`.

### 12.5 Page di daftar Anda yang tidak (atau belum penuh) punya endpoint

Tanpa endpoint sama sekali:
- **Keanggotaan / Verifikasi Pendaftaran** (Admin). Registrasi mandiri langsung `AKTIF` (keputusan Sprint 0), sehingga tidak ada daftar menunggu dan tidak ada endpoint setuju atau tolak. Menunggu keputusan tim: halaman ini dibuang, atau alur verifikasi diaktifkan kembali (butuh perubahan keputusan Sprint 0, endpoint, dan kemungkinan migrasi).
- **Profil Saya (kemunculan kedua)** pada Anggota. Endpoint-nya sama dengan yang pertama, jadi ini kemungkinan duplikat. Bila maksudnya "Riwayat" (kehadiran atau iuran pribadi), lihat poin berikut.

Ada endpoint, tetapi hanya sebagian isi page yang terpenuhi:
- **Profil anggota (Rina Putri), Admin.** Endpoint hanya memberi biodata. Tidak ada endpoint riwayat kehadiran atau riwayat iuran per anggota untuk Admin. Tagihan per anggota hanya bisa dilihat Bendahara (`GET` `/tagihan/status?q=`) dan rekap kehadiran hanya per kegiatan.
- **Peran dan Hak Akses, Admin.** Hanya bisa melihat dan mengganti peran per pengguna, dengan `hak_akses[]` milik peran itu. Tidak ada endpoint daftar peran beserta matriks hak aksesnya, dan tidak ada tambah, ubah, atau hapus peran dan hak akses. Bila mockup memuat matriks lengkap, isinya harus dibuat statis di front-end (dari tabel di CLAUDE.md bagian 7) atau perlu endpoint baru.
- **Riwayat kehadiran pribadi Anggota.** Hanya tersedia persentase di dashboard dan `presensi_saya` per kegiatan, tanpa daftar riwayat.

### 12.6 Page atau elemen yang perlu ditambahkan di luar daftar Anda

Semua ini sudah punya endpoint, jadi tinggal dibuatkan mockupnya.

Halaman umum:
- **Login** (`POST` `/auth/login`).
- **Registrasi** (`POST` `/auth/register`). Pengunjung publik tidak punya halaman lain.
- Keadaan khusus, bukan page: **akun tidak aktif** (403 untuk Anggota `NONAKTIF` pada dashboard, check-in, dan iuran), **403 tidak berhak**, **404**, dan **sesi berakhir** (401 kembali ke Login).

Admin:
- **Kegiatan / Daftar Kegiatan** (halaman indeks). Daftar Anda hanya memuat sub-halamannya.
- **Pengumuman / Detail Pengumuman** (`GET` `/pengumuman/:id`).
- **Pengumuman / Ubah Pengumuman** (`GET` dan `PUT` `/pengumuman/:id`). Endpoint ubah sudah ada, tetapi daftar Anda hanya punya Buat Pengumuman.

Bendahara:
- **Dashboard** (`GET` `/dashboard`, `data.peran` bernilai `Bendahara`: pemasukan bulan ini, tunggakan, `arus_kas_bulanan`, `tunggakan_teratas`). Daftar Anda hanya memuat Dashboard untuk Admin dan Anggota.
- **Keuangan / Riwayat Transaksi** (`GET` `/transaksi` dengan `id_tagihan`, `id_anggota`, `dari`, `sampai`; lihat bukti lewat `GET` `/transaksi/:id/bukti`). Bisa juga digabung sebagai tab di Catat Pembayaran.
- **Modal Buat Tagihan** (`POST` `/tagihan`): tanpa ini tagihan tidak pernah terbentuk dan Status Pembayaran akan kosong. Tempat yang cocok adalah tombol di Periode Iuran.
- **Daftar Anggota (baca saja)** (`GET` `/anggota`). Opsional; hak aksesnya ada, dan berguna sebagai pencarian anggota.

Anggota:
- **Kegiatan / Detail Kegiatan** (`GET` `/kegiatan/:id`) berisi tombol check-in. Tanpa halaman ini, check-in hanya bisa dari dashboard dan daftar.
- **Pengumuman / Detail Pengumuman** (`GET` `/pengumuman/:id`). Di daftar isi dipotong 200 karakter.

Keputusan yang sudah disepakati:
- Laporan Arus Kas hanya satu halaman (entri ganda di daftar sudah dihapus).
- Admin dan Bendahara tidak punya halaman Profil Saya (tidak ada endpoint `/profil` untuk mereka). Nama dan peran untuk menu pengguna di header diambil dari `GET` `/auth/me`.
- Membuat pengumuman dan menerbitkannya adalah dua panggilan berurutan: `POST` `/pengumuman` (selalu draf), lalu `POST` `/pengumuman/:id/terbitkan`. Bila pengguna memilih "Buat dan Terbitkan" tetapi panggilan kedua gagal, pengumuman tetap tersimpan sebagai draf; beri tahu pengguna dan tawarkan mencoba terbitkan lagi dari daftar.

Pengingat:
- Admin tidak punya fitur Iuran, dan Bendahara tidak boleh membuka Kegiatan atau Pengumuman (403). Jangan tampilkan menunya.


---

## 13. Status implementasi front-end: yang belum ada

Catatan kemajuan front-end (hasil pemeriksaan kode per 2026-12-05). Bagian ini bukan kontrak API. Role Admin sudah lengkap; yang tersisa hanya role Anggota dan Bendahara. Pemetaan endpoint tiap halaman ada di bagian 12.

### 13.1 Role Anggota

| Item | Keadaan | Endpoint (bagian 12.4) |
|---|---|---|
| Profil Saya `/profil` (KF-03.3) | Masih halaman kosong. Belum ada lihat dan ubah profil. | `GET` `/profil`, `PUT` `/profil` |
| Iuran Saya `/iuran/saya` (KF-12) | Masih halaman kosong. Belum ada ringkasan, daftar tagihan dengan pembayaran, filter status dan tahun, dan penampil bukti. | `GET` `/iuran/saya`, `GET` `/transaksi/:id/bukti` |
| Dashboard Anggota (KF-13) | Baru 2 kartu (kehadiran saya, sisa iuran). Belum ada kegiatan mendatang dengan check-in cepat, pengumuman terbaru, dan peringatan `ada_tunggakan`. | `GET` `/dashboard`, `POST` `/kegiatan/:id/checkin` |
| Akun `NONAKTIF` | Belum ada tampilan khusus untuk 403 "akun tidak aktif" (dashboard, check-in, iuran). | (403 dari endpoint terkait) |
| Riwayat kehadiran pribadi | Belum dibuat karena belum ada endpoint (lihat 12.5). Jangan dibangun dulu. | tidak ada |

Sudah ada dan dipakai juga oleh Anggota: daftar kegiatan, detail kegiatan dengan check-in, daftar dan detail pengumuman.

### 13.2 Role Bendahara

| Item | Keadaan | Endpoint (bagian 12.3) |
|---|---|---|
| Kategori Iuran `/iuran/kategori` (KF-08) | Masih halaman kosong. Perlu daftar, modal tambah dan ubah, aktifkan atau nonaktifkan. Tanpa tombol hapus. | `GET/POST` `/kategori-iuran`, `PUT` `/kategori-iuran/:id` |
| Periode Iuran `/iuran/periode` (KF-08) | Masih halaman kosong. Perlu daftar, modal tambah dan ubah, hapus dengan konfirmasi (409 bila sudah bertagihan), dan tombol Buat Tagihan. | `GET/POST` `/periode-iuran`, `PUT/DELETE` `/periode-iuran/:id`, `POST` `/tagihan` |
| Status Pembayaran `/iuran/tagihan` (KF-10) | Masih halaman kosong. Perlu filter, status Lunas, Sebagian, Menunggak, dan Belum bayar, kartu ringkasan dari `meta.ringkasan`, dan tombol Bayar yang membawa tagihan ke form transaksi. | `GET` `/tagihan/status` |
| Catat Pembayaran `/iuran/transaksi` (KF-09) | Masih halaman kosong. Perlu form dengan unggah bukti (maks 5 MB, JPG/PNG/PDF) dan galat 422 di dekat field `jumlah_bayar`. | `POST` `/transaksi` (multipart) |
| Riwayat Transaksi | Belum dibuat, termasuk penampil bukti. Bisa berupa tab di Catat Pembayaran. | `GET` `/transaksi`, `GET` `/transaksi/:id/bukti` |
| Laporan Arus Kas `/laporan/arus-kas` (KF-11, KF-14) | Masih halaman kosong. Perlu filter bulanan atau tahunan, grafik dari `rincian[]` (isi nol di klien untuk bulan tanpa transaksi), dan ekspor PDF dan Excel. | `GET` `/laporan/arus-kas`, `GET` `/ekspor/keuangan` |
| Dashboard Bendahara (KF-13) | Baru 3 kartu. Belum ada grafik `arus_kas_bulanan` dan daftar `tunggakan_teratas`. | `GET` `/dashboard` |
| Daftar anggota baca-saja | Diputuskan boleh. Halaman `/anggota` sudah mengizinkan `ANGGOTA_LIHAT` dan menyembunyikan aksi `ANGGOTA_KELOLA`. Tinggal diuji dengan akun Bendahara; bila back-end menjawab 403, sampaikan ke tim back-end. | `GET` `/anggota` |

### 13.3 Kebutuhan bersama Anggota dan Bendahara

- Modul API `app/api/iuran.ts`, `laporan.ts`, dan `profil.ts` belum ada.
- Tipe iuran, laporan, dan profil belum ada di `shared/types/entitas.ts`. Tulis dari bagian 7 dan 8 dokumen ini, bukan dari class diagram.
- Komponen penampil bukti dipakai Anggota dan Bendahara. Bukti diambil sebagai blob dengan token (bukan `<img src>`), dari `GET` `/transaksi/:id/bukti`.
- Grafik (Bendahara dan nantinya Admin) membutuhkan `chart.js` dan `vue-chartjs`, serta komponen `ChartCard` dengan prefix `Lazy`. Paketnya belum dipasang.
