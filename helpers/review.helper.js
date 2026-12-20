const Review = require("../models/review.model");
const Tour = require("../models/tour.model");

module.exports.recalculateTourRating = async (tourId) => {
  const stats = await Review.aggregate([
    {
      $match: {
        tourId: String(tourId),
        status: "active",
        deleted: false
      }
    },
    {
      $group: {
        _id: "$tourId",
        avgRating: { $avg: "$rating" },
        totalRating: { $sum: 1 }
      }
    }
  ]);

  const ratingAvg = stats.length > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const ratingTotal = stats.length > 0 ? stats[0].totalRating : 0;

  await Tour.updateOne(
    { _id: tourId },
    {
      ratingAvg: ratingAvg,
      ratingTotal: ratingTotal
    }
  );

  return { ratingAvg, ratingTotal };
};
