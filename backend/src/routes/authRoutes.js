const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');

// Endpoint autentikasi (Login, Logout, Current User)
router.post('/login', (req, res) => {
  res.json({ message: 'Auth Login Endpoint' });
});

router.post('/logout', protect, (req, res) => {
  res.json({ message: 'Auth Logout Endpoint' });
});

router.get('/me', protect, (req, res) => {
  res.json({ success: true, data: req.user });
});

module.exports = router;
