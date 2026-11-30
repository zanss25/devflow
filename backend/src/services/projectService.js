const prisma = require('../config/prisma');

const projectService = {
  getAllProjects: async ({ search, status } = {}, user = {}) => {
    const where = {};

    // Pembatasan akses sesuai role (Dokumen Bagian 3)
    if (user.role === 'pm') {
      where.pmId = user.id;
    } else if (user.role === 'developer') {
      where.members = {
        some: { userId: user.id },
      };
    }

    // Filter pencarian nama proyek
    if (search && search.trim() !== '') {
      where.name = { contains: search.trim(), mode: 'insensitive' };
    }

    // Filter status proyek
    if (status && ['planning', 'on_progress', 'done'].includes(status.toLowerCase())) {
      where.status = status.toLowerCase();
    }

    const projects = await prisma.project.findMany({
      where,
      include: {
        client: {
          select: { id: true, companyName: true, contactName: true },
        },
        pm: {
          select: { id: true, name: true, email: true },
        },
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true, role: true },
            },
          },
        },
        tasks: {
          select: { id: true, status: true },
        },
        _count: {
          select: { tasks: true, members: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Hitung persentase progres (FR-11)
    const formattedProjects = projects.map((p) => {
      const totalTasks = p.tasks.length;
      const doneTasks = p.tasks.filter((t) => t.status === 'done').length;
      const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

      const { tasks, ...projectData } = p;
      return {
        ...projectData,
        totalTasks,
        doneTasks,
        progressPercentage: progress,
      };
    });

    return {
      success: true,
      total: formattedProjects.length,
      data: formattedProjects,
    };
  },

  getProjectById: async (id, user = {}) => {
    const projectId = Number(id);
    if (isNaN(projectId)) {
      const error = new Error('ID proyek tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        client: true,
        pm: {
          select: { id: true, name: true, email: true },
        },
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true, role: true },
            },
          },
        },
        tasks: {
          include: {
            assignee: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        invoices: {
          orderBy: { issuedDate: 'desc' },
        },
      },
    });

    if (!project) {
      const error = new Error('Data proyek tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    // Validasi otorisasi lihat detail sesuai role
    if (user.role === 'pm' && project.pmId !== user.id) {
      const error = new Error('Anda tidak memiliki izin untuk melihat proyek ini');
      error.statusCode = 403;
      throw error;
    }

    if (user.role === 'developer') {
      const isMember = project.members.some((m) => m.userId === user.id);
      if (!isMember) {
        const error = new Error('Anda bukan anggota tim dari proyek ini');
        error.statusCode = 403;
        throw error;
      }
    }

    const totalTasks = project.tasks.length;
    const doneTasks = project.tasks.filter((t) => t.status === 'done').length;
    const progressPercentage = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    return {
      success: true,
      data: {
        ...project,
        totalTasks,
        doneTasks,
        progressPercentage,
      },
    };
  },

  createProject: async (
    { name, description, clientId, pmId, budget, startDate, deadline, status, memberIds = [] },
    user = {}
  ) => {
    if (!name || !clientId || budget === undefined) {
      const error = new Error('Nama proyek, klien, dan budget wajib diisi');
      error.statusCode = 400;
      throw error;
    }

    const assignedPmId = user.role === 'pm' ? user.id : Number(pmId || user.id);

    // Pastikan klien ada
    const client = await prisma.client.findUnique({
      where: { id: Number(clientId) },
    });
    if (!client) {
      const error = new Error('Klien yang dipilih tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    // Pastikan PM ada dan role valid
    const pmUser = await prisma.user.findUnique({
      where: { id: assignedPmId },
    });
    if (!pmUser || !['pm', 'admin'].includes(pmUser.role)) {
      const error = new Error('Project Manager yang dipilih tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const validStatus = ['planning', 'on_progress', 'done'];
    const projectStatus = status && validStatus.includes(status.toLowerCase())
      ? status.toLowerCase()
      : 'planning';

    const project = await prisma.project.create({
      data: {
        name: name.trim(),
        description: description ? description.trim() : null,
        clientId: Number(clientId),
        pmId: assignedPmId,
        budget: Number(budget),
        startDate: startDate ? new Date(startDate) : null,
        deadline: deadline ? new Date(deadline) : null,
        status: projectStatus,
        members: {
          create: Array.isArray(memberIds)
            ? memberIds.map((uid) => ({ userId: Number(uid) }))
            : [],
        },
      },
      include: {
        client: { select: { id: true, companyName: true } },
        pm: { select: { id: true, name: true } },
        members: {
          include: { user: { select: { id: true, name: true } } },
        },
      },
    });

    return {
      success: true,
      message: 'Proyek baru berhasil dibuat',
      data: project,
    };
  },

  updateProject: async (id, data, user = {}) => {
    const projectId = Number(id);
    if (isNaN(projectId)) {
      const error = new Error('ID proyek tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const existing = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!existing) {
      const error = new Error('Data proyek tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    // PM hanya bisa ubah proyeknya sendiri
    if (user.role === 'pm' && existing.pmId !== user.id) {
      const error = new Error('Anda hanya dapat mengubah proyek yang Anda kelola');
      error.statusCode = 403;
      throw error;
    }

    const updateData = {};
    if (data.name) updateData.name = data.name.trim();
    if (data.description !== undefined) updateData.description = data.description ? data.description.trim() : null;
    if (data.budget !== undefined) updateData.budget = Number(data.budget);
    if (data.startDate !== undefined) updateData.startDate = data.startDate ? new Date(data.startDate) : null;
    if (data.deadline !== undefined) updateData.deadline = data.deadline ? new Date(data.deadline) : null;

    if (data.clientId) {
      const clientExists = await prisma.client.findUnique({ where: { id: Number(data.clientId) } });
      if (!clientExists) {
        const error = new Error('Klien tidak ditemukan');
        error.statusCode = 404;
        throw error;
      }
      updateData.clientId = Number(data.clientId);
    }

    if (data.status) {
      const validStatus = ['planning', 'on_progress', 'done'];
      if (!validStatus.includes(data.status.toLowerCase())) {
        const error = new Error('Status proyek tidak valid');
        error.statusCode = 400;
        throw error;
      }
      updateData.status = data.status.toLowerCase();
    }

    if (user.role === 'admin' && data.pmId) {
      updateData.pmId = Number(data.pmId);
    }

    // Update anggota tim (ProjectMember) jika memberIds dikirim
    if (Array.isArray(data.memberIds)) {
      const validMemberIds = data.memberIds.map(Number).filter((n) => !isNaN(n));
      // Hapus semua anggota lama, lalu pasang anggota baru
      await prisma.projectMember.deleteMany({ where: { projectId } });
      if (validMemberIds.length > 0) {
        await prisma.projectMember.createMany({
          data: validMemberIds.map((uid) => ({ projectId, userId: uid })),
          skipDuplicates: true,
        });
      }
    }

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: updateData,
      include: {
        client: { select: { id: true, companyName: true } },
        pm: { select: { id: true, name: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true, role: true } } },
        },
      },
    });

    return {
      success: true,
      message: 'Data proyek berhasil diperbarui',
      data: updated,
    };
  },

  deleteProject: async (id, user = {}) => {
    const projectId = Number(id);
    if (isNaN(projectId)) {
      const error = new Error('ID proyek tidak valid');
      error.statusCode = 400;
      throw error;
    }

    // Dokumen Bagian 3: Hapus proyek hanya hak akses Admin
    if (user.role !== 'admin') {
      const error = new Error('Hanya Admin yang berwenang menghapus proyek');
      error.statusCode = 403;
      throw error;
    }

    const existing = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!existing) {
      const error = new Error('Data proyek tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    await prisma.project.delete({
      where: { id: projectId },
    });

    return {
      success: true,
      message: 'Proyek beserta seluruh task terkait berhasil dihapus',
    };
  },

  addMember: async (projectId, { userId }, user = {}) => {
    const pId = Number(projectId);
    const uId = Number(userId);

    if (isNaN(pId) || isNaN(uId)) {
      const error = new Error('ID proyek atau ID user tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const project = await prisma.project.findUnique({
      where: { id: pId },
    });
    if (!project) {
      const error = new Error('Proyek tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (user.role === 'pm' && project.pmId !== user.id) {
      const error = new Error('Anda hanya dapat mengelola anggota pada proyek Anda');
      error.statusCode = 403;
      throw error;
    }

    const userToAdd = await prisma.user.findUnique({
      where: { id: uId },
    });
    if (!userToAdd || !userToAdd.isActive) {
      const error = new Error('User tidak ditemukan atau dalam status nonaktif');
      error.statusCode = 404;
      throw error;
    }

    const existingMember = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: { projectId: pId, userId: uId },
      },
    });

    if (existingMember) {
      const error = new Error('User sudah menjadi anggota pada proyek ini');
      error.statusCode = 409;
      throw error;
    }

    const member = await prisma.projectMember.create({
      data: {
        projectId: pId,
        userId: uId,
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    return {
      success: true,
      message: `${userToAdd.name} berhasil ditambahkan ke tim proyek`,
      data: member,
    };
  },

  removeMember: async (projectId, userId, user = {}) => {
    const pId = Number(projectId);
    const uId = Number(userId);

    if (isNaN(pId) || isNaN(uId)) {
      const error = new Error('ID proyek atau ID user tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const project = await prisma.project.findUnique({
      where: { id: pId },
    });
    if (!project) {
      const error = new Error('Proyek tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (user.role === 'pm' && project.pmId !== user.id) {
      const error = new Error('Anda hanya dapat menghapus anggota pada proyek Anda');
      error.statusCode = 403;
      throw error;
    }

    await prisma.projectMember.deleteMany({
      where: {
        projectId: pId,
        userId: uId,
      },
    });

    return {
      success: true,
      message: 'Anggota tim berhasil dikeluarkan dari proyek',
    };
  },

  exportProjectCsv: async (id, user = {}) => {
    const projectResult = await projectService.getProjectById(id, user);
    const project = projectResult.data;

    let csvContent = 'ID Task,Judul Task,Deskripsi,Prioritas,Status,Penanggung Jawab,Batas Waktu\n';
    project.tasks.forEach((t) => {
      const assigneeName = t.assignee ? t.assignee.name : 'Belum Ditugaskan';
      const dueDate = t.dueDate ? new Date(t.dueDate).toISOString().split('T')[0] : '-';
      const safeTitle = `"${(t.title || '').replace(/"/g, '""')}"`;
      const safeDesc = `"${(t.description || '').replace(/"/g, '""')}"`;
      csvContent += `${t.id},${safeTitle},${safeDesc},${t.priority},${t.status},"${assigneeName}",${dueDate}\n`;
    });

    const safeName = project.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    return {
      filename: `DevFlow_Project_${safeName}_Tasks.csv`,
      csv: csvContent,
      projectName: project.name,
    };
  },
};

module.exports = projectService;
