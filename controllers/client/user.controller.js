const User = require("../../models/user.model");
const Order = require("../../models/order.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const moment = require("moment");
const variableConfig = require("../../config/variable");

module.exports.register = async (req, res) => {
  if (req.user) {
    res.redirect("/user/profile");
    return;
  }
  res.render("client/pages/user-register", {
    pageTitle: "Đăng ký tài khoản"
  });
};

module.exports.registerPost = async (req, res) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const existUser = await User.findOne({
      email: email,
      deleted: false
    });

    if (existUser) {
      res.json({
        code: "error",
        message: "Email đã được đăng ký!"
      });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(req.body.password, salt);

    const newUser = new User({
      fullName: req.body.fullName.trim(),
      email: email,
      phone: (req.body.phone || "").trim(),
      password: hashedPassword,
      status: "active"
    });
    await newUser.save();

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("tokenUser", token, {
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: "strict"
    });

    req.flash("success", "Đăng ký tài khoản thành công!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({
      code: "error",
      message: "Đăng ký tài khoản thất bại!"
    });
  }
};

module.exports.login = async (req, res) => {
  if (req.user) {
    res.redirect("/user/profile");
    return;
  }
  res.render("client/pages/user-login", {
    pageTitle: "Đăng nhập"
  });
};

module.exports.loginPost = async (req, res) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const existUser = await User.findOne({
      email: email,
      deleted: false
    });

    if (!existUser) {
      res.json({
        code: "error",
        message: "Email không tồn tại trong hệ thống!"
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(req.body.password, existUser.password);
    if (!isPasswordValid) {
      res.json({
        code: "error",
        message: "Mật khẩu không đúng!"
      });
      return;
    }

    if (existUser.status !== "active") {
      res.json({
        code: "error",
        message: "Tài khoản của bạn đang bị tạm khóa!"
      });
      return;
    }

    const token = jwt.sign(
      { id: existUser.id, email: existUser.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("tokenUser", token, {
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: "strict"
    });

    req.flash("success", "Đăng nhập thành công!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({
      code: "error",
      message: "Đăng nhập thất bại!"
    });
  }
};

module.exports.logoutPost = async (req, res) => {
  res.clearCookie("tokenUser");
  req.flash("success", "Đã đăng xuất tài khoản!");
  res.json({ code: "success" });
};

module.exports.profile = async (req, res) => {
  res.render("client/pages/user-profile", {
    pageTitle: "Thông tin cá nhân"
  });
};

module.exports.profilePatch = async (req, res) => {
  try {
    const dataUpdate = {
      fullName: req.body.fullName.trim(),
      phone: (req.body.phone || "").trim(),
      address: (req.body.address || "").trim()
    };

    if (req.file) {
      dataUpdate.avatar = req.file.path;
    }

    await User.updateOne({
      _id: req.user.id,
      deleted: false
    }, dataUpdate);

    req.flash("success", "Cập nhật thông tin thành công!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({
      code: "error",
      message: "Cập nhật thông tin thất bại!"
    });
  }
};

module.exports.orders = async (req, res) => {
  const orderList = await Order.find({
    deleted: false,
    userId: req.user.id
  }).sort({ createdAt: "desc" });

  for (const order of orderList) {
    const paymentMethodInfo = variableConfig.paymentMethod.find(item => item.value == order.paymentMethod);
    order.paymentMethodName = paymentMethodInfo ? paymentMethodInfo.label : "";

    const paymentStatusInfo = variableConfig.paymentStatus.find(item => item.value == order.paymentStatus);
    order.paymentStatusName = paymentStatusInfo ? paymentStatusInfo.label : "";

    const statusInfo = variableConfig.orderStatus.find(item => item.value == order.status);
    order.statusName = statusInfo ? statusInfo.label : "";

    order.createdAtFormat = moment(order.createdAt).format("HH:mm - DD/MM/YYYY");
  }

  res.render("client/pages/user-orders", {
    pageTitle: "Đơn hàng của tôi",
    orderList: orderList
  });
};
