const mongoose = require("mongoose");
const slug = require("mongoose-slug-updater");
mongoose.plugin(slug);

const schema = new mongoose.Schema(
  {
    title: String,
    slug: {
      type: String,
      slug: "title",
      unique: true
    },
    avatar: {
      type: String,
      default: ""
    },
    description: {
      type: String,
      default: ""
    },
    content: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      default: "active"
    },
    featured: {
      type: Boolean,
      default: false
    },
    views: {
      type: Number,
      default: 0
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

const Blog = mongoose.model("Blog", schema, "blogs");

module.exports = Blog;
