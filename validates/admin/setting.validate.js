const Joi = require('joi');

const passwordValidator = (value, helpers) => {
  if (!/[A-Z]/.test(value)) {
    return helpers.error('password.uppercase');
  }
  if (!/[a-z]/.test(value)) {
    return helpers.error('password.lowercase');
  }
  if (!/\d/.test(value)) {
    return helpers.error('password.number');
  }
  if (!/[@$!%*?&]/.test(value)) {
    return helpers.error('password.special');
  }
  return value;
};

const passwordMessages = {
  "string.empty": "Vui lòng nhập mật khẩu!",
  "string.min": "Mật khẩu phải chứa ít nhất 8 ký tự!",
  "password.uppercase": "Mật khẩu phải chứa ít nhất một chữ cái in hoa!",
  "password.lowercase": "Mật khẩu phải chứa ít nhất một chữ cái thường!",
  "password.number": "Mật khẩu phải chứa ít nhất một chữ số!",
  "password.special": "Mật khẩu phải chứa ít nhất một ký tự đặc biệt!"
};

module.exports.websiteInfoPatch = (req, res, next) => {
  const schema = Joi.object({
    websiteName: Joi.string()
      .required()
      .messages({
        "string.empty": "Vui lòng nhập tên website!"
      }),
    phone: Joi.string().allow(''),
    email: Joi.string()
      .allow('')
      .email()
      .messages({
        "string.email": "Email không đúng định dạng!"
      }),
    address: Joi.string().allow(''),
    heroDesc: Joi.string().allow(''),
    bankName: Joi.string().allow(''),
    bankAccountName: Joi.string().allow(''),
    bankAccountNumber: Joi.string().allow(''),
    facebook: Joi.string().allow(''),
    instagram: Joi.string().allow(''),
    twitter: Joi.string().allow(''),
    youtube: Joi.string().allow(''),
    logo: Joi.string().allow(''),
    favicon: Joi.string().allow('')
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

module.exports.accountAdminCreatePost = (req, res, next) => {
  const schema = Joi.object({
    fullName: Joi.string()
      .required()
      .min(5)
      .max(50)
      .messages({
        "string.empty": "Vui lòng nhập họ tên!",
        "any.required": "Vui lòng nhập họ tên!",
        "string.min": "Họ tên phải có ít nhất 5 ký tự!",
        "string.max": "Họ tên không được vượt quá 50 ký tự!"
      }),
    email: Joi.string()
      .required()
      .email()
      .messages({
        "string.empty": "Vui lòng nhập email!",
        "any.required": "Vui lòng nhập email!",
        "string.email": "Email không đúng định dạng!"
      }),
    phone: Joi.string().allow(''),
    role: Joi.string().allow(''),
    positionCompany: Joi.string().allow(''),
    status: Joi.string().valid("initial", "active", "inactive").allow(''),
    password: Joi.string()
      .required()
      .min(8)
      .custom(passwordValidator)
      .messages({
        ...passwordMessages,
        "any.required": "Vui lòng nhập mật khẩu!"
      }),
    avatar: Joi.string().allow('')
  });

  const { error } = schema.validate(req.body);

  if(error) {
    res.json({
      code: "error",
      message: error.details[0].message
    });
    return;
  }

  next();
}

module.exports.accountAdminEditPatch = (req, res, next) => {
  const schema = Joi.object({
    fullName: Joi.string()
      .required()
      .min(5)
      .max(50)
      .messages({
        "string.empty": "Vui lòng nhập họ tên!",
        "any.required": "Vui lòng nhập họ tên!",
        "string.min": "Họ tên phải có ít nhất 5 ký tự!",
        "string.max": "Họ tên không được vượt quá 50 ký tự!"
      }),
    email: Joi.string()
      .required()
      .email()
      .messages({
        "string.empty": "Vui lòng nhập email!",
        "any.required": "Vui lòng nhập email!",
        "string.email": "Email không đúng định dạng!"
      }),
    phone: Joi.string().allow(''),
    role: Joi.string().allow(''),
    positionCompany: Joi.string().allow(''),
    status: Joi.string().valid("initial", "active", "inactive").allow(''),
    password: Joi.string()
      .allow('')
      .min(8)
      .custom(passwordValidator)
      .messages(passwordMessages),
    avatar: Joi.string().allow('')
  });

  const { error } = schema.validate(req.body);

  if(error) {
    res.json({
      code: "error",
      message: error.details[0].message
    });
    return;
  }

  next();
}

module.exports.rolePost = (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string()
      .required()
      .messages({
        "string.empty": "Vui lòng nhập tên nhóm quyền!"
      }),
    description: Joi.string().allow(''),
    permissions: Joi.array().items(Joi.string())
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
