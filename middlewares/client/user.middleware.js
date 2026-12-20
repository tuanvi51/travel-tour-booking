const jwt = require("jsonwebtoken");
const User = require("../../models/user.model");

module.exports.infoUser = async (req, res, next) => {
  res.locals.user = null;
  req.user = null;

  try {
    const token = req.cookies.tokenUser;
    if (!token) {
      next();
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const existUser = await User.findOne({
      _id: decoded.id,
      email: decoded.email,
      status: "active",
      deleted: false
    }).select("-password");

    if (!existUser) {
      res.clearCookie("tokenUser");
      next();
      return;
    }

    req.user = existUser;
    res.locals.user = existUser;
    next();
  } catch (error) {
    res.clearCookie("tokenUser");
    next();
  }
};

module.exports.requireAuth = (mode = "page") => {
  return (req, res, next) => {
    if (req.user) {
      next();
      return;
    }

    if (mode === "api") {
      res.status(401).json({
        code: "error",
        message: "Vui lòng đăng nhập để tiếp tục!"
      });
      return;
    }

    res.redirect("/user/login");
  };
};
