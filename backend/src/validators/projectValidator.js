const { body } = require('express-validator');
const validateRequest = require('../middlewares/validateRequest');

const createProjectValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Nama proyek wajib diisi')
    .isLength({ max: 150 }).withMessage('Nama proyek maksimal 150 karakter'),
  body('clientId')
    .notEmpty().withMessage('Klien pemilik proyek wajib dipilih')
    .isInt({ min: 1 }).withMessage('ID klien harus berupa angka positif'),
  body('budget')
    .notEmpty().withMessage('Budget nilai kontrak proyek wajib diisi')
    .isFloat({ min: 0 }).withMessage('Budget harus berupa angka positif'),
  body('startDate')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('Format tanggal mulai harus berupa tanggal yang valid (YYYY-MM-DD)'),
  body('deadline')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('Format deadline harus berupa tanggal yang valid (YYYY-MM-DD)')
    .custom((deadline, { req }) => {
      if (req.body.startDate && deadline) {
        if (new Date(deadline) < new Date(req.body.startDate)) {
          throw new Error('Deadline tidak boleh lebih awal dari tanggal mulai proyek');
        }
      }
      return true;
    }),
  body('status')
    .optional()
    .isIn(['planning', 'on_progress', 'done']).withMessage('Status proyek harus: planning, on_progress, atau done'),
  body('memberIds')
    .optional()
    .isArray().withMessage('memberIds harus berupa array dari ID user developer'),
  validateRequest,
];

const updateProjectValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty().withMessage('Nama proyek tidak boleh kosong')
    .isLength({ max: 150 }).withMessage('Nama proyek maksimal 150 karakter'),
  body('clientId')
    .optional()
    .isInt({ min: 1 }).withMessage('ID klien harus berupa angka valid'),
  body('budget')
    .optional()
    .isFloat({ min: 0 }).withMessage('Budget harus berupa angka positif'),
  body('startDate')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('Format tanggal mulai tidak valid'),
  body('deadline')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('Format deadline tidak valid')
    .custom((deadline, { req }) => {
      if (req.body.startDate && deadline) {
        if (new Date(deadline) < new Date(req.body.startDate)) {
          throw new Error('Deadline tidak boleh lebih awal dari tanggal mulai proyek');
        }
      }
      return true;
    }),
  body('status')
    .optional()
    .isIn(['planning', 'on_progress', 'done']).withMessage('Status proyek harus: planning, on_progress, atau done'),
  validateRequest,
];

const memberValidator = [
  body('userId')
    .notEmpty().withMessage('User ID developer wajib diisi')
    .isInt({ min: 1 }).withMessage('User ID harus berupa angka valid'),
  validateRequest,
];

module.exports = {
  createProjectValidator,
  updateProjectValidator,
  memberValidator,
};
