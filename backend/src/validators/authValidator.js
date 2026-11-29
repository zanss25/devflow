const { body } = require('express-validator');
const validateRequest = require('../middlewares/validateRequest');

const loginValidator = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email wajib diisi')
    .isEmail().withMessage('Format email tidak valid'),
  body('password')
    .notEmpty().withMessage('Password wajib diisi'),
  validateRequest,
];

const changePasswordValidator = [
  body('oldPassword')
    .notEmpty().withMessage('Password lama wajib diisi'),
  body('newPassword')
    .notEmpty().withMessage('Password baru wajib diisi')
    .isLength({ min: 6 }).withMessage('Password baru minimal 6 karakter'),
  validateRequest,
];

module.exports = {
  loginValidator,
  changePasswordValidator,
};
