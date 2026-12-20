const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    tourId: String,
    userId: {
      type: String,
      default: ""
    },
    fullName: String,
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 5
    },
    comment: String,
    status: {
      type: String,
      default: "active" // active | hidden
    },
    deleted: {
      type: Boolean,
      default: false
    },
    deletedBy: String,
    deletedAt: Date
  },
  {
    timestamps: true
  }
);

const Review = mongoose.model("Review", schema, "reviews");

module.exports = Review;
