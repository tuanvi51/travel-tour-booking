const moment = require("moment");
const SettingWebsiteInfo = require("../../models/setting-website-info.model")
const Role = require("../../models/role.model");
const AccountAdmin = require("../../models/account-admin.model");
const bcrypt = require("bcryptjs");

const permissionConfig = require("../../config/permission");
const searchHelper = require("../../helpers/search.helper");

module.exports.list = async (req, res) => {
  res.render("admin/pages/setting-list", {
    pageTitle: "Cài đặt chung"
  })
}

module.exports.websiteInfo = async (req, res) => {
  const settingWebsiteInfo = await SettingWebsiteInfo.findOne({});

  res.render("admin/pages/setting-website-info", {
    pageTitle: "Thông tin website",
    settingWebsiteInfo: settingWebsiteInfo || {}
  })
}

module.exports.websiteInfoPatch = async (req, res) => {
  if(!req.permissions.includes("setting-website-info")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const dataUpdate = {
      websiteName: req.body.websiteName,
      phone: req.body.phone || "",
      email: req.body.email || "",
      address: req.body.address || "",
      heroDesc: req.body.heroDesc || "",
      bankName: req.body.bankName || "",
      bankAccountName: req.body.bankAccountName || "",
      bankAccountNumber: req.body.bankAccountNumber || "",
      facebook: req.body.facebook || "",
      instagram: req.body.instagram || "",
      twitter: req.body.twitter || "",
      youtube: req.body.youtube || ""
    };

    if(req.files && req.files.logo) {
      dataUpdate.logo = req.files.logo[0].path;
    }

    if(req.files && req.files.favicon) {
      dataUpdate.favicon = req.files.favicon[0].path;
    }

    const settingWebsiteInfo = await SettingWebsiteInfo.findOne({});

    if(settingWebsiteInfo) {
      await SettingWebsiteInfo.updateOne({
        _id: settingWebsiteInfo.id
      }, dataUpdate)
    } else {
      const newRecord = new SettingWebsiteInfo(dataUpdate);
      await newRecord.save();
    }

    req.flash("success", "Cập nhật thành công!")

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Cập nhật thất bại!"
    })
  }
}

