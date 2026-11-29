const { body } = require('express-validator');
const validateRequest = require('../middlewares/validateRequest');

const createClientValidator = [
  body('companyName')
    .trim()
    .notEmpty().withMessage('Nama perusahaan klien wajib diisi')
    .isLength({ max: 150 }).withMessage('Nama perusahaan maksimal 150 karakter'),
  body('contactName')
    .trim()
    .notEmpty().withMessage('Nama kontak person wajib diisi')
    .isLength({ max: 100 }).withMessage('Nama kontak person maksimal 100 karakter'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email klien wajib diisi')
    .isEmail().withMessage('Format email tidak valid'),
  body('phone')
    .trim()
    .notEmpty().withMessage('Nomor telepon klien wajib diisi')
    .isLength({ max: 20 }).withMessage('Nomor telepon maksimal 20 digit'),
  body('status')
    .optional()
    .isIn(['aktif', 'nonaktif']).withMessage('Status klien harus "aktif" atau "nonaktif"'),
  validateRequest,
];

const updateClientValidator = [
  body('companyName')
    .optional()
    .trim()
    .notEmpty().withMessage('Nama perusahaan tidak boleh kosong')
    .isLength({ max: 150 }).withMessage('Nama perusahaan maksimal 150 karakter'),
  body('contactName')
    .optional()
    .trim()
    .notEmpty().withMessage('Nama kontak tidak boleh kosong'),
  body('email')
    .optional()
    .trim()
    .isEmail().withMessage('Format email tidak valid'),
  body('phone')
    .optional()
    .trim()
    .notEmpty().withMessage('Nomor telepon tidak boleh kosong'),
  body('status')
    .optional()
    .isIn(['aktif', 'nonaktif']).withMessage('Status klien harus "aktif" atau "nonaktif"'),
  validateRequest,
];

module.exports = {
  createClientValidator,
  updateClientValidator,
};
