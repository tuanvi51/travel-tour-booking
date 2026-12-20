const router = require('express').Router();

const homeController = require("../../controllers/client/home.controller");

router.get('/', homeController.home);
router.get('/contact', homeController.contact);
router.get('/terms', homeController.terms);
router.get('/privacy', homeController.privacy);

module.exports = router;