module.exports.accountAdminList = async (req, res) => {
  const find = {
    deleted: false
  };

  // Lọc theo trạng thái
  if(req.query.status) {
    find.status = req.query.status;
  }
  // Hết Lọc theo trạng thái

  // Lọc theo ngày tạo
  const dateFilter = {};
  if(req.query.startDate) {
    const startDate = moment(req.query.startDate).startOf("date").toDate();
    dateFilter.$gte = startDate;
  }
  if(req.query.endDate) {
    const endDate = moment(req.query.endDate).endOf("date").toDate();
    dateFilter.$lte = endDate;
  }
  if(Object.keys(dateFilter).length > 0) {
    find.createdAt = dateFilter;
  }
  // Hết Lọc theo ngày tạo

  // Lọc theo nhóm quyền
  if(req.query.role) {
    find.role = req.query.role;
  }
  // Hết Lọc theo nhóm quyền

  // Tìm kiếm
  if(req.query.keyword) {
    const keywordRegex = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    find.$or = [
      { fullName: keywordRegex },
      { email: keywordRegex },
      { phone: keywordRegex }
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
  const totalRecord = await AccountAdmin.countDocuments(find);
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

  const accountAdminList = await AccountAdmin
    .find(find)
    .sort({
      createdAt: "desc"
    })
    .limit(limitItems)
    .skip(skip);

  for(const item of accountAdminList) {
    if(item.role) {
      const roleInfo = await Role.findOne({
        _id: item.role,
        deleted: false
      });

      if(roleInfo) {
        item.roleName = roleInfo.name;
      }
    }
  }

  const roleList = await Role.find({
    deleted: false
  });

  res.render("admin/pages/setting-account-admin-list", {
    pageTitle: "Tài khoản quản trị",
    accountAdminList: accountAdminList,
    roleList: roleList,
    pagination: pagination
  })
}

module.exports.accountAdminCreate = async (req, res) => {
  const roleList = await Role.find({
    deleted: false
  })

  res.render("admin/pages/setting-account-admin-create", {
    pageTitle: "Tạo tài khoản quản trị",
    roleList: roleList
  })
}

module.exports.accountAdminCreatePost = async (req, res) => {
  if(!req.permissions.includes("setting-account-admin-create")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const email = req.body.email.trim().toLowerCase();
    const existAccount = await AccountAdmin.findOne({
      email: email,
      deleted: false
    })

    if(existAccount) {
      res.json({
        code: "error",
        message: "Email đã tồn tại trong hệ thống!"
      })
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(req.body.password, salt);

    const newAccount = new AccountAdmin({
      fullName: req.body.fullName.trim(),
      email: email,
      phone: req.body.phone || "",
      role: req.body.role || "",
      positionCompany: req.body.positionCompany || "",
      status: req.body.status || "initial",
      password: hashedPassword,
      avatar: req.file ? req.file.path : "",
      createdBy: req.account.id,
      updatedBy: req.account.id
    });
    await newAccount.save();

    req.flash("success", "Tạo tài khoản quản trị thành công!");

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Tạo tài khoản quản trị thất bại!"
    })
  }
}

module.exports.accountAdminEdit = async (req, res) => {
  try {
    const roleList = await Role.find({
      deleted: false
    })
  
    const id = req.params.id;
    const accountAdminDetail = await AccountAdmin.findOne({
      _id: id,
      deleted: false
    })
  
    if(!accountAdminDetail) {
      res.redirect(`/${pathAdmin}/setting/account-admin/list`);
      return;
    }
  
    res.render("admin/pages/setting-account-admin-edit", {
      pageTitle: "Chỉnh sửa tài khoản quản trị",
      roleList: roleList,
      accountAdminDetail: accountAdminDetail
    })
  } catch (error) {
    res.redirect(`/${pathAdmin}/setting/account-admin/list`);
  }
}

module.exports.accountAdminEditPatch = async (req, res) => {
  if(!req.permissions.includes("setting-account-admin-edit")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;
    const email = req.body.email.trim().toLowerCase();

    if(id == req.account.id && req.body.status && req.body.status !== "active") {
      res.json({
        code: "error",
        message: "Không thể tự khóa tài khoản đang đăng nhập!"
      });
      return;
    }

    const existEmail = await AccountAdmin.findOne({
      _id: { $ne: id },
      email: email,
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
      fullName: req.body.fullName.trim(),
      email: email,
      phone: req.body.phone || "",
      role: req.body.role || "",
      positionCompany: req.body.positionCompany || "",
      status: req.body.status || "active",
      updatedBy: req.account.id
    };

    if(req.file) {
      dataUpdate.avatar = req.file.path;
    }

    if(req.body.password) {
      const salt = await bcrypt.genSalt(10);
      dataUpdate.password = await bcrypt.hash(req.body.password, salt);
    }

    await AccountAdmin.updateOne({
      _id: id,
      deleted: false
    }, dataUpdate);

    req.flash('success', 'Cập nhật tài khoản quản trị thành công!');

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

module.exports.accountAdminDeletePatch = async (req, res) => {
  if(!req.permissions.includes("setting-account-admin-delete")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;

    if(id == req.account.id) {
      res.json({
        code: "error",
        message: "Không thể tự xóa tài khoản đang đăng nhập!"
      })
      return;
    }

    await AccountAdmin.updateOne({
      _id: id
    }, {
      deleted: true,
      deletedBy: req.account.id,
      deletedAt: Date.now()
    });

    req.flash("success", "Xóa tài khoản quản trị thành công!");

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không hợp lệ!"
    })
  }
}

module.exports.accountAdminChangeMultiPatch = async (req, res) => {
  try {
    const { option, ids } = req.body;

    switch (option) {
      case "initial":
      case "active":
      case "inactive":
        if(!req.permissions.includes("setting-account-admin-edit")) {
          res.json({
            code: "error",
            message: "Không có quyền sử dụng tính năng này!"
          })
          return;
        }
        const statusTargetIds = option === "active"
          ? (ids || [])
          : (ids || []).filter(item => item != req.account.id);
        if(statusTargetIds.length === 0) {
          res.json({
            code: "error",
            message: "Không thể tự khóa tài khoản đang đăng nhập!"
          })
          return;
        }
        await AccountAdmin.updateMany({
          _id: { $in: statusTargetIds }
        }, {
          status: option
        });
        req.flash("success", "Đổi trạng thái thành công!");
        break;
      case "delete":
        if(!req.permissions.includes("setting-account-admin-delete")) {
          res.json({
            code: "error",
            message: "Không có quyền sử dụng tính năng này!"
          })
          return;
        }
        const filteredIds = (ids || []).filter(item => item != req.account.id);
        if(filteredIds.length === 0) {
          res.json({
            code: "error",
            message: "Không thể tự xóa tài khoản đang đăng nhập!"
          })
          return;
        }
        await AccountAdmin.updateMany({
          _id: { $in: filteredIds }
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
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không tồn tại trong hệ thống!"
    })
  }
}

module.exports.roleList = async (req, res) => {
  const find = {
    deleted: false
  };

  // Tìm kiếm
  if(req.query.keyword) {
    const keywordRegex = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    find.name = keywordRegex;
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
  const totalRecord = await Role.countDocuments(find);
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

  const roleList = await Role
    .find(find)
    .sort({
      createdAt: "desc"
    })
    .limit(limitItems)
    .skip(skip);

  res.render("admin/pages/setting-role-list", {
    pageTitle: "Nhóm quyền",
    roleList: roleList,
    pagination: pagination
  })
}

module.exports.roleCreate = async (req, res) => {
  res.render("admin/pages/setting-role-create", {
    pageTitle: "Tạo nhóm quyền",
    permissionList: permissionConfig.permissionList
  })
}

module.exports.roleCreatePost = async (req, res) => {
  if(!req.permissions.includes("setting-role-create")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const newRecord = new Role({
      name: req.body.name,
      description: req.body.description || "",
      permissions: Array.isArray(req.body.permissions) ? req.body.permissions : [],
      createdBy: req.account.id,
      updatedBy: req.account.id
    });
    await newRecord.save();

    req.flash("success", "Tạo nhóm quyền thành công!");

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Tạo nhóm quyền thất bại!"
    })
  }
}

module.exports.roleEdit = async (req, res) => {
  try {
    const id = req.params.id;

    const roleDetail = await Role.findOne({
      _id: id,
      deleted: false
    })

    if(roleDetail) {
      res.render("admin/pages/setting-role-edit", {
        pageTitle: "Chỉnh sửa nhóm quyền",
        permissionList: permissionConfig.permissionList,
        roleDetail: roleDetail
      })
    } else {
      res.redirect(`/${pathAdmin}/setting/role/list`);
    }
  } catch (error) {
    res.redirect(`/${pathAdmin}/setting/role/list`);
  }
}

module.exports.roleEditPatch = async (req, res) => {
  if(!req.permissions.includes("setting-role-edit")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;

    await Role.updateOne({
      _id: id,
      deleted: false
    }, {
      name: req.body.name,
      description: req.body.description || "",
      permissions: Array.isArray(req.body.permissions) ? req.body.permissions : [],
      updatedBy: req.account.id
    })

    req.flash("success", "Cập nhật nhóm quyền thành công!");

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không tồn tại!"
    })
  }
}

module.exports.roleDeletePatch = async (req, res) => {
  if(!req.permissions.includes("setting-role-delete")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;

    await Role.updateOne({
      _id: id
    }, {
      deleted: true,
      deletedBy: req.account.id,
      deletedAt: Date.now()
    });

    req.flash("success", "Xóa nhóm quyền thành công!");

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không hợp lệ!"
    })
  }
}

module.exports.roleChangeMultiPatch = async (req, res) => {
  if(!req.permissions.includes("setting-role-delete")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const { option, ids } = req.body;

    switch (option) {
      case "delete":
        await Role.updateMany({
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
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không tồn tại trong hệ thống!"
    })
  }
}