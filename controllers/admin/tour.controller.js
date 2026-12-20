const moment = require("moment");
const Category = require("../../models/category.model");
const City = require("../../models/city.model");
const Tour = require("../../models/tour.model");
const AccountAdmin = require("../../models/account-admin.model");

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

  // Lọc theo danh mục
  if(req.query.category) {
    const listCategoryId = await categoryHelper.getAllSubcategoryIds(req.query.category);
    find.category = { $in: listCategoryId };
  }
  // Hết Lọc theo danh mục

  // Lọc theo mức giá
  if(req.query.price) {
    const [priceMin, priceMax] = req.query.price.split("-").map(item => parseInt(item));
    if(!isNaN(priceMin) && !isNaN(priceMax)) {
      find.priceNewAdult = {
        $gte: priceMin,
        $lte: priceMax
      };
    }
  }
  // Hết Lọc theo mức giá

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
  const limitItems = 5;
  let page = 1;
  if(req.query.page) {
    const currentPage = parseInt(req.query.page);
    if(currentPage > 0) {
      page = currentPage;
    }
  }
  const totalRecord = await Tour.countDocuments(find);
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

  const tourList = await Tour
    .find(find)
    .sort({
      position: "desc"
    })
    .limit(limitItems)
    .skip(skip);

  for (const item of tourList) {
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

  // Danh sách danh mục
  const categoryList = await Category.find({
    deleted: false
  });
  const categoryTree = categoryHelper.buildCategoryTree(categoryList);
  // Hết Danh sách danh mục

  res.render("admin/pages/tour-list", {
    pageTitle: "Quản lý tour",
    tourList: tourList,
    accountAdminList: accountAdminList,
    categoryList: categoryTree,
    pagination: pagination
  })
}

module.exports.create = async (req, res) => {
  const categoryList = await Category.find({
    deleted: false
  })

  const categoryTree = categoryHelper.buildCategoryTree(categoryList);

  const cityList = await City.find({});

  res.render("admin/pages/tour-create", {
    pageTitle: "Tạo tour",
    categoryList: categoryTree,
    cityList: cityList
  })
}

