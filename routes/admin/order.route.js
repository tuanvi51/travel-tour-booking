const router = require('express').Router();

const orderController = require("../../controllers/admin/order.controller");
const orderValidate = require("../../validates/admin/order.validate");
const permissionMiddleware = require("../../middlewares/admin/permission.middleware");

router.get('/list', permissionMiddleware.requirePermission("order-view"), orderController.list);

router.get('/edit/:id', permissionMiddleware.requirePermission("order-edit"), orderController.edit);

router.patch('/edit/:id', permissionMiddleware.requirePermission("order-edit", "api"), orderValidate.editPatch, orderController.editPatch);

router.patch('/delete/:id', permissionMiddleware.requirePermission("order-delete", "api"), orderController.deletePatch);

router.get('/trash', permissionMiddleware.requirePermission("order-trash"), orderController.trash);

router.patch('/undo/:id', permissionMiddleware.requirePermission("order-trash", "api"), orderController.undoPatch);

router.patch('/delete-destroy/:id', permissionMiddleware.requirePermission("order-trash", "api"), orderController.deleteDestroyPatch);

router.patch('/trash/change-multi', permissionMiddleware.requirePermission("order-trash", "api"), orderController.trashChangeMultiPatch);

module.exports = router;
