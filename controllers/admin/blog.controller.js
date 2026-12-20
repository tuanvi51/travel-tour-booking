const moment = require("moment");
const Blog = require("../../models/blog.model");
const AccountAdmin = require("../../models/account-admin.model");
const searchHelper = require("../../helpers/search.helper");

module.exports.list = async (req, res) => {
  const find = { deleted: false };

  if (req.query.status) {
    find.status = req.query.status;
  }

  if (req.query.keyword && req.query.keyword.trim()) {
    const keywordSlug = searchHelper.slugifyVi(req.query.keyword);
    const keywordRegex = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    find.$or = keywordSlug
      ? [{ slug: new RegExp(keywordSlug, "i") }, { title: keywordRegex }]
      : [{ title: keywordRegex }];
  }

  const limitItems = 10;
  let page = 1;
  if (req.query.page) {
    const currentPage = parseInt(req.query.page);
    if (currentPage > 0) page = currentPage;
  }
  const totalRecord = await Blog.countDocuments(find);
  const totalPage = Math.ceil(totalRecord / limitItems);
  if (page > totalPage && totalPage > 0) page = totalPage;
  const skip = (page - 1) * limitItems;
  const pagination = { skip, totalRecord, totalPage };

  const blogList = await Blog
    .find(find)
    .sort({ createdAt: "desc" })
    .limit(limitItems)
    .skip(skip);

  for (const item of blogList) {
    if (item.createdBy) {
      const acc = await AccountAdmin.findOne({ _id: item.createdBy });
      if (acc) item.createdByFullName = acc.fullName;
    }
    item.createdAtFormat = moment(item.createdAt).format("HH:mm - DD/MM/YYYY");
  }

  res.render("admin/pages/blog-list", {
    pageTitle: "Quản lý tin tức",
    blogList,
    pagination
  });
};

module.exports.create = async (req, res) => {
  res.render("admin/pages/blog-create", {
    pageTitle: "Tạo bài viết"
  });
};

