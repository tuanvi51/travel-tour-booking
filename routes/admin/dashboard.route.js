const router = require('express').Router();

const dashboardController = require("../../controllers/admin/dashboard.controller");
const permissionMiddleware = require("../../middlewares/admin/permission.middleware");

router.get('/', permissionMiddleware.requirePermission("dashboard-view"), dashboardController.dashboard);

router.post('/revenue-chart', permissionMiddleware.requirePermission("dashboard-view", "api"), dashboardController.revenueChartPost);

module.exports = router;
