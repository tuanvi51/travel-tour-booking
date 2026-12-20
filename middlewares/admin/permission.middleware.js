module.exports.requirePermission = (permission, mode = "page") => {
  return (req, res, next) => {
    const permissions = Array.isArray(req.permissions) ? req.permissions : [];
    const allowed = Array.isArray(permission)
      ? permission.some(item => permissions.includes(item))
      : permissions.includes(permission);

    if (allowed) {
      next();
      return;
    }

    if (mode === "api") {
      res.status(403).json({
        code: "error",
        message: "Không có quyền sử dụng tính năng này!"
      });
      return;
    }

    res.status(403).render("admin/pages/error-404", {
      pageTitle: "Không có quyền truy cập"
    });
  };
};
