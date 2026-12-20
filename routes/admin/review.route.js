const router = require("express").Router();
const reviewController = require("../../controllers/admin/review.controller");
const permissionMiddleware = require("../../middlewares/admin/permission.middleware");

router.get("/list", permissionMiddleware.requirePermission("review-view"), reviewController.list);
router.patch("/change-status/:id", permissionMiddleware.requirePermission("review-edit", "api"), reviewController.changeStatusPatch);
router.patch("/delete/:id", permissionMiddleware.requirePermission("review-delete", "api"), reviewController.deletePatch);
router.patch("/change-multi", permissionMiddleware.requirePermission(["review-edit", "review-delete"], "api"), reviewController.changeMultiPatch);

module.exports = router;
