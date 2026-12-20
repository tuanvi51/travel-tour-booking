const router = require('express').Router();
const multer = require('multer');

const settingController = require("../../controllers/admin/setting.controller");
const settingValidate = require("../../validates/admin/setting.validate");
const cloudinaryHelper = require("../../helpers/cloudinary.helper");
const permissionMiddleware = require("../../middlewares/admin/permission.middleware");

const upload = multer({ storage: cloudinaryHelper.storage });

router.get('/list', permissionMiddleware.requirePermission("setting-view"), settingController.list);

router.get('/website-info', permissionMiddleware.requirePermission("setting-website-info"), settingController.websiteInfo);

router.patch(
  '/website-info',
  permissionMiddleware.requirePermission("setting-website-info", "api"),
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'favicon', maxCount: 1 }
  ]),
  settingValidate.websiteInfoPatch,
  settingController.websiteInfoPatch
);

router.get('/account-admin/list', permissionMiddleware.requirePermission("setting-account-admin-view"), settingController.accountAdminList);

router.get('/account-admin/create', permissionMiddleware.requirePermission("setting-account-admin-create"), settingController.accountAdminCreate);

router.post(
  '/account-admin/create',
  permissionMiddleware.requirePermission("setting-account-admin-create", "api"),
  upload.single("avatar"),
  settingValidate.accountAdminCreatePost,
  settingController.accountAdminCreatePost
);

router.get('/account-admin/edit/:id', permissionMiddleware.requirePermission("setting-account-admin-edit"), settingController.accountAdminEdit);

router.patch(
  '/account-admin/edit/:id',
  permissionMiddleware.requirePermission("setting-account-admin-edit", "api"),
  upload.single("avatar"),
  settingValidate.accountAdminEditPatch,
  settingController.accountAdminEditPatch
);

router.patch('/account-admin/delete/:id', permissionMiddleware.requirePermission("setting-account-admin-delete", "api"), settingController.accountAdminDeletePatch);

router.patch('/account-admin/change-multi', permissionMiddleware.requirePermission(["setting-account-admin-edit", "setting-account-admin-delete"], "api"), settingController.accountAdminChangeMultiPatch);

router.get('/role/list', permissionMiddleware.requirePermission("setting-role-view"), settingController.roleList);

router.get('/role/create', permissionMiddleware.requirePermission("setting-role-create"), settingController.roleCreate);

router.post('/role/create', permissionMiddleware.requirePermission("setting-role-create", "api"), settingValidate.rolePost, settingController.roleCreatePost);

router.get('/role/edit/:id', permissionMiddleware.requirePermission("setting-role-edit"), settingController.roleEdit);

router.patch('/role/edit/:id', permissionMiddleware.requirePermission("setting-role-edit", "api"), settingValidate.rolePost, settingController.roleEditPatch);

router.patch('/role/delete/:id', permissionMiddleware.requirePermission("setting-role-delete", "api"), settingController.roleDeletePatch);

router.patch('/role/change-multi', permissionMiddleware.requirePermission("setting-role-delete", "api"), settingController.roleChangeMultiPatch);

module.exports = router;
