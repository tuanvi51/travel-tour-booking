const moment = require("moment");
const bcrypt = require("bcryptjs");
const User = require("../../models/user.model");
const searchHelper = require("../../helpers/search.helper");

module.exports.list = async (req, res) => {
  const find = {
    deleted: false
  };

  if (req.query.status) {
    find.status = req.query.status;
  }

  const dateFilter = {};
  if (req.query.startDate) {
    dateFilter.$gte = moment(req.query.startDate).startOf("date").toDate();
  }
  if (req.query.endDate) {
    dateFilter.$lte = moment(req.query.endDate).endOf("date").toDate();
  }
  if (Object.keys(dateFilter).length > 0) {
    find.createdAt = dateFilter;
  }

  if (req.query.keyword) {
    const keywordRegex = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    find.$or = [
      { fullName: keywordRegex },
      { email: keywordRegex },
      { phone: keywordRegex }
    ];
  }

  const limitItems = 10;
  let page = 1;
  if (req.query.page) {
    const currentPage = parseInt(req.query.page);
    if (currentPage > 0) {
      page = currentPage;
    }
  }
  const totalRecord = await User.countDocuments(find);
  const totalPage = Math.ceil(totalRecord / limitItems);
  if (page > totalPage && totalPage > 0) {
    page = totalPage;
  }
  const skip = (page - 1) * limitItems;
  const pagination = {
    skip: skip,
    totalRecord: totalRecord,
    totalPage: totalPage
  };

  const userList = await User
    .find(find)
    .select("-password")
    .sort({ createdAt: "desc" })
    .limit(limitItems)
    .skip(skip);

  for (const item of userList) {
    item.createdAtFormat = moment(item.createdAt).format("HH:mm - DD/MM/YYYY");
  }

  res.render("admin/pages/user-list", {
    pageTitle: "Quản lý người dùng",
    userList: userList,
    pagination: pagination
  });
};

module.exports.edit = async (req, res) => {
  try {
    const userDetail = await User.findOne({
      _id: req.params.id,
      deleted: false
    }).select("-password");

    if (!userDetail) {
      res.redirect(`/${pathAdmin}/user/list`);
      return;
    }

    res.render("admin/pages/user-edit", {
      pageTitle: "Chỉnh sửa người dùng",
      userDetail: userDetail
    });
  } catch (error) {
    res.redirect(`/${pathAdmin}/user/list`);
  }
};

module.exports.editPatch = async (req, res) => {
  if (!req.permissions.includes("user-edit")) {
    res.status(403).json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    });
    return;
  }

  try {
    const id = req.params.id;
    const email = req.body.email.trim().toLowerCase();

    const existEmail = await User.findOne({
      _id: { $ne: id },
      email: email,
      deleted: false
    });

    if (existEmail) {
      res.json({
        code: "error",
        message: "Email đã tồn tại trong hệ thống!"
      });
      return;
    }

    const dataUpdate = {
      fullName: req.body.fullName.trim(),
      email: email,
      phone: (req.body.phone || "").trim(),
      address: (req.body.address || "").trim(),
      status: req.body.status,
      updatedBy: req.account.id
    };

    if (req.file) {
      dataUpdate.avatar = req.file.path;
    }

    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      dataUpdate.password = await bcrypt.hash(req.body.password, salt);
    }

    await User.updateOne({
      _id: id,
      deleted: false
    }, dataUpdate);

    req.flash("success", "Cập nhật người dùng thành công!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không hợp lệ!"
    });
  }
};

module.exports.deletePatch = async (req, res) => {
  if (!req.permissions.includes("user-delete")) {
    res.status(403).json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    });
    return;
  }

  try {
    await User.updateOne({
      _id: req.params.id
    }, {
      deleted: true,
      deletedBy: req.account.id,
      deletedAt: Date.now()
    });

    req.flash("success", "Xóa người dùng thành công!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không hợp lệ!"
    });
  }
};

module.exports.changeMultiPatch = async (req, res) => {
  try {
    const { option, ids } = req.body;

    switch (option) {
      case "active":
      case "inactive":
        if (!req.permissions.includes("user-edit")) {
          res.status(403).json({
            code: "error",
            message: "Không có quyền sử dụng tính năng này!"
          });
          return;
        }
        await User.updateMany({
          _id: { $in: ids }
        }, {
          status: option,
          updatedBy: req.account.id
        });
        req.flash("success", "Đổi trạng thái thành công!");
        break;
      case "delete":
        if (!req.permissions.includes("user-delete")) {
          res.status(403).json({
            code: "error",
            message: "Không có quyền sử dụng tính năng này!"
          });
          return;
        }
        await User.updateMany({
          _id: { $in: ids }
        }, {
          deleted: true,
          deletedBy: req.account.id,
          deletedAt: Date.now()
        });
        req.flash("success", "Xóa người dùng thành công!");
        break;
    }

    res.json({ code: "success" });
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không tồn tại trong hệ thống!"
    });
  }
};
