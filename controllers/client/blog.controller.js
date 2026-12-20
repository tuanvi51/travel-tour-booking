const moment = require("moment");
const Blog = require("../../models/blog.model");
const searchHelper = require("../../helpers/search.helper");

module.exports.list = async (req, res) => {
  const find = {
    status: "active",
    deleted: false
  };

  if (req.query.keyword && req.query.keyword.trim()) {
    const keywordSlug = searchHelper.slugifyVi(req.query.keyword);
    const keywordRegex = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    find.$or = keywordSlug
      ? [{ slug: new RegExp(keywordSlug, "i") }, { title: keywordRegex }]
      : [{ title: keywordRegex }];
  }

  const limitItems = 6;
  let page = 1;
  if (req.query.page) {
    const currentPage = parseInt(req.query.page);
    if (currentPage > 0) page = currentPage;
  }
  const totalRecord = await Blog.countDocuments(find);
  const totalPage = Math.ceil(totalRecord / limitItems);
  if (page > totalPage && totalPage > 0) page = totalPage;
  const skip = (page - 1) * limitItems;

  const blogList = await Blog
    .find(find)
    .sort({ featured: "desc", createdAt: "desc" })
    .limit(limitItems)
    .skip(skip);

  for (const item of blogList) {
    item.createdAtFormat = moment(item.createdAt).format("DD/MM/YYYY");
  }

  res.render("client/pages/blog-list", {
    pageTitle: "Tin tức du lịch",
    blogList,
    keyword: req.query.keyword || "",
    pagination: { currentPage: page, totalPage, totalRecord }
  });
};

module.exports.detail = async (req, res) => {
  const blogDetail = await Blog.findOne({
    slug: req.params.slug,
    status: "active",
    deleted: false
  });

  if (!blogDetail) {
    res.redirect("/blog");
    return;
  }

  await Blog.updateOne({ _id: blogDetail.id }, { $inc: { views: 1 } });
  blogDetail.views = (blogDetail.views || 0) + 1;
  blogDetail.createdAtFormat = moment(blogDetail.createdAt).format("DD/MM/YYYY");

  const relatedBlogs = await Blog.find({
    _id: { $ne: blogDetail.id },
    status: "active",
    deleted: false
  }).sort({ createdAt: "desc" }).limit(3);

  for (const item of relatedBlogs) {
    item.createdAtFormat = moment(item.createdAt).format("DD/MM/YYYY");
  }

  res.render("client/pages/blog-detail", {
    pageTitle: blogDetail.title,
    blogDetail,
    relatedBlogs
  });
};
