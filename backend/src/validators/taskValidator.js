const { body } = require('express-validator');
const validateRequest = require('../middlewares/validateRequest');

const createTaskValidator = [
  body('title')
    .trim()
    .notEmpty().withMessage('Judul task wajib diisi')
    .isLength({ max: 150 }).withMessage('Judul task maksimal 150 karakter'),
  body('projectId')
    .notEmpty().withMessage('ID proyek wajib diisi')
    .isInt({ min: 1 }).withMessage('ID proyek harus berupa angka valid'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high']).withMessage('Prioritas harus: low, medium, atau high'),
  body('status')
    .optional()
    .isIn(['todo', 'in_progress', 'done']).withMessage('Status harus: todo, in_progress, atau done'),
  body('assignedTo')
    .optional({ nullable: true })
    .isInt({ min: 1 }).withMessage('Developer penanggung jawab harus berupa ID user yang valid'),
  body('dueDate')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('Format due date tidak valid (YYYY-MM-DD)'),
  validateRequest,
];

const updateTaskValidator = [
  body('title')
    .optional()
    .trim()
    .notEmpty().withMessage('Judul task tidak boleh kosong')
    .isLength({ max: 150 }).withMessage('Judul task maksimal 150 karakter'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high']).withMessage('Prioritas harus: low, medium, atau high'),
  body('status')
    .optional()
    .isIn(['todo', 'in_progress', 'done']).withMessage('Status harus: todo, in_progress, atau done'),
  body('dueDate')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('Format due date tidak valid (YYYY-MM-DD)'),
  validateRequest,
];

const updateTaskStatusValidator = [
  body('status')
    .notEmpty().withMessage('Status tujuan wajib diisi')
    .isIn(['todo', 'in_progress', 'done']).withMessage('Status harus bernilai: todo, in_progress, atau done'),
  validateRequest,
];

module.exports = {
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
};
