const Joi = require("joi");

module.exports.createPost = (req, res, next) => {
  const schema = Joi.object({
    title: Joi.string()
      .trim()
      .required()
      .min(5)
      .max(200)
      .messages({
        "string.empty": "Vui lòng nhập tiêu đề bài viết!",
        "any.required": "Vui lòng nhập tiêu đề bài viết!",
        "string.min": "Tiêu đề phải có ít nhất 5 ký tự!",
        "string.max": "Tiêu đề không được vượt quá 200 ký tự!"
      }),
    status: Joi.string().valid("active", "inactive").allow(""),
    featured: Joi.alternatives().try(Joi.boolean(), Joi.string().valid("true", "false", "")),
    description: Joi.string().allow(""),
    content: Joi.string().allow(""),
    avatar: Joi.string().allow("")
  });

  const { error } = schema.validate(req.body);
  if (error) {
    res.json({ code: "error", message: error.details[0].message });
    return;
  }
  next();
};
