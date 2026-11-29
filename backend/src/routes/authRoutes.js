const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');
const { loginValidator, changePasswordValidator } = require('../validators/authValidator');

router.post('/login', loginValidator, authController.login);
router.post('/logout', protect, authController.logout);
router.get('/me', protect, authController.getProfile);
router.patch('/change-password', protect, changePasswordValidator, authController.changePassword);

module.exports = router;
