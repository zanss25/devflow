const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

router.use(protect);

// Tambah task (Admin & PM proyeknya)
router.post('/', authorize('admin', 'pm'), (req, res) => {
  res.json({ message: 'Tambah Task Baru' });
});

// Ubah detail task (Admin & PM proyeknya)
router.put('/:id', authorize('admin', 'pm'), (req, res) => {
  res.json({ message: 'Ubah Data Task' });
});

// Ubah status task (Admin, PM proyeknya, Developer pemegang task)
router.patch('/:id/status', (req, res) => {
  res.json({ message: 'Ubah Status Task (todo/in_progress/done)' });
});

// Hapus task (Admin & PM proyeknya)
router.delete('/:id', authorize('admin', 'pm'), (req, res) => {
  res.json({ message: 'Hapus Task' });
});

module.exports = router;
