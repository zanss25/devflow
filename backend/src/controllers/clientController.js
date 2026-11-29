const clientService = require('../services/clientService');

const getAllClients = async (req, res, next) => {
  try {
    const result = await clientService.getAllClients(req.query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const getClientById = async (req, res, next) => {
  try {
    const result = await clientService.getClientById(req.params.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const createClient = async (req, res, next) => {
  try {
    const result = await clientService.createClient(req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const updateClient = async (req, res, next) => {
  try {
    const result = await clientService.updateClient(req.params.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const deleteClient = async (req, res, next) => {
  try {
    const result = await clientService.deleteClient(req.params.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllClients,
  getClientById,
  createClient,
  updateClient,
  deleteClient,
};
