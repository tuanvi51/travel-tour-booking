const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    fullName: String,
    email: String,
    password: String,
    phone: {
      type: String,
      default: ""
    },
    address: {
      type: String,
      default: ""
    },
    avatar: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      default: "active" // active | inactive
    },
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

schema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { deleted: false } }
);

const User = mongoose.model('User', schema, "users");

module.exports = User;
