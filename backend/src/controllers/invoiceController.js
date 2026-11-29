const invoiceService = require('../services/invoiceService');

const getInvoicesByProject = async (req, res, next) => {
  try {
    const result = await invoiceService.getInvoicesByProject(req.params.projectId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const createInvoice = async (req, res, next) => {
  try {
    const result = await invoiceService.createInvoice(req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const updateInvoiceStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const result = await invoiceService.updateInvoiceStatus(req.params.id, status);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getInvoicesByProject,
  createInvoice,
  updateInvoiceStatus,
};
