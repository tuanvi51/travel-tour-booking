const Coupon = require("../../models/coupon.model");

module.exports.checkPost = async (req, res) => {
  try {
    const code = (req.body.code || "").trim().toUpperCase();
    const subTotal = parseInt(req.body.subTotal) || 0;

    if(!code) {
      res.json({
        code: "error",
        message: "Vui lòng nhập mã giảm giá!"
      });
      return;
    }

    const coupon = await Coupon.findOne({
      code: code,
      status: "active",
      deleted: false
    });

    if(!coupon) {
      res.json({
        code: "error",
        message: "Mã giảm giá không tồn tại hoặc đã ngừng áp dụng!"
      });
      return;
    }

    if(coupon.expireAt && new Date(coupon.expireAt) < new Date()) {
      res.json({
        code: "error",
        message: "Mã giảm giá đã hết hạn!"
      });
      return;
    }

    if(coupon.quantity <= 0) {
      res.json({
        code: "error",
        message: "Mã giảm giá đã hết lượt sử dụng!"
      });
      return;
    }

    if(coupon.minOrderValue > 0 && subTotal < coupon.minOrderValue) {
      res.json({
        code: "error",
        message: `Đơn hàng tối thiểu ${coupon.minOrderValue.toLocaleString("vi-VN")}đ để áp dụng mã này!`
      });
      return;
    }

    let discount = 0;
    if(coupon.type == "percent") {
      discount = Math.floor((subTotal * coupon.value) / 100);
      if(coupon.maxDiscount > 0 && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
    } else {
      discount = coupon.value;
    }

    if(discount > subTotal) {
      discount = subTotal;
    }

    res.json({
      code: "success",
      message: "Áp dụng mã giảm giá thành công!",
      couponCode: coupon.code,
      discount: discount
    });
  } catch (error) {
    res.json({
      code: "error",
      message: "Kiểm tra mã giảm giá thất bại!"
    });
  }
}
