const moment = require("moment");
const Coupon = require("../../models/coupon.model");
const AccountAdmin = require("../../models/account-admin.model");
const searchHelper = require("../../helpers/search.helper");

module.exports.list = async (req, res) => {
  const find = {
    deleted: false
  };

  // Lọc theo trạng thái
  if(req.query.status) {
    find.status = req.query.status;
  }
  // Hết Lọc theo trạng thái

  // Tìm kiếm
  if(req.query.keyword) {
    const keywordRegex = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    find.$or = [
      { code: keywordRegex },
      { name: keywordRegex }
    ];
  }
  // Hết Tìm kiếm

  // Phân trang
  const limitItems = 10;
  let page = 1;
  if(req.query.page) {
    const currentPage = parseInt(req.query.page);
    if(currentPage > 0) {
      page = currentPage;
    }
  }
  const totalRecord = await Coupon.countDocuments(find);
  const totalPage = Math.ceil(totalRecord/limitItems);
  if(page > totalPage && totalPage > 0) {
    page = totalPage;
  }
  const skip = (page - 1) * limitItems;
  const pagination = {
    skip: skip,
    totalRecord: totalRecord,
    totalPage: totalPage
  };
  // Hết Phân trang

  const couponList = await Coupon
    .find(find)
    .sort({
      createdAt: "desc"
    })
    .limit(limitItems)
    .skip(skip);

  for (const item of couponList) {
    if(item.createdBy) {
      const infoAccountCreated = await AccountAdmin.findOne({
        _id: item.createdBy
      });
      if(infoAccountCreated) {
        item.createdByFullName = infoAccountCreated.fullName;
      }
    }

    item.expireAtFormat = item.expireAt ? moment(item.expireAt).format("DD/MM/YYYY") : "Không giới hạn";
    item.createdAtFormat = moment(item.createdAt).format("HH:mm - DD/MM/YYYY");
  }

  res.render("admin/pages/coupon-list", {
    pageTitle: "Quản lý mã giảm giá",
    couponList: couponList,
    pagination: pagination
  })
}

module.exports.create = async (req, res) => {
  res.render("admin/pages/coupon-create", {
    pageTitle: "Tạo mã giảm giá"
  })
}

module.exports.createPost = async (req, res) => {
  if(!req.permissions.includes("coupon-create")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const code = req.body.code.trim().toUpperCase();

    const existCoupon = await Coupon.findOne({
      code: code,
      deleted: false
    });

    if(existCoupon) {
      res.json({
        code: "error",
        message: "Mã giảm giá đã tồn tại!"
      });
      return;
    }

    const newRecord = new Coupon({
      code: code,
      name: req.body.name || "",
      type: req.body.type,
      value: parseInt(req.body.value) || 0,
      maxDiscount: req.body.maxDiscount ? parseInt(req.body.maxDiscount) : 0,
      minOrderValue: req.body.minOrderValue ? parseInt(req.body.minOrderValue) : 0,
      quantity: req.body.quantity ? parseInt(req.body.quantity) : 0,
      expireAt: req.body.expireAt ? new Date(req.body.expireAt) : null,
      status: req.body.status || "active",
      createdBy: req.account.id,
      updatedBy: req.account.id
    });
    await newRecord.save();

    req.flash("success", "Tạo mã giảm giá thành công!");

    res.json({
      code: "success"
    });
  } catch (error) {
    res.json({
      code: "error",
      message: "Tạo mã giảm giá thất bại!"
    });
  }
}

module.exports.edit = async (req, res) => {
  try {
    const id = req.params.id;
    const couponDetail = await Coupon.findOne({
      _id: id,
      deleted: false
    });

    if(!couponDetail) {
      res.redirect(`/${pathAdmin}/coupon/list`);
      return;
    }

    couponDetail.expireAtFormat = couponDetail.expireAt ? moment(couponDetail.expireAt).format("YYYY-MM-DD") : "";

    res.render("admin/pages/coupon-edit", {
      pageTitle: "Chỉnh sửa mã giảm giá",
      couponDetail: couponDetail
    });
  } catch (error) {
    res.redirect(`/${pathAdmin}/coupon/list`);
  }
}

module.exports.editPatch = async (req, res) => {
  if(!req.permissions.includes("coupon-edit")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;
    const code = req.body.code.trim().toUpperCase();

    const existCoupon = await Coupon.findOne({
      _id: { $ne: id },
      code: code,
      deleted: false
    });

    if(existCoupon) {
      res.json({
        code: "error",
        message: "Mã giảm giá đã tồn tại!"
      });
      return;
    }

    await Coupon.updateOne({
      _id: id,
      deleted: false
    }, {
      code: code,
      name: req.body.name || "",
      type: req.body.type,
      value: parseInt(req.body.value) || 0,
      maxDiscount: req.body.maxDiscount ? parseInt(req.body.maxDiscount) : 0,
      minOrderValue: req.body.minOrderValue ? parseInt(req.body.minOrderValue) : 0,
      quantity: req.body.quantity ? parseInt(req.body.quantity) : 0,
      expireAt: req.body.expireAt ? new Date(req.body.expireAt) : null,
      status: req.body.status || "active",
      updatedBy: req.account.id
    });

    req.flash("success", "Cập nhật mã giảm giá thành công!");

    res.json({
      code: "success"
    });
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không hợp lệ!"
    });
  }
}

module.exports.deletePatch = async (req, res) => {
  if(!req.permissions.includes("coupon-delete")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;

    await Coupon.updateOne({
      _id: id
    }, {
      deleted: true,
      deletedBy: req.account.id,
      deletedAt: Date.now()
    });

    req.flash("success", "Xóa mã giảm giá thành công!");

    res.json({
      code: "success"
    });
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không hợp lệ!"
    });
  }
}

module.exports.changeMultiPatch = async (req, res) => {
  try {
    const { option, ids } = req.body;

    switch (option) {
      case "active":
      case "inactive":
        if(!req.permissions.includes("coupon-edit")) {
          res.json({
            code: "error",
            message: "Không có quyền sử dụng tính năng này!"
          })
          return;
        }
        await Coupon.updateMany({
          _id: { $in: ids }
        }, {
          status: option
        });
        req.flash("success", "Đổi trạng thái thành công!");
        break;
      case "delete":
        if(!req.permissions.includes("coupon-delete")) {
          res.json({
            code: "error",
            message: "Không có quyền sử dụng tính năng này!"
          })
          return;
        }
        await Coupon.updateMany({
          _id: { $in: ids }
        }, {
          deleted: true,
          deletedBy: req.account.id,
          deletedAt: Date.now()
        });
        req.flash("success", "Xóa thành công!");
        break;
    }

    res.json({
      code: "success"
    });
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không tồn tại trong hệ thống!"
    });
  }
}
