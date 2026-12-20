const Joi = require("joi");

module.exports.reviewPost = (req, res, next) => {
  const schema = Joi.object({
    fullName: Joi.string()
      .trim()
      .required()
      .min(2)
      .max(80)
      .messages({
        "string.empty": "Vui lòng nhập họ tên!",
        "any.required": "Vui lòng nhập họ tên!",
        "string.min": "Họ tên phải có ít nhất 2 ký tự!",
        "string.max": "Họ tên không được vượt quá 80 ký tự!"
      }),
    rating: Joi.number()
      .integer()
      .min(1)
      .max(5)
      .required()
      .messages({
        "number.base": "Số sao đánh giá không hợp lệ!",
        "number.min": "Đánh giá tối thiểu 1 sao!",
        "number.max": "Đánh giá tối đa 5 sao!"
      }),
    comment: Joi.string()
      .trim()
      .required()
      .min(5)
      .max(1000)
      .messages({
        "string.empty": "Vui lòng nhập nội dung đánh giá!",
        "any.required": "Vui lòng nhập nội dung đánh giá!",
        "string.min": "Nội dung đánh giá phải có ít nhất 5 ký tự!",
        "string.max": "Nội dung đánh giá không được vượt quá 1000 ký tự!"
      })
  });

  const { error } = schema.validate(req.body);
  if (error) {
    res.json({ code: "error", message: error.details[0].message });
    return;
  }
  next();
};
