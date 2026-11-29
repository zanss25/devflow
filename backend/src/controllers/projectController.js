const projectService = require('../services/projectService');

const getAllProjects = async (req, res, next) => {
  try {
    const result = await projectService.getAllProjects(req.query, req.user);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const getProjectById = async (req, res, next) => {
  try {
    const result = await projectService.getProjectById(req.params.id, req.user);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const createProject = async (req, res, next) => {
  try {
    const result = await projectService.createProject(req.body, req.user);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const result = await projectService.updateProject(req.params.id, req.body, req.user);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    const result = await projectService.deleteProject(req.params.id, req.user);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const addMember = async (req, res, next) => {
  try {
    const result = await projectService.addMember(req.params.id, req.body, req.user);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const removeMember = async (req, res, next) => {
  try {
    const result = await projectService.removeMember(req.params.id, req.params.userId, req.user);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const exportProjectCsv = async (req, res, next) => {
  try {
    const result = await projectService.exportProjectCsv(req.params.id, req.user);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.status(200).send(result.csv);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  exportProjectCsv,
};
