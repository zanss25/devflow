const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');

const userService = {
  getAllUsers: async () => {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: {
            managedProjects: true,
            assignedTasks: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      data: users,
    };
  },

  getUserById: async (id) => {
    const userId = Number(id);
    if (isNaN(userId)) {
      const error = new Error('ID pengguna tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        managedProjects: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        assignedTasks: {
          select: {
            id: true,
            title: true,
            status: true,
            priority: true,
            dueDate: true,
          },
        },
      },
    });

    if (!user) {
      const error = new Error('Pengguna tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    return {
      success: true,
      data: user,
    };
  },

  createUser: async ({ name, email, password, role }) => {
    if (!name || !email || !password) {
      const error = new Error('Nama, email, dan password wajib diisi');
      error.statusCode = 400;
      throw error;
    }

    const validRoles = ['admin', 'pm', 'developer'];
    const userRole = role ? role.toLowerCase() : 'developer';
    if (!validRoles.includes(userRole)) {
      const error = new Error(`Role tidak valid. Pilihan: ${validRoles.join(', ')}`);
      error.statusCode = 400;
      throw error;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      const error = new Error('Email sudah terdaftar dalam sistem');
      error.statusCode = 409;
      throw error;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: userRole,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return {
      success: true,
      message: 'Pengguna baru berhasil ditambahkan',
      data: newUser,
    };
  },

  updateUser: async (id, { name, email, password, role, isActive }) => {
    const userId = Number(id);
    if (isNaN(userId)) {
      const error = new Error('ID pengguna tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      const error = new Error('Pengguna tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    const updateData = {};

    if (name) updateData.name = name.trim();
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);

    if (role) {
      const validRoles = ['admin', 'pm', 'developer'];
      const userRole = role.toLowerCase();
      if (!validRoles.includes(userRole)) {
        const error = new Error(`Role tidak valid. Pilihan: ${validRoles.join(', ')}`);
        error.statusCode = 400;
        throw error;
      }
      updateData.role = userRole;
    }

    if (email) {
      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail !== existingUser.email) {
        const emailExists = await prisma.user.findUnique({
          where: { email: normalizedEmail },
        });
        if (emailExists) {
          const error = new Error('Email sudah digunakan oleh akun lain');
          error.statusCode = 409;
          throw error;
        }
        updateData.email = normalizedEmail;
      }
    }

    if (password && password.trim() !== '') {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return {
      success: true,
      message: 'Data pengguna berhasil diperbarui',
      data: updatedUser,
    };
  },

  toggleUserStatus: async (id) => {
    const userId = Number(id);
    if (isNaN(userId)) {
      const error = new Error('ID pengguna tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      const error = new Error('Pengguna tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isActive: !existingUser.isActive },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    return {
      success: true,
      message: `Status pengguna berhasil diubah menjadi ${updated.isActive ? 'Aktif' : 'Nonaktif'}`,
      data: updated,
    };
  },

  deleteUser: async (id) => {
    const userId = Number(id);
    if (isNaN(userId)) {
      const error = new Error('ID pengguna tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      const error = new Error('Pengguna tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    return {
      success: true,
      message: 'Pengguna berhasil dihapus',
    };
  },
};

module.exports = userService;
