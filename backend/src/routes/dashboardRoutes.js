const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

// Ringkasan dashboard disesuaikan dengan role pengguna yang login
router.get('/summary', (req, res) => {
  res.json({ message: 'Dashboard Summary (Dynamic per Role)' });
});

module.exports = router;
