const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'devflow_super_secret_jwt_key_2026');

      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
        },
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Pengguna tidak ditemukan dalam sistem',
        });
      }

      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Akun Anda dinonaktifkan. Silakan hubungi administrator',
        });
      }

      req.user = user;
      return next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Token otentikasi tidak valid atau telah kedaluwarsa',
      });
    }
  }

  return res.status(401).json({
    success: false,
    message: 'Akses ditolak. Header Authorization Bearer token diperlukan',
  });
};

module.exports = { protect };
