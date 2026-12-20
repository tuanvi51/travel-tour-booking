const moment = require("moment");
const Category = require("../../models/category.model")
const AccountAdmin = require("../../models/account-admin.model")

const categoryHelper = require("../../helpers/category.helper");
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

  // Lọc theo người tạo
  if(req.query.createdBy) {
    find.createdBy = req.query.createdBy;
  }
  // Hết Lọc theo người tạo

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

  // Tìm kiếm
  if(req.query.keyword && req.query.keyword.trim()) {
    const keyword = searchHelper.slugifyVi(req.query.keyword);
    if(keyword) {
      find.slug = new RegExp(keyword, "i");
    } else {
      find.name = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    }
  }
  // Hết Tìm kiếm

  // Phân trang
  const limitItems = 3;
  let page = 1;
  if(req.query.page) {
    const currentPage = parseInt(req.query.page);
    if(currentPage > 0) {
      page = currentPage;
    }
  }
  const totalRecord = await Category.countDocuments(find);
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
  
  const categoryList = await Category
    .find(find)
    .sort({
      position: "desc"
    })
    .limit(limitItems)
    .skip(skip)

  for (const item of categoryList) {
    if(item.createdBy) {
      const infoAccountCreated = await AccountAdmin.findOne({
        _id: item.createdBy
      })
      if(infoAccountCreated) {
        item.createdByFullName = infoAccountCreated.fullName;
      }
    }

    if(item.updatedBy) {
      const infoAccountUpdated = await AccountAdmin.findOne({
        _id: item.updatedBy
      })
      if(infoAccountUpdated) {
        item.updatedByFullName = infoAccountUpdated.fullName;
      }
    }

    item.createdAtFormat = moment(item.createdAt).format("HH:mm - DD/MM/YYYY");
    item.updatedAtFormat = moment(item.updatedAt).format("HH:mm - DD/MM/YYYY");
  }

  // Danh sách tài khoản quản trị
  const accountAdminList = await AccountAdmin
    .find({})
    .select("id fullName");
  // Hết Danh sách tài khoản quản trị

  res.render("admin/pages/category-list", {
    pageTitle: "Quản lý danh mục",
    categoryList: categoryList,
    accountAdminList: accountAdminList,
    pagination: pagination
  })
}

module.exports.create = async (req, res) => {
  const categoryList = await Category.find({
    deleted: false
  })

  const categoryTree = categoryHelper.buildCategoryTree(categoryList);

  res.render("admin/pages/category-create", {
    pageTitle: "Tạo danh mục",
    categoryList: categoryTree
  })
}

module.exports.createPost = async (req, res) => {
  if(!req.permissions.includes("category-create")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    let position = 0;
    if(req.body.position) {
      position = parseInt(req.body.position);
    } else {
      const totalRecord = await Category.countDocuments({});
      position = totalRecord + 1;
    }

    const dataCreate = {
      name: req.body.name,
      parent: req.body.parent || "",
      position: position,
      status: req.body.status || "active",
      description: req.body.description || "",
      avatar: req.file ? req.file.path : "",
      createdBy: req.account.id,
      updatedBy: req.account.id
    };

    const newRecord = new Category(dataCreate);
    await newRecord.save();

    req.flash("success", "Tạo danh mục thành công!");

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Tạo danh mục thất bại!"
    })
  }
}

module.exports.edit = async (req, res) => {
  try {
    const categoryList = await Category.find({
      deleted: false
    })
  
    const categoryTree = categoryHelper.buildCategoryTree(categoryList);
  
    const id = req.params.id;
    const categoryDetail = await Category.findOne({
      _id: id,
      deleted: false
    })

    if(!categoryDetail) {
      res.redirect(`/${pathAdmin}/category/list`);
      return;
    }
  
    res.render("admin/pages/category-edit", {
      pageTitle: "Chỉnh sửa danh mục",
      categoryList: categoryTree,
      categoryDetail: categoryDetail
    })
  } catch (error) {
    res.redirect(`/${pathAdmin}/category/list`);
  }
}

