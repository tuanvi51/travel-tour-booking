const router = require('express').Router();

const tourController = require("../../controllers/client/tour.controller");
const reviewValidate = require("../../validates/client/review.validate");

router.get('/detail/:slug', tourController.detail);
router.post('/review/:slug', reviewValidate.reviewPost, tourController.reviewPost);

module.exports = router;
