const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// Manajemen pengguna (Hanya Admin)
router.use(protect);
router.use(authorize('admin'));

router.get('/', (req, res) => {
  res.json({ message: 'Daftar Pengguna (Admin Only)' });
});

module.exports = router;