module.exports.editPatch = async (req, res) => {
  if(!req.permissions.includes("category-edit")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;

    let position = 0;
    if(req.body.position) {
      position = parseInt(req.body.position);
    } else {
      const totalRecord = await Category.countDocuments({});
      position = totalRecord + 1;
    }

    const dataUpdate = {
      name: req.body.name,
      parent: req.body.parent || "",
      position: position,
      status: req.body.status || "active",
      description: req.body.description || "",
      updatedBy: req.account.id
    };
    if(req.file) {
      dataUpdate.avatar = req.file.path;
    }

    await Category.updateOne({
      _id: id,
      deleted: false
    }, dataUpdate)

    req.flash("success", "Cập nhật danh mục thành công!");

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

module.exports.deletePatch = async (req, res) => {
  if(!req.permissions.includes("category-delete")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;
    
    await Category.updateOne({
      _id: id
    }, {
      deleted: true,
      deletedBy: req.account.id,
      deletedAt: Date.now()
    })

    req.flash("success", "Xóa danh mục thành công!");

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

module.exports.changeMultiPatch = async (req, res) => {
  try {
    const { option, ids } = req.body;

    switch (option) {
      case "active":
      case "inactive":
        if(!req.permissions.includes("category-edit")) {
          res.json({
            code: "error",
            message: "Không có quyền sử dụng tính năng này!"
          })
          return;
        }
        await Category.updateMany({
          _id: { $in: ids }
        }, {
          status: option
        });
        req.flash("success", "Đổi trạng thái thành công!");
        break;
      case "delete":
        if(!req.permissions.includes("category-delete")) {
          res.json({
            code: "error",
            message: "Không có quyền sử dụng tính năng này!"
          })
          return;
        }
        await Category.updateMany({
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

module.exports.trash = async (req, res) => {
  const find = {
    deleted: true
  };

  // Tìm kiếm
  if(req.query.keyword && req.query.keyword.trim()) {
    const keyword = searchHelper.slugifyVi(req.query.keyword);
    if(keyword) {
      find.slug = new RegExp(keyword, "i");
    } else {
      find.name = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    }
  }
  // Hết Tìm kiếm

  // Phân trang
  const limitItems = 3;
  let page = 1;
  if(req.query.page) {
    const currentPage = parseInt(req.query.page);
    if(currentPage > 0) {
      page = currentPage;
    }
  }
  const totalRecord = await Category.countDocuments(find);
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

  const categoryList = await Category
    .find(find)
    .sort({
      deletedAt: "desc"
    })
    .limit(limitItems)
    .skip(skip);

  for (const item of categoryList) {
    if(item.createdBy) {
      const infoAccountCreated = await AccountAdmin.findOne({
        _id: item.createdBy
      })
      if(infoAccountCreated) {
        item.createdByFullName = infoAccountCreated.fullName;
      }
    }

    if(item.deletedBy) {
      const infoAccountDeleted = await AccountAdmin.findOne({
        _id: item.deletedBy
      })
      if(infoAccountDeleted) {
        item.deletedByFullName = infoAccountDeleted.fullName;
      }
    }

    item.createdAtFormat = moment(item.createdAt).format("HH:mm - DD/MM/YYYY");
    item.deletedAtFormat = moment(item.deletedAt).format("HH:mm - DD/MM/YYYY");
  }

  res.render("admin/pages/category-trash", {
    pageTitle: "Thùng rác danh mục",
    categoryList: categoryList,
    pagination: pagination
  })
}

module.exports.undoPatch = async (req, res) => {
  if(!req.permissions.includes("category-trash")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;

    await Category.updateOne({
      _id: id
    }, {
      deleted: false
    })

    req.flash("success", "Khôi phục danh mục thành công!");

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

module.exports.deleteDestroyPatch = async (req, res) => {
  if(!req.permissions.includes("category-trash")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;

    await Category.deleteOne({
      _id: id
    })

    req.flash("success", "Đã xóa vĩnh viễn danh mục thành công!");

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

module.exports.trashChangeMultiPatch = async (req, res) => {
  if(!req.permissions.includes("category-trash")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const { option, ids } = req.body;

    switch (option) {
      case "undo":
        await Category.updateMany({
          _id: { $in: ids }
        }, {
          deleted: false
        });
        req.flash("success", "Khôi phục thành công!");
        break;
      case "delete-destroy":
        await Category.deleteMany({
          _id: { $in: ids }
        });
        req.flash("success", "Xóa vĩnh viễn thành công!");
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