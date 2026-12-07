const Joi = require('joi');

module.exports.createPost = (req, res, next) => {
  const schema = Joi.object({
    fullName: Joi.string()
      .required()
      .min(2)
      .max(100)
      .messages({
        "string.empty": "Vui lòng nhập họ tên!",
        "string.min": "Họ tên phải có ít nhất 2 ký tự!",
        "string.max": "Họ tên không được vượt quá 100 ký tự!"
      }),
    phone: Joi.string()
      .required()
      .messages({
        "string.empty": "Vui lòng nhập số điện thoại!"
      }),
    note: Joi.string().allow(''),
    paymentMethod: Joi.string()
      .valid("money", "momo", "vnpay", "zalopay", "bank")
      .required()
      .messages({
        "any.only": "Phương thức thanh toán không hợp lệ!"
      }),
    couponCode: Joi.string().allow(''),
    items: Joi.array()
      .min(1)
      .items(
        Joi.object({
          tourId: Joi.string().required(),
          locationFrom: Joi.string().allow(''),
          quantityAdult: Joi.number().integer().min(0).required(),
          quantityChildren: Joi.number().integer().min(0).required(),
          quantityBaby: Joi.number().integer().min(0).required()
        }).unknown(true)
      )
      .required()
      .messages({
        "array.min": "Vui lòng chọn ít nhất 1 tour để đặt!"
      })
  });

  const { error } = schema.validate(req.body);

  if(error) {
    const errorMessage = error.details[0].message;
    res.json({
      code: "error",
      message: errorMessage
    });
    return;
  }

  next();
}
