const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const {
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
} = require('../validators/taskValidator');

router.use(protect);

router.get('/project/:projectId', taskController.getTasksByProject);
router.get('/:id', taskController.getTaskById);
router.post('/', authorize('admin', 'pm'), createTaskValidator, taskController.createTask);
router.put('/:id', authorize('admin', 'pm'), updateTaskValidator, taskController.updateTask);
router.patch('/:id/status', updateTaskStatusValidator, taskController.updateTaskStatus);
router.delete('/:id', authorize('admin', 'pm'), taskController.deleteTask);

module.exports = router;
