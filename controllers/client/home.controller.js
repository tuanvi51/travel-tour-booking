const Tour = require("../../models/tour.model");
const Category = require("../../models/category.model");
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
    .limit(6)

  for(const item of tourListSection2) {
    item.departureDateFormat = moment(item.departureDate).format("DD/MM/YYYY");
  }
  const clockExpire = moment().add(7, "days").format("YYYY-MM-DDTHH:mm:ss");
  // End Section 2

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
      .limit(8)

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
      .limit(8)

    for(const item of tourListSection6) {
      item.departureDateFormat = moment(item.departureDate).format("DD/MM/YYYY");
    }
  }
  // End Section 6: Tour Nước Ngoài

  res.render("client/pages/home", {
    pageTitle: "Trang chủ",
    clockExpire: clockExpire,
    tourListSection2: tourListSection2,
    categorySection4: categorySection4,
    tourListSection4: tourListSection4,
    categorySection6: categorySection6,
    tourListSection6: tourListSection6
  })
}