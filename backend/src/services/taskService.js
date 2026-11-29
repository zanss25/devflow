const prisma = require('../config/prisma');

const taskService = {
  getTasksByProject: async (projectId, user = {}) => {
    const pId = Number(projectId);
    if (isNaN(pId)) {
      const error = new Error('ID proyek tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const project = await prisma.project.findUnique({
      where: { id: pId },
      include: {
        members: { select: { userId: true } },
      },
    });

    if (!project) {
      const error = new Error('Proyek tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    // Pembatasan akses proyek
    if (user.role === 'pm' && project.pmId !== user.id) {
      const error = new Error('Anda tidak memiliki akses ke task pada proyek ini');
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

    const tasks = await prisma.task.findMany({
      where: { projectId: pId },
      include: {
        assignee: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Kelompokkan dalam format kolom Kanban Board (FR-14: To Do, In Progress, Done)
    const board = {
      todo: tasks.filter((t) => t.status === 'todo'),
      in_progress: tasks.filter((t) => t.status === 'in_progress'),
      done: tasks.filter((t) => t.status === 'done'),
    };

    return {
      success: true,
      total: tasks.length,
      board,
      data: tasks,
    };
  },

  getTaskById: async (id, user = {}) => {
    const taskId = Number(id);
    if (isNaN(taskId)) {
      const error = new Error('ID task tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          select: { id: true, name: true, pmId: true },
        },
        assignee: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!task) {
      const error = new Error('Data task tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    return {
      success: true,
      data: task,
    };
  },

  createTask: async ({ projectId, assignedTo, title, description, priority, status, dueDate }, user = {}) => {
    if (!title || !projectId) {
      const error = new Error('Judul task dan ID proyek wajib diisi');
      error.statusCode = 400;
      throw error;
    }

    const pId = Number(projectId);
    const project = await prisma.project.findUnique({
      where: { id: pId },
    });

    if (!project) {
      const error = new Error('Proyek tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    // Otorisasi: Admin atau PM proyek bersangkutan (Bagian 3)
    if (user.role === 'pm' && project.pmId !== user.id) {
      const error = new Error('Anda hanya dapat menambahkan task pada proyek yang Anda kelola');
      error.statusCode = 403;
      throw error;
    }

    let assigneeId = null;
    if (assignedTo) {
      const targetUser = await prisma.user.findUnique({
        where: { id: Number(assignedTo) },
      });
      if (!targetUser || !targetUser.isActive) {
        const error = new Error('Developer penanggung jawab tidak valid atau nonaktif');
        error.statusCode = 400;
        throw error;
      }
      assigneeId = Number(assignedTo);
    }

    const validPriority = ['low', 'medium', 'high'];
    const taskPriority = priority && validPriority.includes(priority.toLowerCase())
      ? priority.toLowerCase()
      : 'medium';

    const validStatus = ['todo', 'in_progress', 'done'];
    const taskStatus = status && validStatus.includes(status.toLowerCase())
      ? status.toLowerCase()
      : 'todo';

    const newTask = await prisma.task.create({
      data: {
        projectId: pId,
        assignedTo: assigneeId,
        title: title.trim(),
        description: description ? description.trim() : null,
        priority: taskPriority,
        status: taskStatus,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
      include: {
        assignee: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return {
      success: true,
      message: 'Task baru berhasil ditambahkan',
      data: newTask,
    };
  },

  updateTask: async (id, data, user = {}) => {
    const taskId = Number(id);
    if (isNaN(taskId)) {
      const error = new Error('ID task tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { project: true },
    });

    if (!task) {
      const error = new Error('Data task tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (user.role === 'pm' && task.project.pmId !== user.id) {
      const error = new Error('Anda hanya dapat mengubah task pada proyek yang Anda kelola');
      error.statusCode = 403;
      throw error;
    }

    const updateData = {};
    if (data.title) updateData.title = data.title.trim();
    if (data.description !== undefined) updateData.description = data.description ? data.description.trim() : null;
    if (data.dueDate !== undefined) updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;

    if (data.priority) {
      const validPriority = ['low', 'medium', 'high'];
      if (!validPriority.includes(data.priority.toLowerCase())) {
        const error = new Error('Prioritas tidak valid (low, medium, high)');
        error.statusCode = 400;
        throw error;
      }
      updateData.priority = data.priority.toLowerCase();
    }

    if (data.status) {
      const validStatus = ['todo', 'in_progress', 'done'];
      if (!validStatus.includes(data.status.toLowerCase())) {
        const error = new Error('Status tidak valid (todo, in_progress, done)');
        error.statusCode = 400;
        throw error;
      }
      updateData.status = data.status.toLowerCase();
    }

    if (data.assignedTo !== undefined) {
      if (data.assignedTo === null || data.assignedTo === '') {
        updateData.assignedTo = null;
      } else {
        const targetUser = await prisma.user.findUnique({
          where: { id: Number(data.assignedTo) },
        });
        if (!targetUser) {
          const error = new Error('User penanggung jawab tidak ditemukan');
          error.statusCode = 404;
          throw error;
        }
        updateData.assignedTo = Number(data.assignedTo);
      }
    }

    const updated = await prisma.task.update({
      where: { id: taskId },
      data: updateData,
      include: {
        assignee: { select: { id: true, name: true, email: true } },
      },
    });

    return {
      success: true,
      message: 'Data task berhasil diperbarui',
      data: updated,
    };
  },

  updateTaskStatus: async (id, status, user = {}) => {
    const taskId = Number(id);
    if (isNaN(taskId) || !status) {
      const error = new Error('ID task dan status tujuan wajib diisi');
      error.statusCode = 400;
      throw error;
    }

    const validStatus = ['todo', 'in_progress', 'done'];
    const targetStatus = status.toLowerCase();
    if (!validStatus.includes(targetStatus)) {
      const error = new Error('Status harus bernilai: todo, in_progress, atau done');
      error.statusCode = 400;
      throw error;
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { project: true },
    });

    if (!task) {
      const error = new Error('Data task tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    // Validasi otorisasi perubahan status (Dokumen Bagian 3):
    // Admin: Ya
    // PM: Ya (pada proyek yang dikelolanya)
    // Developer: Ya (hanya task miliknya)
    if (user.role === 'pm' && task.project.pmId !== user.id) {
      const error = new Error('Anda hanya dapat mengubah status task pada proyek Anda');
      error.statusCode = 403;
      throw error;
    }

    if (user.role === 'developer' && task.assignedTo !== user.id) {
      const error = new Error('Developer hanya dapat mengubah status task miliknya sendiri');
      error.statusCode = 403;
      throw error;
    }

    const updated = await prisma.task.update({
      where: { id: taskId },
      data: { status: targetStatus },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
      },
    });

    return {
      success: true,
      message: `Status task berhasil diubah menjadi '${targetStatus}'`,
      data: updated,
    };
  },

  deleteTask: async (id, user = {}) => {
    const taskId = Number(id);
    if (isNaN(taskId)) {
      const error = new Error('ID task tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { project: true },
    });

    if (!task) {
      const error = new Error('Data task tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (user.role === 'pm' && task.project.pmId !== user.id) {
      const error = new Error('Anda hanya dapat menghapus task pada proyek Anda');
      error.statusCode = 403;
      throw error;
    }

    await prisma.task.delete({
      where: { id: taskId },
    });

    return {
      success: true,
      message: 'Task berhasil dihapus',
    };
  },
};

module.exports = taskService;
