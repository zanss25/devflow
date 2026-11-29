const { body } = require('express-validator');
const validateRequest = require('../middlewares/validateRequest');

const createUserValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Nama pengguna wajib diisi')
    .isLength({ max: 100 }).withMessage('Nama maksimal 100 karakter'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email wajib diisi')
    .isEmail().withMessage('Format email tidak valid')
    .isLength({ max: 100 }).withMessage('Email maksimal 100 karakter'),
  body('password')
    .notEmpty().withMessage('Password wajib diisi')
    .isLength({ min: 6 }).withMessage('Password minimal 6 karakter'),
  body('role')
    .optional()
    .isIn(['admin', 'pm', 'developer']).withMessage('Role harus bernilai: admin, pm, atau developer'),
  validateRequest,
];

const updateUserValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty().withMessage('Nama tidak boleh kosong')
    .isLength({ max: 100 }).withMessage('Nama maksimal 100 karakter'),
  body('email')
    .optional()
    .trim()
    .isEmail().withMessage('Format email tidak valid'),
  body('password')
    .optional()
    .isLength({ min: 6 }).withMessage('Password baru minimal 6 karakter'),
  body('role')
    .optional()
    .isIn(['admin', 'pm', 'developer']).withMessage('Role harus bernilai: admin, pm, atau developer'),
  body('isActive')
    .optional()
    .isBoolean().withMessage('isActive harus bertipe boolean'),
  validateRequest,
];

module.exports = {
  createUserValidator,
  updateUserValidator,
};
