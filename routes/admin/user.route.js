const router = require('express').Router();
const multer = require('multer');

const userController = require("../../controllers/admin/user.controller");
const userValidate = require("../../validates/admin/user.validate");
const cloudinaryHelper = require("../../helpers/cloudinary.helper");
const permissionMiddleware = require("../../middlewares/admin/permission.middleware");

const upload = multer({ storage: cloudinaryHelper.storage });

router.get('/list', permissionMiddleware.requirePermission("user-view"), userController.list);

router.get('/edit/:id', permissionMiddleware.requirePermission("user-edit"), userController.edit);

router.patch(
  '/edit/:id',
  permissionMiddleware.requirePermission("user-edit", "api"),
  upload.single("avatar"),
  userValidate.editPatch,
  userController.editPatch
);

router.patch('/delete/:id', permissionMiddleware.requirePermission("user-delete", "api"), userController.deletePatch);

router.patch('/change-multi', permissionMiddleware.requirePermission(["user-edit", "user-delete"], "api"), userController.changeMultiPatch);

module.exports = router;
