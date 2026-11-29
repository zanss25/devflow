const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

router.use(protect);

// Lihat proyek (Semua role sesuai cakupan: Admin semua, PM proyeknya, Dev proyek anggotanya)
router.get('/', (req, res) => {
  res.json({ message: 'Daftar Proyek' });
});

router.get('/:id', (req, res) => {
  res.json({ message: 'Detail Proyek' });
});

// Tambah & Ubah proyek (Admin & PM)
router.post('/', authorize('admin', 'pm'), (req, res) => {
  res.json({ message: 'Tambah Proyek' });
});

router.put('/:id', authorize('admin', 'pm'), (req, res) => {
  res.json({ message: 'Ubah Proyek' });
});

// Hapus proyek (Hanya Admin)
router.delete('/:id', authorize('admin'), (req, res) => {
  res.json({ message: 'Hapus Proyek (Admin Only)' });
});

module.exports = router;
