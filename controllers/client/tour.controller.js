const Category = require("../../models/category.model");
const Tour = require("../../models/tour.model");
const City = require("../../models/city.model");
const Review = require("../../models/review.model");
const reviewHelper = require("../../helpers/review.helper");
const tourHelper = require("../../helpers/tour.helper");
const moment = require("moment");

module.exports.detail = async (req, res) => {
  const slug = req.params.slug;

  // Tìm tour theo slug
  const tourDetail = await Tour.findOne({
    slug: slug,
    status: "active",
    deleted: false
  })

  if(tourDetail) {
    // Tăng lượt xem tour
    await Tour.updateOne({
      _id: tourDetail.id
    }, {
      $inc: { views: 1 }
    });

    // Breadcrumb
    const breadcrumb = {
      image: tourDetail.avatar,
      title: tourDetail.name,
      list: [
        {
          link: "/",
          title: "Trang Chủ"
        }
      ]
    };

    const category = await Category.findOne({
      _id: tourDetail.category,
      deleted: false,
      status: "active"
    })

    if(category) {
      // Tìm danh mục cha
      if(category.parent) {
        const parentCategory = await Category.findOne({
          _id: category.parent,
          deleted: false,
          status: "active"
        })

        if(parentCategory) {
          breadcrumb.list.push({
            link: `/category/${parentCategory.slug}`,
            title: parentCategory.name
          })
        }
      }

      // Thêm danh mục hiện tại
      breadcrumb.list.push({
        link: `/category/${category.slug}`,
        title: category.name,
      })
    }

    breadcrumb.list.push({
      link: `/tour/detail/${slug}`,
      title: tourDetail.name
    });
    // End Breadcrumb

    // Thông tin chi tiết
    tourDetail.departureDateFormat = moment(tourDetail.departureDate).format("DD/MM/YYYY");
    tourDetail.isExpired = Boolean(tourDetail.departureDate && moment(tourDetail.departureDate).isBefore(moment().startOf("date")));
    tourDetail.hasPrices = tourHelper.hasPrices(tourDetail);

    const cityList = await City.find({
      _id: { $in: tourDetail.locations }
    });

    const reviewList = await Review.find({
      tourId: tourDetail.id,
      status: "active",
      deleted: false
    }).sort({ createdAt: "desc" });

    for (const rv of reviewList) {
      rv.createdAtFormat = moment(rv.createdAt).format("HH:mm - DD/MM/YYYY");
    }
    // Hết Thông tin chi tiết

    res.render("client/pages/tour-detail", {
      pageTitle: "Chi tiết tour",
      breadcrumb: breadcrumb,
      tourDetail: tourDetail,
      cityList: cityList,
      reviewList: reviewList
    })
  } else {
    res.redirect("/");
  }
  // Hết Tìm tour theo slug
}

module.exports.reviewPost = async (req, res) => {
  try {
    const tourDetail = await Tour.findOne({
      slug: req.params.slug,
      status: "active",
      deleted: false
    });

    if (!tourDetail) {
      res.json({ code: "error", message: "Tour không tồn tại!" });
      return;
    }

    const newReview = new Review({
      tourId: tourDetail.id,
      userId: req.user ? req.user.id : "",
      fullName: req.body.fullName.trim(),
      rating: parseInt(req.body.rating),
      comment: req.body.comment.trim(),
      status: "active"
    });
    await newReview.save();

    const stats = await reviewHelper.recalculateTourRating(tourDetail.id);

    req.flash("success", "Cảm ơn bạn đã gửi đánh giá!");
    res.json({
      code: "success",
      ratingAvg: stats.ratingAvg,
      ratingTotal: stats.ratingTotal
    });
  } catch (error) {
    res.json({ code: "error", message: "Gửi đánh giá thất bại!" });
  }
}
