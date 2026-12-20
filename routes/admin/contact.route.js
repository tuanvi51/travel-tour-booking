const router = require('express').Router();

const contactController = require("../../controllers/admin/contact.controller");
const permissionMiddleware = require("../../middlewares/admin/permission.middleware");

router.get('/list', permissionMiddleware.requirePermission("contact-view"), contactController.list);

router.patch('/delete/:id', permissionMiddleware.requirePermission("contact-delete", "api"), contactController.deletePatch);

router.patch('/change-multi', permissionMiddleware.requirePermission("contact-delete", "api"), contactController.changeMultiPatch);

module.exports = router;
