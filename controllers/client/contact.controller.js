const Contact = require("../../models/contact.model");

module.exports.createPost = async (req, res) => {
  try {
    const { email } = req.body;

    const existEmail = await Contact.findOne({
      email: email,
      deleted: false
    });

    if(existEmail) {
      res.json({
        code: "error",
        message: "Email của bạn đã được đăng ký!"
      });
      return;
    }

    const newRecord = new Contact({
      email: email
    });
    await newRecord.save();

    req.flash("success", "Cảm ơn bạn đã đăng ký nhận tin tức!");

    res.json({
      code: "success"
    });
  } catch (error) {
    res.json({
      code: "error",
      message: "Đăng ký thất bại!"
    });
  }
}