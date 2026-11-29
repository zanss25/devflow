const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('--- Memulai Seeding Data DevFlow ---');

  // Bersihkan data lama jika ada (urutan penghapusan sesuai relasi foreign key)
  await prisma.invoice.deleteMany();
  await prisma.task.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.client.deleteMany();
  await prisma.user.deleteMany();

  const defaultPassword = await bcrypt.hash('password123', 10);

  // 1. Seed Users (Sesuai Bagian 9 Dokumen Konsep)
  console.log('Membuat akun pengguna...');
  const admin = await prisma.user.create({
    data: {
      name: 'Dewi Anggraini',
      email: 'dewi@devflow.com',
      password: defaultPassword,
      role: 'admin',
      isActive: true,
    },
  });

  const pmRaka = await prisma.user.create({
    data: {
      name: 'Raka Pratama',
      email: 'raka@devflow.com',
      password: defaultPassword,
      role: 'pm',
      isActive: true,
    },
  });

  const pmSinta = await prisma.user.create({
    data: {
      name: 'Sinta Maharani',
      email: 'sinta@devflow.com',
      password: defaultPassword,
      role: 'pm',
      isActive: true,
    },
  });

  const devBagas = await prisma.user.create({
    data: {
      name: 'Bagas Saputra',
      email: 'bagas@devflow.com',
      password: defaultPassword,
      role: 'developer',
      isActive: true,
    },
  });

  const devCitra = await prisma.user.create({
    data: {
      name: 'Citra Lestari',
      email: 'citra@devflow.com',
      password: defaultPassword,
      role: 'developer',
      isActive: true,
    },
  });

  const devDimas = await prisma.user.create({
    data: {
      name: 'Dimas Nugroho',
      email: 'dimas@devflow.com',
      password: defaultPassword,
      role: 'developer',
      isActive: true,
    },
  });

  // 2. Seed Clients
  console.log('Membuat data klien...');
  const clientMaju = await prisma.client.create({
    data: {
      companyName: 'PT Maju Retail',
      contactName: 'Budi Santoso',
      email: 'budi@majuretail.co.id',
      phone: '081234567890',
      address: 'Jl. Jenderal Sudirman No. 45, Jakarta Selatan',
      status: 'aktif',
    },
  });

  const clientSehat = await prisma.client.create({
    data: {
      companyName: 'Klinik Sehat Sentosa',
      contactName: 'dr. Andi Wijaya',
      email: 'admin@sehatsentosa.com',
      phone: '081398765432',
      address: 'Jl. Gatot Subroto No. 12, Bandung',
      status: 'aktif',
    },
  });

  const clientBatik = await prisma.client.create({
    data: {
      companyName: 'Toko Batik Laras',
      contactName: 'Ibu Larasati',
      email: 'laras@batiklaras.com',
      phone: '081512345678',
      address: 'Jl. Malioboro No. 88, Yogyakarta',
      status: 'aktif',
    },
  });

  // 3. Seed Projects
  console.log('Membuat proyek...');
  const projectKasir = await prisma.project.create({
    data: {
      name: 'Aplikasi kasir web',
      description: 'Pengembangan Point of Sales (POS) berbasis web untuk jaringan outlet retail PT Maju Retail.',
      budget: 45000000,
      clientId: clientMaju.id,
      pmId: pmRaka.id,
      startDate: new Date('2026-10-01'),
      deadline: new Date('2026-12-15'),
      status: 'on_progress',
      members: {
        create: [
          { userId: devBagas.id },
          { userId: devCitra.id },
        ],
      },
    },
  });

  const projectAntrean = await prisma.project.create({
    data: {
      name: 'Sistem antrean pasien',
      description: 'Aplikasi manajemen nomor antrean dan pendaftaran pasien klinik secara online.',
      budget: 30000000,
      clientId: clientSehat.id,
      pmId: pmSinta.id,
      startDate: new Date('2026-11-10'),
      deadline: new Date('2027-01-20'),
      status: 'planning',
      members: {
        create: [
          { userId: devCitra.id },
          { userId: devDimas.id },
        ],
      },
    },
  });

  const projectEcommerce = await prisma.project.create({
    data: {
      name: 'E-commerce Toko Batik Laras',
      description: 'Toko online e-commerce untuk katalog dan penjualan produk batik tradisional nusantara.',
      budget: 25000000,
      clientId: clientBatik.id,
      pmId: pmRaka.id,
      startDate: new Date('2026-08-01'),
      deadline: new Date('2026-10-31'),
      status: 'done',
      members: {
        create: [
          { userId: devBagas.id },
          { userId: devDimas.id },
        ],
      },
    },
  });

  // 4. Seed Tasks (4-6 task per project)
  console.log('Membuat daftar tugas (tasks)...');
  await prisma.task.createMany({
    data: [
      // Tasks untuk Aplikasi kasir web (on_progress)
      {
        projectId: projectKasir.id,
        assignedTo: devBagas.id,
        title: 'Desain skema database transaksi POS',
        description: 'Buat tabel transaksi, item transaksi, dan pembayaran',
        priority: 'high',
        status: 'done',
        dueDate: new Date('2026-10-15'),
      },
      {
        projectId: projectKasir.id,
        assignedTo: devBagas.id,
        title: 'API endpoint pembuatan transaksi penjualan',
        description: 'Endpoint POST /api/transactions beserta validasi stok',
        priority: 'high',
        status: 'in_progress',
        dueDate: new Date('2026-12-05'),
      },
      {
        projectId: projectKasir.id,
        assignedTo: devCitra.id,
        title: 'UI antarmuka kasir (POS interface)',
        description: 'Tampilan grid produk, keranjang belanja, dan kalkulasi kembalian',
        priority: 'medium',
        status: 'in_progress',
        dueDate: new Date('2026-12-08'),
      },
      {
        projectId: projectKasir.id,
        assignedTo: devCitra.id,
        title: 'Integrasi cetak struk thermal',
        description: 'Modul cetak struk via bluetooth printer / web print API',
        priority: 'low',
        status: 'todo',
        dueDate: new Date('2026-12-12'),
      },
      {
        projectId: projectKasir.id,
        assignedTo: devBagas.id,
        title: 'Laporan ringkasan penjualan harian',
        description: 'Export laporan kasir harian ke format PDF & Excel',
        priority: 'medium',
        status: 'todo',
        dueDate: new Date('2026-12-14'),
      },

      // Tasks untuk Sistem antrean pasien (planning)
      {
        projectId: projectAntrean.id,
        assignedTo: devCitra.id,
        title: 'Analisis kebutuhan alur poli klinik',
        description: 'Wawancara kebutuhan alur antrean dokter umum & gigi',
        priority: 'medium',
        status: 'done',
        dueDate: new Date('2026-11-20'),
      },
      {
        projectId: projectAntrean.id,
        assignedTo: devDimas.id,
        title: 'Perancangan wireframe & UI flow pendaftaran',
        description: 'Desain layar monitor display antrean & antarmuka pendaftaran mandiri',
        priority: 'high',
        status: 'in_progress',
        dueDate: new Date('2026-12-01'),
      },
      {
        projectId: projectAntrean.id,
        assignedTo: devDimas.id,
        title: 'Setup modul panggilan suara (Text-to-Speech)',
        description: 'Implementasi Web Speech API untuk pemanggilan nomor antrean',
        priority: 'low',
        status: 'todo',
        dueDate: new Date('2026-12-20'),
      },
      {
        projectId: projectAntrean.id,
        assignedTo: devCitra.id,
        title: 'Integrasi WhatsApp reminder antrean',
        description: 'Notifikasi nomor antrean mendekati giliran pasien via WhatsApp',
        priority: 'medium',
        status: 'todo',
        dueDate: new Date('2027-01-10'),
      },

      // Tasks untuk E-commerce Toko Batik Laras (done)
      {
        projectId: projectEcommerce.id,
        assignedTo: devBagas.id,
        title: 'Katalog produk & filter motif batik',
        description: 'Katalog responsif dengan filter kategori, bahan, dan harga',
        priority: 'high',
        status: 'done',
        dueDate: new Date('2026-08-25'),
      },
      {
        projectId: projectEcommerce.id,
        assignedTo: devDimas.id,
        title: 'Checkout & kalkulator ongkos kirim ekspedisi',
        description: 'Integrasi estimasi ongkir JNE/TIKI/SiCepat',
        priority: 'high',
        status: 'done',
        dueDate: new Date('2026-09-15'),
      },
      {
        projectId: projectEcommerce.id,
        assignedTo: devBagas.id,
        title: 'UAT dan migrasi data katalog awal',
        description: 'User acceptance testing bersama Ibu Larasati',
        priority: 'medium',
        status: 'done',
        dueDate: new Date('2026-10-25'),
      },
    ],
  });

  // 5. Seed Invoices (Fitur opsional/bonus)
  console.log('Membuat data invoice...');
  await prisma.invoice.create({
    data: {
      projectId: projectEcommerce.id,
      invoiceNumber: 'INV-2026-001',
      amount: 25000000,
      status: 'lunas',
      issuedDate: new Date('2026-10-31'),
    },
  });

  await prisma.invoice.create({
    data: {
      projectId: projectKasir.id,
      invoiceNumber: 'INV-2026-002',
      amount: 22500000,
      status: 'lunas',
      issuedDate: new Date('2026-10-05'),
    },
  });

  console.log('--- Seeding DevFlow Berhasil Selesai! ---');
  console.log('Akun Login Dummy (Password semua akun: password123):');
  console.log('Admin     : dewi@devflow.com');
  console.log('PM        : raka@devflow.com, sinta@devflow.com');
  console.log('Developer : bagas@devflow.com, citra@devflow.com, dimas@devflow.com');
}

main()
  .catch((e) => {
    console.error('Error saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
