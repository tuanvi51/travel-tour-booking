const router = require('express').Router();
const couponController = require("../../controllers/admin/coupon.controller");
const couponValidate = require("../../validates/admin/coupon.validate");

router.get('/list', couponController.list);

router.get('/create', couponController.create);

router.post('/create', couponValidate.createPost, couponController.createPost);

router.get('/edit/:id', couponController.edit);

router.patch('/edit/:id', couponValidate.createPost, couponController.editPatch);

router.patch('/delete/:id', couponController.deletePatch);

router.patch('/change-multi', couponController.changeMultiPatch);

module.exports = router;
