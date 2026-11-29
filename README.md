# DevFlow

DevFlow adalah aplikasi web sistem informasi manajemen untuk software house. Aplikasi ini menyatukan pengelolaan klien, proyek, dan tugas tim dalam satu tempat, sebagai pengganti catatan spreadsheet dan grup chat yang terpisah-pisah.

Studi kasus yang dipakai adalah Nusantara Digital Studio, software house fiktif. Proyek ini dibuat sebagai tugas kuliah dalam bentuk MVP, bukan produk komersial.

## Latar Belakang

Pada software house kecil, data klien, jadwal proyek, dan pembagian tugas biasanya tersebar di tempat yang berbeda. Akibatnya status proyek sulit dipantau dan informasi sering tidak sinkron. DevFlow menyatukan ketiganya supaya Project Manager bisa melihat kondisi proyek dengan cepat, dan Developer tahu persis tugas apa yang menjadi tanggung jawabnya.

## Fitur

- Login dengan tiga role (Admin, Project Manager, Developer) dan pembatasan akses sesuai role
- Manajemen klien: tambah, ubah, hapus, cari, dan status aktif atau nonaktif
- Manajemen proyek: terhubung ke klien, lengkap dengan budget, deadline, status, dan anggota tim
- Task board per proyek dengan tiga status (To Do, In Progress, Done)
- Dashboard berisi kartu ringkasan dan grafik yang menyesuaikan role pengguna
- Manajemen akun pengguna oleh Admin

Fitur bonus jika waktu memungkinkan: invoice sederhana per proyek, export data proyek ke CSV atau PDF, dan halaman portofolio publik.

Di luar lingkup MVP: notifikasi real-time, chat, time tracking, payment gateway, multi-tenant, drag-and-drop pada board, dan upload file yang kompleks.

## Arsitektur

DevFlow terdiri dari dua aplikasi yang berdiri sendiri dan berkomunikasi lewat REST API berformat JSON.

- `backend/`: aplikasi Express yang menyediakan API, autentikasi, dan akses database
- `frontend/`: aplikasi React yang menampilkan antarmuka dan memanggil API backend

Pemeriksaan role dilakukan di backend pada setiap endpoint. Frontend hanya menyesuaikan menu dan halaman yang tampil.

## Teknologi

Frontend:
- React dan Vite
- React Router
- Tailwind CSS
- Chart.js (react-chartjs-2)

Backend:
- Node.js dan Express
- PostgreSQL dengan Prisma ORM
- JWT (jsonwebtoken) dan bcrypt untuk autentikasi
- express-validator untuk validasi input
- cors dan dotenv

## Hak Akses

| Fitur | Admin | Project Manager | Developer |
| --- | --- | --- | --- |
| Login dan logout | Ya | Ya | Ya |
| Kelola akun pengguna | Ya | Tidak | Tidak |
| Kelola data klien | Ya | Ya | Hanya lihat |
| Lihat proyek | Semua proyek | Proyek yang dikelolanya | Proyek yang ditugaskan |
| Tambah dan ubah proyek | Ya | Ya (proyeknya) | Tidak |
| Hapus proyek | Ya | Tidak | Tidak |
| Tambah dan tugaskan task | Ya | Ya (proyeknya) | Tidak |
| Ubah status task | Ya | Ya (proyeknya) | Ya (task miliknya) |
| Dashboard | Seluruh sistem | Proyeknya | Task miliknya |

## Struktur Folder

```
backend/
  prisma/        schema.prisma, migrasi, dan seed data dummy
  src/
    routes/      rute API per modul
    controllers/ logika tiap rute
    middleware/  pemeriksaan token JWT dan role
frontend/
  src/
    pages/       halaman aplikasi
    components/  komponen antarmuka
    services/    pemanggilan API
```

## Basis Data

Basis data memakai PostgreSQL yang dikelola lewat Prisma, dengan lima tabel inti dan satu tabel opsional.

- `users`: akun pengguna dan role
- `clients`: data klien
- `projects`: data proyek, terhubung ke klien dan PM
- `project_members`: anggota tim pada tiap proyek
- `tasks`: tugas pada proyek, terhubung ke developer
- `invoices`: opsional, untuk fitur bonus

