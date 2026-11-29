const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoiceController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const {
  createInvoiceValidator,
  updateInvoiceStatusValidator,
} = require('../validators/invoiceValidator');

router.use(protect);

router.get('/project/:projectId', invoiceController.getInvoicesByProject);
router.post('/', authorize('admin', 'pm'), createInvoiceValidator, invoiceController.createInvoice);
router.patch('/:id/status', authorize('admin', 'pm'), updateInvoiceStatusValidator, invoiceController.updateInvoiceStatus);

module.exports = router;
