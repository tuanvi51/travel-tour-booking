const moment = require("moment");
const Review = require("../../models/review.model");
const Tour = require("../../models/tour.model");
const reviewHelper = require("../../helpers/review.helper");
const searchHelper = require("../../helpers/search.helper");

module.exports.list = async (req, res) => {
  const find = { deleted: false };

  if (req.query.status) {
    find.status = req.query.status;
  }
  if (req.query.rating) {
    const ratingVal = parseInt(req.query.rating);
    if (ratingVal >= 1 && ratingVal <= 5) {
      find.rating = ratingVal;
    }
  }
  if (req.query.keyword) {
    const keywordRegex = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    find.$or = [
      { fullName: keywordRegex },
      { comment: keywordRegex }
    ];
  }

  const limitItems = 10;
  let page = 1;
  if (req.query.page) {
    const currentPage = parseInt(req.query.page);
    if (currentPage > 0) page = currentPage;
  }
  const totalRecord = await Review.countDocuments(find);
  const totalPage = Math.ceil(totalRecord / limitItems);
  if (page > totalPage && totalPage > 0) page = totalPage;
  const skip = (page - 1) * limitItems;
  const pagination = { skip, totalRecord, totalPage };

  const reviewList = await Review
    .find(find)
    .sort({ createdAt: "desc" })
    .limit(limitItems)
    .skip(skip);

  for (const item of reviewList) {
    if (item.tourId) {
      const tour = await Tour.findOne({ _id: item.tourId }).select("name slug");
      item.tourName = tour ? tour.name : "(Tour đã xóa)";
      item.tourSlug = tour ? tour.slug : "";
    }
    item.createdAtFormat = moment(item.createdAt).format("HH:mm - DD/MM/YYYY");
  }

  res.render("admin/pages/review-list", {
    pageTitle: "Quản lý đánh giá",
    reviewList,
    pagination
  });
};

module.exports.changeStatusPatch = async (req, res) => {
  if (!req.permissions.includes("review-edit")) {
    res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
    return;
  }

  try {
    const review = await Review.findOne({ _id: req.params.id, deleted: false });
    if (!review) {
      res.json({ code: "error", message: "Đánh giá không tồn tại!" });
      return;
    }

    const nextStatus = review.status === "active" ? "hidden" : "active";
    await Review.updateOne({ _id: review.id }, { status: nextStatus });
    await reviewHelper.recalculateTourRating(review.tourId);

    req.flash("success", nextStatus === "active" ? "Đã hiển thị đánh giá!" : "Đã ẩn đánh giá!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({ code: "error", message: "Id không hợp lệ!" });
  }
};

module.exports.deletePatch = async (req, res) => {
  if (!req.permissions.includes("review-delete")) {
    res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
    return;
  }

  try {
    const review = await Review.findOne({ _id: req.params.id });
    if (!review) {
      res.json({ code: "error", message: "Đánh giá không tồn tại!" });
      return;
    }

    await Review.updateOne({ _id: review.id }, {
      deleted: true,
      deletedBy: req.account.id,
      deletedAt: Date.now()
    });
    await reviewHelper.recalculateTourRating(review.tourId);

    req.flash("success", "Xóa đánh giá thành công!");
    res.json({ code: "success" });
  } catch (error) {
    res.json({ code: "error", message: "Id không hợp lệ!" });
  }
};

module.exports.changeMultiPatch = async (req, res) => {
  try {
    const { option, ids } = req.body;
    const affectedReviews = await Review.find({ _id: { $in: ids } }).select("tourId");
    const tourIds = [...new Set(affectedReviews.map(r => r.tourId).filter(Boolean))];

    switch (option) {
      case "active":
      case "hidden":
        if (!req.permissions.includes("review-edit")) {
          res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
          return;
        }
        await Review.updateMany({ _id: { $in: ids } }, { status: option });
        req.flash("success", "Đổi trạng thái thành công!");
        break;
      case "delete":
        if (!req.permissions.includes("review-delete")) {
          res.status(403).json({ code: "error", message: "Không có quyền sử dụng tính năng này!" });
          return;
        }
        await Review.updateMany({ _id: { $in: ids } }, { deleted: true, deletedBy: req.account.id, deletedAt: Date.now() });
        req.flash("success", "Xóa đánh giá thành công!");
        break;
    }

    for (const tourId of tourIds) {
      await reviewHelper.recalculateTourRating(tourId);
    }

    res.json({ code: "success" });
  } catch (error) {
    res.json({ code: "error", message: "Id không tồn tại trong hệ thống!" });
  }
};