Satu klien memiliki banyak proyek, satu proyek memiliki banyak task, dan anggota tim proyek disimpan lewat tabel `project_members` (banyak ke banyak antara proyek dan pengguna).

## Endpoint API

| Endpoint | Metode | Akses |
| --- | --- | --- |
| `/api/auth/login` | POST | Semua (publik) |
| `/api/dashboard` | GET | Semua role (isi menyesuaikan role) |
| `/api/clients` | GET, POST | GET semua role; POST Admin, PM |
| `/api/clients/:id` | PUT, DELETE | Admin, PM |
| `/api/projects` | GET, POST | GET semua role (terfilter); POST Admin, PM |
| `/api/projects/:id` | GET, PUT, DELETE | GET anggota tim; PUT Admin, PM; DELETE Admin |
| `/api/projects/:id/tasks` | GET, POST | GET anggota tim; POST Admin, PM |
| `/api/tasks/:id` | PUT, DELETE | Admin, PM (proyeknya) |
| `/api/tasks/:id/status` | PATCH | Admin, PM, Developer (task miliknya) |
| `/api/users` | GET, POST | Admin |
| `/api/users/:id` | PUT | Admin |

## Menjalankan Secara Lokal

Kebutuhan: Node.js dan PostgreSQL.

1. Clone repositori ini.

```
git clone <url-repositori>
cd devflow
```

2. Siapkan backend.

```
cd backend
npm install
```

Buat file `.env` di folder `backend` dan isi konfigurasinya.

```
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/devflow"
JWT_SECRET="isi-dengan-string-acak"
PORT=5000
```

Jalankan migrasi dan isi data dummy.

```
npx prisma migrate dev
npx prisma db seed
```

Jalankan backend.

```
npm run dev
```

3. Siapkan frontend di terminal lain.

```
cd frontend
npm install
npm run dev
```

Jika perlu, atur alamat API backend pada file `.env` di folder `frontend`.

4. Buka alamat frontend yang tampil di terminal (biasanya `http://localhost:5173`), lalu login dengan salah satu akun dummy.

## Data Dummy

Data awal dibuat lewat seed Prisma agar demo bisa langsung dijalankan. Semua akun dummy memakai satu password yang sama dan di-hash saat proses seed.

| Nama | Role |
| --- | --- |
| Dewi Anggraini | Admin |
| Raka Pratama | Project Manager |
| Sinta Maharani | Project Manager |
| Bagas Saputra | Developer |
| Citra Lestari | Developer |
| Dimas Nugroho | Developer |

| Klien | Proyek | Nilai kontrak | Status | PM |
| --- | --- | --- | --- | --- |
| PT Maju Retail | Aplikasi kasir web | Rp 45.000.000 | On Progress | Raka |
| Klinik Sehat Sentosa | Sistem antrean pasien | Rp 30.000.000 | Planning | Sinta |
| Toko Batik Laras | E-commerce | Rp 25.000.000 | Done | Raka |

Setiap proyek memiliki sekitar 4 sampai 6 task dengan status bervariasi.

## Alur Demo

1. PM login dan masuk ke dashboard.
2. PM menambahkan klien baru.
3. PM membuat proyek baru, memilih klien, mengisi budget dan deadline, lalu menetapkan anggota tim.
4. PM menambahkan task pada proyek dan menugaskannya ke developer.
5. Developer login, membuka proyek yang ditugaskan, lalu mengubah status task dari To Do ke In Progress dan Done.
6. PM atau Admin membuka dashboard dan melihat angka serta grafik ikut berubah.

## Keamanan

- Password disimpan dalam bentuk hash bcrypt
- Autentikasi memakai token JWT
- Akses database lewat Prisma yang memakai query terparameter untuk mencegah SQL injection
- Validasi input dilakukan di backend
- Setiap endpoint memeriksa role pengguna

## Catatan

Proyek ini dibuat untuk keperluan tugas kuliah dan portofolio. Nusantara Digital Studio serta seluruh data klien, proyek, dan pengguna pada data dummy adalah fiktif.
