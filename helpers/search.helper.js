const slugify = require("slugify");

module.exports.escapeRegex = (str = "") => {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

module.exports.slugifyVi = (str = "") => {
  const slug = slugify(String(str).trim(), {
    lower: true,
    locale: "vi"
  });
  return module.exports.escapeRegex(slug);
};
