const router = require('express').Router();
const couponController = require("../../controllers/client/coupon.controller");

router.post('/check', couponController.checkPost);

module.exports = router;
