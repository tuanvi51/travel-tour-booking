const Joi = require('joi');

module.exports.editPatch = (req, res, next) => {
  const schema = Joi.object({
    fullName: Joi.string()
      .trim()
      .required()
      .min(2)
      .max(60)
      .messages({
        "string.empty": "Vui lòng nhập họ tên!",
        "any.required": "Vui lòng nhập họ tên!",
        "string.min": "Họ tên phải có ít nhất 2 ký tự!",
        "string.max": "Họ tên không được vượt quá 60 ký tự!"
      }),
    email: Joi.string()
      .trim()
      .required()
      .email()
      .messages({
        "string.empty": "Vui lòng nhập email!",
        "any.required": "Vui lòng nhập email!",
        "string.email": "Email không đúng định dạng!"
      }),
    phone: Joi.string().allow(''),
    address: Joi.string().allow(''),
    status: Joi.string().valid("active", "inactive").required(),
    password: Joi.string().allow('').min(6).messages({
      "string.min": "Mật khẩu phải có ít nhất 6 ký tự!"
    }),
    avatar: Joi.string().allow('')
  });

  const { error } = schema.validate(req.body);
  if (error) {
    res.json({ code: "error", message: error.details[0].message });
    return;
  }
  next();
};