module.exports.createPost = async (req, res) => {
  if(!req.permissions.includes("tour-create")) {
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
      const totalRecord = await Tour.countDocuments({});
      position = totalRecord + 1;
    }

    const priceAdult = req.body.priceAdult ? parseInt(req.body.priceAdult) : 0;
    const priceChildren = req.body.priceChildren ? parseInt(req.body.priceChildren) : 0;
    const priceBaby = req.body.priceBaby ? parseInt(req.body.priceBaby) : 0;

    const dataCreate = {
      name: req.body.name,
      category: req.body.category || "",
      position: position,
      status: req.body.status || "active",
      priceAdult: priceAdult,
      priceChildren: priceChildren,
      priceBaby: priceBaby,
      priceNewAdult: req.body.priceNewAdult ? parseInt(req.body.priceNewAdult) : priceAdult,
      priceNewChildren: req.body.priceNewChildren ? parseInt(req.body.priceNewChildren) : priceChildren,
      priceNewBaby: req.body.priceNewBaby ? parseInt(req.body.priceNewBaby) : priceBaby,
      stockAdult: req.body.stockAdult ? parseInt(req.body.stockAdult) : 0,
      stockChildren: req.body.stockChildren ? parseInt(req.body.stockChildren) : 0,
      stockBaby: req.body.stockBaby ? parseInt(req.body.stockBaby) : 0,
      locations: req.body.locations ? JSON.parse(req.body.locations) : [],
      time: req.body.time || "",
      vehicle: req.body.vehicle || "",
      departureDate: req.body.departureDate ? new Date(req.body.departureDate) : null,
      information: req.body.information || "",
      schedules: req.body.schedules ? JSON.parse(req.body.schedules) : [],
      createdBy: req.account.id,
      updatedBy: req.account.id
    };

    if(req.files && req.files.avatar) {
      dataCreate.avatar = req.files.avatar[0].path;
    }

    if(req.files && req.files.images && req.files.images.length > 0) {
      dataCreate.images = req.files.images.map(file => file.path);
    }

    const newRecord = new Tour(dataCreate);
    await newRecord.save();

    req.flash("success", "Tạo tour thành công!")

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Dữ liệu tour không hợp lệ!"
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
  const limitItems = 5;
  let page = 1;
  if(req.query.page) {
    const currentPage = parseInt(req.query.page);
    if(currentPage > 0) {
      page = currentPage;
    }
  }
  const totalRecord = await Tour.countDocuments(find);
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

  const tourList = await Tour
    .find(find)
    .sort({
      deletedAt: "desc"
    })
    .limit(limitItems)
    .skip(skip);

  for (const item of tourList) {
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

  res.render("admin/pages/tour-trash", {
    pageTitle: "Thùng rác tour",
    tourList: tourList,
    pagination: pagination
  })
}

module.exports.edit = async (req, res) => {
  try {
    const id = req.params.id;

    const tourDetail = await Tour.findOne({
      _id: id,
      deleted: false
    })

    if(tourDetail) {
      tourDetail.departureDateFormat = moment(tourDetail.departureDate).format("YYYY-MM-DD");

      const categoryList = await Category.find({
        deleted: false
      })
  
      const categoryTree = categoryHelper.buildCategoryTree(categoryList);
  
      const cityList = await City.find({});
  
      res.render("admin/pages/tour-edit", {
        pageTitle: "Chỉnh sửa tour",
        categoryList: categoryTree,
        cityList: cityList,
        tourDetail: tourDetail
      })
    } else {
      res.redirect(`/${pathAdmin}/tour/list`);
    }
  } catch (error) {
    res.redirect(`/${pathAdmin}/tour/list`);
  }
}

module.exports.editPatch = async (req, res) => {
  if(!req.permissions.includes("tour-edit")) {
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
      const totalRecord = await Tour.countDocuments({});
      position = totalRecord + 1;
    }

    const priceAdult = req.body.priceAdult ? parseInt(req.body.priceAdult) : 0;
    const priceChildren = req.body.priceChildren ? parseInt(req.body.priceChildren) : 0;
    const priceBaby = req.body.priceBaby ? parseInt(req.body.priceBaby) : 0;

    const dataUpdate = {
      name: req.body.name,
      category: req.body.category || "",
      position: position,
      status: req.body.status || "active",
      priceAdult: priceAdult,
      priceChildren: priceChildren,
      priceBaby: priceBaby,
      priceNewAdult: req.body.priceNewAdult ? parseInt(req.body.priceNewAdult) : priceAdult,
      priceNewChildren: req.body.priceNewChildren ? parseInt(req.body.priceNewChildren) : priceChildren,
      priceNewBaby: req.body.priceNewBaby ? parseInt(req.body.priceNewBaby) : priceBaby,
      stockAdult: req.body.stockAdult ? parseInt(req.body.stockAdult) : 0,
      stockChildren: req.body.stockChildren ? parseInt(req.body.stockChildren) : 0,
      stockBaby: req.body.stockBaby ? parseInt(req.body.stockBaby) : 0,
      locations: req.body.locations ? JSON.parse(req.body.locations) : [],
      time: req.body.time || "",
      vehicle: req.body.vehicle || "",
      departureDate: req.body.departureDate ? new Date(req.body.departureDate) : null,
      information: req.body.information || "",
      schedules: req.body.schedules ? JSON.parse(req.body.schedules) : [],
      updatedBy: req.account.id
    };

    if(req.files && req.files.avatar) {
      dataUpdate.avatar = req.files.avatar[0].path;
    }

    if(req.files && req.files.images && req.files.images.length > 0) {
      dataUpdate.images = req.files.images.map(file => file.path);
    }

    await Tour.updateOne({
      _id: id,
      deleted: false
    }, dataUpdate)

    req.flash("success", "Cập nhật tour thành công!")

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
  if(!req.permissions.includes("tour-delete")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }
  
  try {
    const id = req.params.id;
    
    await Tour.updateOne({
      _id: id
    }, {
      deleted: true,
      deletedBy: req.account.id,
      deletedAt: Date.now()
    })

    req.flash("success", "Xóa tour thành công!");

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
        if(!req.permissions.includes("tour-edit")) {
          res.json({
            code: "error",
            message: "Không có quyền sử dụng tính năng này!"
          })
          return;
        }
        await Tour.updateMany({
          _id: { $in: ids }
        }, {
          status: option
        });
        req.flash("success", "Đổi trạng thái thành công!");
        break;
      case "delete":
        if(!req.permissions.includes("tour-delete")) {
          res.json({
            code: "error",
            message: "Không có quyền sử dụng tính năng này!"
          })
          return;
        }
        await Tour.updateMany({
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

module.exports.undoPatch = async (req, res) => {
  if(!req.permissions.includes("tour-trash")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }
  
  try {
    const id = req.params.id;
    
    await Tour.updateOne({
      _id: id
    }, {
      deleted: false
    })

    req.flash("success", "Khôi phục tour thành công!");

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
  if(!req.permissions.includes("tour-trash")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }
  
  try {
    const id = req.params.id;
    
    await Tour.deleteOne({
      _id: id
    })

    req.flash("success", "Đã xóa vĩnh viễn tour thành công!");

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
  if(!req.permissions.includes("tour-trash")) {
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
        await Tour.updateMany({
          _id: { $in: ids }
        }, {
          deleted: false
        });
        req.flash("success", "Khôi phục thành công!");
        break;
      case "delete-destroy":
        await Tour.deleteMany({
          _id: { $in: ids }
        });
        req.flash("success", "Xóa viễn viễn thành công!");
        break;
    }

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không tồn tại trong hệ thông!"
    })
  }
}