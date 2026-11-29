const { body } = require('express-validator');
const validateRequest = require('../middlewares/validateRequest');

const createInvoiceValidator = [
  body('projectId')
    .notEmpty().withMessage('ID proyek wajib diisi')
    .isInt({ min: 1 }).withMessage('ID proyek harus berupa angka valid'),
  body('invoiceNumber')
    .trim()
    .notEmpty().withMessage('Nomor invoice wajib diisi')
    .isLength({ max: 30 }).withMessage('Nomor invoice maksimal 30 karakter'),
  body('amount')
    .notEmpty().withMessage('Nominal tagihan invoice wajib diisi')
    .isFloat({ min: 0 }).withMessage('Nominal harus berupa angka positif'),
  body('status')
    .optional()
    .isIn(['belum_lunas', 'lunas']).withMessage('Status invoice harus "belum_lunas" atau "lunas"'),
  body('issuedDate')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('Format tanggal terbit tidak valid (YYYY-MM-DD)'),
  validateRequest,
];

const updateInvoiceStatusValidator = [
  body('status')
    .notEmpty().withMessage('Status invoice wajib diisi')
    .isIn(['belum_lunas', 'lunas']).withMessage('Status invoice harus "belum_lunas" atau "lunas"'),
  validateRequest,
];

module.exports = {
  createInvoiceValidator,
  updateInvoiceStatusValidator,
};
