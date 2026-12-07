const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    code: {
      type: String,
      unique: true
    },
    name: String,
    type: {
      type: String,
      default: "percent" // percent: phần trăm, amount: số tiền cố định
    },
    value: {
      type: Number,
      default: 0
    },
    maxDiscount: {
      type: Number,
      default: 0
    },
    minOrderValue: {
      type: Number,
      default: 0
    },
    quantity: {
      type: Number,
      default: 0
    },
    expireAt: Date,
    status: {
      type: String,
      default: "active"
    },
    createdBy: String,
    updatedBy: String,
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

const Coupon = mongoose.model('Coupon', schema, "coupons");

module.exports = Coupon;
