const router = require('express').Router();
const multer = require('multer');

const cloudinaryHelper = require("../../helpers/cloudinary.helper");
const tourController = require("../../controllers/admin/tour.controller");
const tourValidate = require("../../validates/admin/tour.validate");
const permissionMiddleware = require("../../middlewares/admin/permission.middleware");

const upload = multer({ storage: cloudinaryHelper.storage });

router.get('/list', permissionMiddleware.requirePermission("tour-view"), tourController.list);

router.get('/create', permissionMiddleware.requirePermission("tour-create"), tourController.create);

router.post(
  '/create',
  permissionMiddleware.requirePermission("tour-create", "api"),
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'images', maxCount: 10 }
  ]),
  tourValidate.createPost,
  tourController.createPost
);

router.get('/trash', permissionMiddleware.requirePermission("tour-trash"), tourController.trash);

router.get('/edit/:id', permissionMiddleware.requirePermission("tour-edit"), tourController.edit);

router.patch(
  '/edit/:id',
  permissionMiddleware.requirePermission("tour-edit", "api"),
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'images', maxCount: 10 }
  ]),
  tourValidate.createPost,
  tourController.editPatch
);

router.patch('/delete/:id', permissionMiddleware.requirePermission("tour-delete", "api"), tourController.deletePatch);

router.patch('/change-multi', permissionMiddleware.requirePermission(["tour-edit", "tour-delete"], "api"), tourController.changeMultiPatch);

router.patch('/undo/:id', permissionMiddleware.requirePermission("tour-trash", "api"), tourController.undoPatch);

router.patch('/delete-destroy/:id', permissionMiddleware.requirePermission("tour-trash", "api"), tourController.deleteDestroyPatch);

router.patch('/trash/change-multi', permissionMiddleware.requirePermission("tour-trash", "api"), tourController.trashChangeMultiPatch);

module.exports = router;
