const Joi = require('joi');

module.exports.editPatch = (req, res, next) => {
  const schema = Joi.object({
    fullName: Joi.string()
      .required()
      .messages({
        "string.empty": "Vui lòng nhập họ tên!"
      }),
    phone: Joi.string()
      .required()
      .messages({
        "string.empty": "Vui lòng nhập số điện thoại!"
      }),
    note: Joi.string().allow(''),
    paymentMethod: Joi.string().valid("money", "momo", "vnpay", "zalopay", "bank").required(),
    paymentStatus: Joi.string().valid("unpaid", "paid").required(),
    status: Joi.string().valid("initial", "done", "cancel").required()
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
