const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const { createClientValidator, updateClientValidator } = require('../validators/clientValidator');

router.use(protect);

router.get('/', clientController.getAllClients);
router.get('/:id', clientController.getClientById);
router.post('/', authorize('admin', 'pm'), createClientValidator, clientController.createClient);
router.put('/:id', authorize('admin', 'pm'), updateClientValidator, clientController.updateClient);
router.delete('/:id', authorize('admin', 'pm'), clientController.deleteClient);

module.exports = router;
