const dashboardService = require('../services/dashboardService');

const getSummary = async (req, res, next) => {
  try {
    const result = await dashboardService.getSummary(req.user);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const getCharts = async (req, res, next) => {
  try {
    const result = await dashboardService.getCharts(req.user);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSummary,
  getCharts,
};
