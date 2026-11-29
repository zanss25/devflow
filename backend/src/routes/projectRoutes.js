const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const {
  createProjectValidator,
  updateProjectValidator,
  memberValidator,
} = require('../validators/projectValidator');

router.use(protect);

router.get('/', projectController.getAllProjects);
router.get('/:id', projectController.getProjectById);
router.get('/:id/export/csv', projectController.exportProjectCsv);

router.post('/', authorize('admin', 'pm'), createProjectValidator, projectController.createProject);
router.put('/:id', authorize('admin', 'pm'), updateProjectValidator, projectController.updateProject);
router.delete('/:id', authorize('admin'), projectController.deleteProject);

// Kelola anggota tim proyek
router.post('/:id/members', authorize('admin', 'pm'), memberValidator, projectController.addMember);
router.delete('/:id/members/:userId', authorize('admin', 'pm'), projectController.removeMember);

module.exports = router;
