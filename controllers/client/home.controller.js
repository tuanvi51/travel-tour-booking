const Tour = require("../../models/tour.model");
const Category = require("../../models/category.model");
const Blog = require("../../models/blog.model");
const moment = require("moment");
const categoryHelper = require("../../helpers/category.helper");

module.exports.home = async (req, res) => {
  // Section 2
  const tourListSection2 = await Tour
    .find({
      deleted: false,
      status: "active"
    })
    .sort({
      position: "desc"
    })
    .limit(6);

  let maxDiscountAmount = 0;
  for(const item of tourListSection2) {
    item.departureDateFormat = moment(item.departureDate).format("DD/MM/YYYY");
    const discountAmt = Number.isFinite(item.priceNewAdult) ? (item.priceAdult || 0) - item.priceNewAdult : 0;
    if(discountAmt > maxDiscountAmount) {
      maxDiscountAmount = discountAmt;
    }
  }
  const clockExpire = moment().add(7, "days").format("YYYY-MM-DDTHH:mm:ss");
  const currentYear = new Date().getFullYear();
  // End Section 2

  // Địa điểm hot (tính động từ danh mục con có tour thật)
  const subCategories = await Category.find({
    parent: { $ne: "" },
    deleted: false,
    status: "active"
  }).sort({ position: "desc" }).limit(6);

  const hotDestinations = [];
  for (const cat of subCategories) {
    const ids = await categoryHelper.getAllSubcategoryIds(cat.id);
    const tourCount = await Tour.countDocuments({
      category: { $in: ids },
      deleted: false,
      status: "active"
    });
    if(tourCount > 0) {
      hotDestinations.push({
        name: cat.name.replace(/^Tour\s+/i, ""),
        slug: cat.slug,
        avatar: cat.avatar || "/assets/images/product-1.jpg",
        tourCount: tourCount
      });
    }
    if(hotDestinations.length >= 4) break;
  }
  // End Địa điểm hot

  // Tìm danh mục gốc cho Section 4 & Section 6
  const rootCategoryList = await Category.find({
    parent: "",
    deleted: false,
    status: "active"
  }).sort({
    position: "desc"
  });

  // Section 4: Tour Trong Nước
  let categorySection4 = rootCategoryList.find(item => item.slug.includes("trong-nuoc")) || rootCategoryList[0] || null;
  let tourListSection4 = [];
  if(categorySection4) {
    const listCategoryId = await categoryHelper.getAllSubcategoryIds(categorySection4.id);

    tourListSection4 = await Tour
      .find({
        category: { $in: listCategoryId },
        deleted: false,
        status: "active"
      })
      .sort({
        position: "desc"
      })
      .limit(8);

    for(const item of tourListSection4) {
      item.departureDateFormat = moment(item.departureDate).format("DD/MM/YYYY");
    }
  }
  // End Section 4: Tour Trong Nước

  // Section 6: Tour Nước Ngoài
  let categorySection6 = rootCategoryList.find(item => item.slug.includes("nuoc-ngoai")) || rootCategoryList[1] || null;
  let tourListSection6 = [];
  if(categorySection6) {
    const listCategoryId6 = await categoryHelper.getAllSubcategoryIds(categorySection6.id);

    tourListSection6 = await Tour
      .find({
        category: { $in: listCategoryId6 },
        deleted: false,
        status: "active"
      })
      .sort({
        position: "desc"
      })
      .limit(8);

    for(const item of tourListSection6) {
      item.departureDateFormat = moment(item.departureDate).format("DD/MM/YYYY");
    }
  }
  // End Section 6: Tour Nước Ngoài

  // Section 8: Tin Tức Mới (ưu tiên bài nổi bật đặt ở vị trí thẻ lớn index 1)
  const featuredBlog = await Blog.findOne({
    deleted: false,
    status: "active",
    featured: true
  }).sort({ createdAt: "desc" });

  let blogListSection8 = [];
  if (featuredBlog) {
    const otherBlogs = await Blog.find({
      _id: { $ne: featuredBlog.id },
      deleted: false,
      status: "active"
    }).sort({ createdAt: "desc" }).limit(4);

    if (otherBlogs.length >= 1) {
      blogListSection8 = [otherBlogs[0], featuredBlog, ...otherBlogs.slice(1)];
    } else {
      blogListSection8 = [featuredBlog];
    }
  } else {
    blogListSection8 = await Blog.find({
      deleted: false,
      status: "active"
    }).sort({ createdAt: "desc" }).limit(5);
  }

  for (const item of blogListSection8) {
    item.createdAtFormat = moment(item.createdAt).format("DD/MM/YYYY");
  }
  // End Section 8

  res.render("client/pages/home", {
    pageTitle: "Trang chủ",
    clockExpire: clockExpire,
    currentYear: currentYear,
    maxDiscountAmount: maxDiscountAmount,
    hotDestinations: hotDestinations,
    tourListSection2: tourListSection2,
    categorySection4: categorySection4,
    tourListSection4: tourListSection4,
    categorySection6: categorySection6,
    tourListSection6: tourListSection6,
    blogListSection8: blogListSection8
  });
}

module.exports.contact = async (req, res) => {
  res.render("client/pages/contact", {
    pageTitle: "Liên hệ"
  });
}

module.exports.terms = async (req, res) => {
  res.render("client/pages/policy", {
    pageTitle: "Điều khoản dịch vụ",
    policyType: "terms"
  });
}

module.exports.privacy = async (req, res) => {
  res.render("client/pages/policy", {
    pageTitle: "Chính sách bảo mật",
    policyType: "privacy"
  });
}
