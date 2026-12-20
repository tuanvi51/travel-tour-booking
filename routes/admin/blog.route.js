const router = require("express").Router();
const multer = require("multer");

const blogController = require("../../controllers/admin/blog.controller");
const blogValidate = require("../../validates/admin/blog.validate");
const cloudinaryHelper = require("../../helpers/cloudinary.helper");
const permissionMiddleware = require("../../middlewares/admin/permission.middleware");

const upload = multer({ storage: cloudinaryHelper.storage });

router.get("/list", permissionMiddleware.requirePermission("blog-view"), blogController.list);
router.get("/create", permissionMiddleware.requirePermission("blog-create"), blogController.create);
router.post("/create", permissionMiddleware.requirePermission("blog-create", "api"), upload.single("avatar"), blogValidate.createPost, blogController.createPost);
router.get("/edit/:id", permissionMiddleware.requirePermission("blog-edit"), blogController.edit);
router.patch("/edit/:id", permissionMiddleware.requirePermission("blog-edit", "api"), upload.single("avatar"), blogValidate.createPost, blogController.editPatch);
router.patch("/delete/:id", permissionMiddleware.requirePermission("blog-delete", "api"), blogController.deletePatch);
router.patch("/change-multi", permissionMiddleware.requirePermission(["blog-edit", "blog-delete"], "api"), blogController.changeMultiPatch);
router.get("/trash", permissionMiddleware.requirePermission("blog-trash"), blogController.trash);
router.patch("/undo/:id", permissionMiddleware.requirePermission("blog-trash", "api"), blogController.undoPatch);
router.patch("/delete-destroy/:id", permissionMiddleware.requirePermission("blog-trash", "api"), blogController.deleteDestroyPatch);
router.patch("/trash/change-multi", permissionMiddleware.requirePermission("blog-trash", "api"), blogController.trashChangeMultiPatch);

module.exports = router;
