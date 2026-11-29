const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

router.use(protect);

// Lihat klien (Semua role login: Admin, PM, Developer)
router.get('/', (req, res) => {
  res.json({ message: 'Daftar Klien' });
});

// Kelola klien (Admin & PM)
router.post('/', authorize('admin', 'pm'), (req, res) => {
  res.json({ message: 'Tambah Klien Baru' });
});

router.put('/:id', authorize('admin', 'pm'), (req, res) => {
  res.json({ message: 'Ubah Data Klien' });
});

router.delete('/:id', authorize('admin', 'pm'), (req, res) => {
  res.json({ message: 'Hapus Klien' });
});

module.exports = router;
