const AccountAdmin = require("../../models/account-admin.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

module.exports.edit = async (req, res) => {
  res.render("admin/pages/profile-edit", {
    pageTitle: "Thông tin cá nhân"
  })
}

module.exports.editPatch = async (req, res) => {
  try {
    const id = req.account.id;

    const existEmail = await AccountAdmin.findOne({
      _id: { $ne: id },
      email: req.body.email,
      deleted: false
    });

    if(existEmail) {
      res.json({
        code: "error",
        message: "Email đã tồn tại trong hệ thống!"
      });
      return;
    }

    const dataUpdate = {
      fullName: req.body.fullName,
      email: req.body.email,
      phone: req.body.phone,
      updatedBy: id
    };

    if(req.file) {
      dataUpdate.avatar = req.file.path;
    }

    await AccountAdmin.updateOne({
      _id: id,
      deleted: false
    }, dataUpdate);

    // Cấp lại JWT nếu đổi email để không bị đăng xuất
    if(req.body.email && req.body.email != req.account.email) {
      const token = jwt.sign(
        {
          id: id,
          email: req.body.email
        },
        process.env.JWT_SECRET,
        {
          expiresIn: '1d'
        }
      );

      res.cookie("token", token, {
        maxAge: 24 * 60 * 60 * 1000,
        httpOnly: true,
        sameSite: "strict"
      });
    }

    req.flash('success', 'Cập nhật thông tin thành công!');

    res.json({
      code: "success"
    });
  } catch (error) {
    res.json({
      code: "error",
      message: "Cập nhật thông tin thất bại!"
    });
  }
}

module.exports.changePassword = async (req, res) => {
  res.render("admin/pages/profile-change-password", {
    pageTitle: "Đổi mật khẩu"
  })
}

module.exports.changePasswordPatch = async (req, res) => {
  try {
    const id = req.account.id;

    // Mã hóa mật khẩu với bcrypt
    const salt = await bcrypt.genSalt(10); // Tạo ra chuỗi ngẫu nhiên có 10 ký tự
    const hashedPassword = await bcrypt.hash(req.body.password, salt);

    await AccountAdmin.updateOne({
      _id: id,
      deleted: false
    }, {
      password: hashedPassword,
      updatedBy: id
    });

    req.flash("success", "Đổi mật khẩu thành công!");

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Đổi mật khẩu thất bại!"
    })
  }
}