module.exports.createPost = async (req, res) => {
  if (!req.permissions.includes("blog-create")) {
    res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
    return;
  }

  try {
    const newRecord = new Blog({
      title: req.body.title.trim(),
      status: req.body.status || "active",
      featured: req.body.featured === true || req.body.featured === "true",
      description: req.body.description || "",
      content: req.body.content || "",
      avatar: req.file ? req.file.path : "/assets/images/blog-1.jpg",
      createdBy: req.account.id,
      updatedBy: req.account.id
    });
    await newRecord.save();

    req.flash("success", "Tạo bài viết thành công!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({ code: "error", message: "Tạo bài viết thất bại!" });
  }
};

module.exports.edit = async (req, res) => {
  try {
    const blogDetail = await Blog.findOne({
      _id: req.params.id,
      deleted: false
    });
    if (!blogDetail) {
      res.redirect(`/${pathAdmin}/blog/list`);
      return;
    }
    res.render("admin/pages/blog-edit", {
      pageTitle: "Chỉnh sửa bài viết",
      blogDetail
    });
  } catch (error) {
    res.redirect(`/${pathAdmin}/blog/list`);
  }
};

module.exports.editPatch = async (req, res) => {
  if (!req.permissions.includes("blog-edit")) {
    res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
    return;
  }

  try {
    const dataUpdate = {
      title: req.body.title.trim(),
      status: req.body.status || "active",
      featured: req.body.featured === true || req.body.featured === "true",
      description: req.body.description || "",
      content: req.body.content || "",
      updatedBy: req.account.id
    };

    if (req.file) {
      dataUpdate.avatar = req.file.path;
    }

    await Blog.updateOne({ _id: req.params.id, deleted: false }, dataUpdate);

    req.flash("success", "Cập nhật bài viết thành công!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({ code: "error", message: "Id không hợp lệ!" });
  }
};

module.exports.deletePatch = async (req, res) => {
  if (!req.permissions.includes("blog-delete")) {
    res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
    return;
  }

  try {
    await Blog.updateOne({ _id: req.params.id }, {
      deleted: true,
      deletedBy: req.account.id,
      deletedAt: Date.now()
    });
    req.flash("success", "Xóa bài viết thành công!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({ code: "error", message: "Id không hợp lệ!" });
  }
};

module.exports.changeMultiPatch = async (req, res) => {
  try {
    const { option, ids } = req.body;
    switch (option) {
      case "active":
      case "inactive":
        if (!req.permissions.includes("blog-edit")) {
          res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
          return;
        }
        await Blog.updateMany({ _id: { $in: ids } }, { status: option, updatedBy: req.account.id });
        req.flash("success", "Đổi trạng thái thành công!");
        break;
      case "delete":
        if (!req.permissions.includes("blog-delete")) {
          res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
          return;
        }
        await Blog.updateMany({ _id: { $in: ids } }, { deleted: true, deletedBy: req.account.id, deletedAt: Date.now() });
        req.flash("success", "Xóa bài viết thành công!");
        break;
    }
    res.json({ code: "success" });
  } catch (error) {
    res.json({ code: "error", message: "Id không tồn tại trong hệ thống!" });
  }
};

module.exports.trash = async (req, res) => {
  const find = { deleted: true };
  if (req.query.keyword && req.query.keyword.trim()) {
    const keywordSlug = searchHelper.slugifyVi(req.query.keyword);
    find.slug = keywordSlug ? new RegExp(keywordSlug, "i") : undefined;
    if (!keywordSlug) {
      delete find.slug;
      find.title = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    }
  }

  const limitItems = 10;
  let page = 1;
  if (req.query.page) {
    const currentPage = parseInt(req.query.page);
    if (currentPage > 0) page = currentPage;
  }
  const totalRecord = await Blog.countDocuments(find);
  const totalPage = Math.ceil(totalRecord / limitItems);
  if (page > totalPage && totalPage > 0) page = totalPage;
  const skip = (page - 1) * limitItems;
  const pagination = { skip, totalRecord, totalPage };

  const blogList = await Blog.find(find).sort({ deletedAt: "desc" }).limit(limitItems).skip(skip);
  for (const item of blogList) {
    item.deletedAtFormat = moment(item.deletedAt).format("HH:mm - DD/MM/YYYY");
  }

  res.render("admin/pages/blog-trash", {
    pageTitle: "Thùng rác tin tức",
    blogList,
    pagination
  });
};

module.exports.undoPatch = async (req, res) => {
  if (!req.permissions.includes("blog-trash")) {
    res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
    return;
  }
  try {
    await Blog.updateOne({ _id: req.params.id }, { deleted: false });
    req.flash("success", "Khôi phục bài viết thành công!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({ code: "error", message: "Id không hợp lệ!" });
  }
};

module.exports.deleteDestroyPatch = async (req, res) => {
  if (!req.permissions.includes("blog-trash")) {
    res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
    return;
  }
  try {
    await Blog.deleteOne({ _id: req.params.id });
    req.flash("success", "Đã xóa vĩnh viễn bài viết!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({ code: "error", message: "Id không hợp lệ!" });
  }
};

module.exports.trashChangeMultiPatch = async (req, res) => {
  if (!req.permissions.includes("blog-trash")) {
    res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
    return;
  }
  try {
    const { option, ids } = req.body;
    if (option === "undo") {
      await Blog.updateMany({ _id: { $in: ids } }, { deleted: false });
      req.flash("success", "Khôi phục thành công!");
    } else if (option === "delete-destroy") {
      await Blog.deleteMany({ _id: { $in: ids } });
      req.flash("success", "Xóa vĩnh viễn thành công!");
    }
    res.json({ code: "success" });
  } catch (error) {
    res.json({ code: "error", message: "Id không tồn tại trong hệ thống!" });
  }
};
