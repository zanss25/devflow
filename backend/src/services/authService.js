const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

const authService = {
  login: async ({ email, password }) => {
    if (!email || !password) {
      const error = new Error('Email dan password wajib diisi');
      error.statusCode = 400;
      throw error;
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user) {
      const error = new Error('Email atau password salah');
      error.statusCode = 401;
      throw error;
    }

    if (!user.isActive) {
      const error = new Error('Akun Anda telah dinonaktifkan. Silakan hubungi administrator.');
      error.statusCode = 403;
      throw error;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const error = new Error('Email atau password salah');
      error.statusCode = 401;
      throw error;
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'devflow_super_secret_jwt_key_2026',
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    return {
      success: true,
      message: 'Login berhasil',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  },

  logout: async () => {
    return {
      success: true,
      message: 'Logout berhasil',
    };
  },

  getProfile: async (userId) => {
    if (!userId) {
      const error = new Error('ID pengguna tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const user = await prisma.user.findUnique({
      where: { id: Number(userId) },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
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

  changePassword: async (userId, { oldPassword, newPassword }) => {
    if (!oldPassword || !newPassword) {
      const error = new Error('Password lama dan password baru wajib diisi');
      error.statusCode = 400;
      throw error;
    }

    const user = await prisma.user.findUnique({
      where: { id: Number(userId) },
    });

    if (!user) {
      const error = new Error('Pengguna tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      const error = new Error('Password lama tidak sesuai');
      error.statusCode = 400;
      throw error;
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: Number(userId) },
      data: { password: hashedPassword },
    });

    return {
      success: true,
      message: 'Password berhasil diperbarui',
    };
  },
};

module.exports = authService;
