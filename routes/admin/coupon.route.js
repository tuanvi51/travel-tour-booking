const router = require('express').Router();
const couponController = require("../../controllers/admin/coupon.controller");
const couponValidate = require("../../validates/admin/coupon.validate");
const permissionMiddleware = require("../../middlewares/admin/permission.middleware");

router.get('/list', permissionMiddleware.requirePermission("coupon-view"), couponController.list);

router.get('/create', permissionMiddleware.requirePermission("coupon-create"), couponController.create);

router.post('/create', permissionMiddleware.requirePermission("coupon-create", "api"), couponValidate.createPost, couponController.createPost);

router.get('/edit/:id', permissionMiddleware.requirePermission("coupon-edit"), couponController.edit);

router.patch('/edit/:id', permissionMiddleware.requirePermission("coupon-edit", "api"), couponValidate.createPost, couponController.editPatch);

router.patch('/delete/:id', permissionMiddleware.requirePermission("coupon-delete", "api"), couponController.deletePatch);

router.patch('/change-multi', permissionMiddleware.requirePermission(["coupon-edit", "coupon-delete"], "api"), couponController.changeMultiPatch);

module.exports = router;
