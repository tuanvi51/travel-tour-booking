const router = require('express').Router();
const multer = require('multer');

const categoryController = require("../../controllers/admin/category.controller");
const cloudinaryHelper = require("../../helpers/cloudinary.helper");
const categoryValidate = require("../../validates/admin/category.validate");
const permissionMiddleware = require("../../middlewares/admin/permission.middleware");

const upload = multer({ storage: cloudinaryHelper.storage });

router.get('/list', permissionMiddleware.requirePermission("category-view"), categoryController.list);

router.get('/create', permissionMiddleware.requirePermission("category-create"), categoryController.create);

router.post(
  '/create',
  permissionMiddleware.requirePermission("category-create", "api"),
  upload.single('avatar'),
  categoryValidate.createPost,
  categoryController.createPost
);

router.get('/edit/:id', permissionMiddleware.requirePermission("category-edit"), categoryController.edit);

router.patch(
  '/edit/:id',
  permissionMiddleware.requirePermission("category-edit", "api"),
  upload.single('avatar'),
  categoryValidate.createPost,
  categoryController.editPatch
);

router.patch('/delete/:id', permissionMiddleware.requirePermission("category-delete", "api"), categoryController.deletePatch);

router.patch('/change-multi', permissionMiddleware.requirePermission(["category-edit", "category-delete"], "api"), categoryController.changeMultiPatch);

router.get('/trash', permissionMiddleware.requirePermission("category-trash"), categoryController.trash);

router.patch('/undo/:id', permissionMiddleware.requirePermission("category-trash", "api"), categoryController.undoPatch);

router.patch('/delete-destroy/:id', permissionMiddleware.requirePermission("category-trash", "api"), categoryController.deleteDestroyPatch);

router.patch('/trash/change-multi', permissionMiddleware.requirePermission("category-trash", "api"), categoryController.trashChangeMultiPatch);

module.exports = router;
