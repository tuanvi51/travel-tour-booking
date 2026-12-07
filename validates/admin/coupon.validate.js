const Joi = require('joi');

module.exports.createPost = (req, res, next) => {
  const schema = Joi.object({
    code: Joi.string()
      .required()
      .messages({
        "string.empty": "Vui lòng nhập mã giảm giá!"
      }),
    name: Joi.string().allow(''),
    type: Joi.string().valid("percent", "amount").required(),
    value: Joi.number().min(1).required().messages({
      "number.base": "Giá trị giảm phải là số!",
      "number.min": "Giá trị giảm phải lớn hơn 0!"
    }),
    maxDiscount: Joi.number().min(0).allow('', null),
    minOrderValue: Joi.number().min(0).allow('', null),
    quantity: Joi.number().integer().min(0).allow('', null),
    expireAt: Joi.string().allow('', null),
    status: Joi.string().valid("active", "inactive").allow('')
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
