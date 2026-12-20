const router = require("express").Router();
const multer = require("multer");

const userController = require("../../controllers/client/user.controller");
const userValidate = require("../../validates/client/user.validate");
const userMiddleware = require("../../middlewares/client/user.middleware");
const cloudinaryHelper = require("../../helpers/cloudinary.helper");

const upload = multer({ storage: cloudinaryHelper.storage });

router.get("/register", userController.register);
router.post("/register", userValidate.registerPost, userController.registerPost);

router.get("/login", userController.login);
router.post("/login", userValidate.loginPost, userController.loginPost);

router.post("/logout", userController.logoutPost);

router.get("/profile", userMiddleware.requireAuth("page"), userController.profile);
router.patch("/profile", userMiddleware.requireAuth("api"), upload.single("avatar"), userValidate.profilePatch, userController.profilePatch);

router.get("/orders", userMiddleware.requireAuth("page"), userController.orders);

module.exports = router;
