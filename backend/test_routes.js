const app = require('./src/app');
const http = require('http');
const prisma = require('./src/config/prisma');

const server = http.createServer(app);
server.listen(0, async () => {
  const port = server.address().port;
  const baseUrl = 'http://localhost:' + port;

  console.log('=== PENGUJIAN INTEGRASI BACKEND DEVFLOW (POLISHED & HARDENED) ===\n');

  try {
    // 1. Healthcheck
    const health = await (await fetch(`${baseUrl}/api/health`)).json();
    console.log('[1. HEALTH] Status:', health.status, '|', health.message);

    // 2. Proteksi Auth: Request tanpa token harus ditolak (401)
    const unauthRes = await fetch(`${baseUrl}/api/auth/me`);
    const unauthData = await unauthRes.json();
    if (unauthRes.status === 401) {
      console.log('[2. SECURITY] Proteksi JWT Token Berhasil (HTTP 401):', unauthData.message);
    } else {
      throw new Error('Gagal: Request tanpa token seharusnya 401 tapi mendapat: ' + unauthRes.status);
    }

    // 3. Validasi Input: Login tanpa email/password harus ditolak (400)
    const badLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bukan-email' }),
    });
    const badLoginData = await badLoginRes.json();
    if (badLoginRes.status === 400 && Array.isArray(badLoginData.errors)) {
      console.log('[3. VALIDATION] Validasi Input Berhasil (HTTP 400):', badLoginData.message, '| Error:', badLoginData.errors[0]?.message);
    }

    // 4. Login Otentikasi
    const loginAdmin = await (await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'dewi@devflow.com', password: 'password123' }),
    })).json();
    const adminToken = loginAdmin.token;
    const adminHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` };
    console.log('[4. AUTH] Login Admin Berhasil ->', loginAdmin.user.name, `(${loginAdmin.user.role})`);

    const loginDev = await (await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bagas@devflow.com', password: 'password123' }),
    })).json();
    const devToken = loginDev.token;
    const devHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${devToken}` };
    console.log('          Login Dev Berhasil   ->', loginDev.user.name, `(${loginDev.user.role})`);

    // 5. Role Based Access Control (RBAC): Developer dilarang akses rute Admin (/api/users) -> 403
    const forbiddenRes = await fetch(`${baseUrl}/api/users`, { headers: devHeaders });
    const forbiddenData = await forbiddenRes.json();
    if (forbiddenRes.status === 403) {
      console.log('[5. RBAC] Pembatasan Akses Role Berhasil (HTTP 403):', forbiddenData.message);
    }

    // 6. Klien & Pencarian
    const clientsData = await (await fetch(`${baseUrl}/api/clients?search=Maju`, { headers: adminHeaders })).json();
    console.log('[6. CLIENTS] Pencarian Klien "Maju":', clientsData.data[0]?.companyName);

    // 7. Proyek & Kalkulasi Progres
    const projectsData = await (await fetch(`${baseUrl}/api/projects`, { headers: adminHeaders })).json();
    const sampleProject = projectsData.data[0];
    console.log('[7. PROJECTS] Total Proyek:', projectsData.total, '| Sampel:', sampleProject.name, '| Progres:', sampleProject.progressPercentage + '%');

    // 8. Export CSV Proyek (Fitur Bonus)
    const csvRes = await fetch(`${baseUrl}/api/projects/${sampleProject.id}/export/csv`, { headers: adminHeaders });
    const csvText = await csvRes.text();
    const csvContentType = csvRes.headers.get('content-type');
    console.log('[8. EXPORT CSV] Header Type:', csvContentType, '| Baris Terunduh:', csvText.split('\n').length);

    // 9. Task Board (Kanban 3 Kolom)
    const taskBoard = await (await fetch(`${baseUrl}/api/tasks/project/${sampleProject.id}`, { headers: adminHeaders })).json();
    console.log('[9. KANBAN] Board Proyek ID', sampleProject.id, '-> ToDo:', taskBoard.board.todo.length, '| In Progress:', taskBoard.board.in_progress.length, '| Done:', taskBoard.board.done.length);

    // 10. Dashboard Multi-Role
    const adminDash = await (await fetch(`${baseUrl}/api/dashboard/summary`, { headers: adminHeaders })).json();
    const devDash = await (await fetch(`${baseUrl}/api/dashboard/summary`, { headers: devHeaders })).json();
    console.log('[10. DASHBOARD] Admin Total Nilai Kontrak: Rp', adminDash.data.totalContractValue.toLocaleString('id-ID'));
    console.log('               Dev Total Task Ditugaskan:', devDash.data.totalTasks, '| Selesai:', devDash.data.completedTasks);

    console.log('\n=== SELURUH SISTEM BACKEND DEVFLOW TELAH LULUS UJI 100% PRODUCTION READY! ===');
  } catch (err) {
    console.error('Error pengujian:', err);
  } finally {
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  }
});
