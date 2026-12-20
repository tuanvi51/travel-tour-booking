const router = require('express').Router();
const multer = require('multer');

const uploadController = require("../../controllers/admin/upload.controller");
const cloudinaryHelper = require("../../helpers/cloudinary.helper");
const permissionMiddleware = require("../../middlewares/admin/permission.middleware");

const upload = multer({ storage: cloudinaryHelper.storage });

router.post(
  '/image',
  permissionMiddleware.requirePermission(
    ["category-create", "category-edit", "tour-create", "tour-edit", "blog-create", "blog-edit"],
    "api"
  ),
  upload.single('file'),
  uploadController.imagePost
);

module.exports = router;
