const Tour = require("../../models/tour.model");
const Order = require("../../models/order.model");
const City = require("../../models/city.model");
const Coupon = require("../../models/coupon.model");

const variableConfig = require("../../config/variable");
const gererateHelper = require("../../helpers/generate.helper");
const sortHelper = require("../../helpers/sort.helper");
const tourHelper = require("../../helpers/tour.helper");

const axios = require('axios').default; // npm install axios
const CryptoJS = require('crypto-js'); // npm install crypto-js
const crypto = require("crypto");
const moment = require("moment");

module.exports.createPost = async (req, res) => {
  const deductedTours = [];
  let couponDeductedId = null;

  try {
    const orderCode = "OD" + gererateHelper.generateRandomNumber(10);
    const itemsFinal = [];
    const tourUpdates = [];

    // Kiểm tra toàn bộ tour và tồn kho trước khi trừ
    for (const item of req.body.items) {
      const quantityAdult = parseInt(item.quantityAdult) || 0;
      const quantityChildren = parseInt(item.quantityChildren) || 0;
      const quantityBaby = parseInt(item.quantityBaby) || 0;

      if(quantityAdult < 0 || quantityChildren < 0 || quantityBaby < 0 || (quantityAdult + quantityChildren + quantityBaby <= 0)) {
        res.json({
          code: "error",
          message: "Số lượng hành khách không hợp lệ!"
        });
        return;
      }

      const infoTour = await Tour.findOne({
        _id: item.tourId,
        status: "active",
        deleted: false
      });

      if(!infoTour) {
        res.json({
          code: "error",
          message: "Có tour không tồn tại hoặc đã ngừng hoạt động, vui lòng kiểm tra lại giỏ hàng!"
        });
        return;
      }

      if(infoTour.departureDate && moment(infoTour.departureDate).isBefore(moment().startOf("date"))) {
        res.json({
          code: "error",
          message: `Tour ${infoTour.name} đã qua ngày khởi hành, vui lòng chọn tour khác!`
        });
        return;
      }

      if(!tourHelper.hasPrices(infoTour)) {
        res.json({
          code: "error",
          message: `Tour ${infoTour.name} chưa cập nhật giá, vui lòng chọn tour khác!`
        });
        return;
      }

      const locationFrom = String(item.locationFrom ?? "").trim();
      if(Array.isArray(infoTour.locations) && infoTour.locations.length > 0) {
        const validLocations = infoTour.locations.map(loc => String(loc));
        if(!locationFrom || !validLocations.includes(locationFrom)) {
          res.json({
            code: "error",
            message: `Vui lòng chọn điểm khởi hành hợp lệ cho tour ${infoTour.name}!`
          });
          return;
        }
      }

      if(infoTour.stockAdult < quantityAdult || infoTour.stockChildren < quantityChildren || infoTour.stockBaby < quantityBaby) {
        res.json({
          code: "error",
          message: `Số lượng chỗ của tour ${infoTour.name} đã hết, vui lòng chọn lại`
        });
        return;
      }

      itemsFinal.push({
        tourId: infoTour.id,
        locationFrom: locationFrom,
        quantityAdult: quantityAdult,
        quantityChildren: quantityChildren,
        quantityBaby: quantityBaby,
        priceNewAdult: infoTour.priceNewAdult,
        priceNewChildren: infoTour.priceNewChildren,
        priceNewBaby: infoTour.priceNewBaby,
        departureDate: infoTour.departureDate,
        avatar: infoTour.avatar,
        name: infoTour.name
      });

      tourUpdates.push({
        tourId: infoTour.id,
        quantityAdult: quantityAdult,
        quantityChildren: quantityChildren,
        quantityBaby: quantityBaby
      });
    }

    // Tạm tính
    const subTotal = itemsFinal.reduce((sum, item) => {
      return sum + ((item.priceNewAdult * item.quantityAdult) + (item.priceNewChildren * item.quantityChildren) + (item.priceNewBaby * item.quantityBaby));
    }, 0);

    // Kiểm tra & áp dụng mã giảm giá (nếu có)
    let discount = 0;
    let couponCode = "";
    let couponApplied = null;

    if(req.body.couponCode) {
      const codeInput = req.body.couponCode.trim().toUpperCase();
      const coupon = await Coupon.findOne({
        code: codeInput,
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

      couponCode = coupon.code;
      couponApplied = coupon;
    }

    // Trừ tồn kho các tour theo điều kiện nguyên tử để tránh âm kho khi đặt đồng thời
    for (const u of tourUpdates) {
      const updateResult = await Tour.updateOne({
        _id: u.tourId,
        status: "active",
        deleted: false,
        stockAdult: { $gte: u.quantityAdult },
        stockChildren: { $gte: u.quantityChildren },
        stockBaby: { $gte: u.quantityBaby }
      }, {
        $inc: {
          stockAdult: -u.quantityAdult,
          stockChildren: -u.quantityChildren,
          stockBaby: -u.quantityBaby
        }
      });

      if(updateResult.modifiedCount === 0) {
        for (const prev of deductedTours) {
          await Tour.updateOne({ _id: prev.tourId }, {
            $inc: {
              stockAdult: prev.quantityAdult,
              stockChildren: prev.quantityChildren,
              stockBaby: prev.quantityBaby
            }
          });
        }
        res.json({
          code: "error",
          message: "Số lượng chỗ còn lại của tour vừa thay đổi, vui lòng kiểm tra lại giỏ hàng!"
        });
        return;
      }

      deductedTours.push(u);
    }

    // Trừ số lượng mã giảm giá (nếu có) theo điều kiện nguyên tử
    if(couponApplied) {
      const couponUpdate = await Coupon.updateOne({
        _id: couponApplied.id,
        quantity: { $gte: 1 }
      }, {
        $inc: { quantity: -1 }
      });

      if(couponUpdate.modifiedCount === 0) {
        for (const prev of deductedTours) {
          await Tour.updateOne({ _id: prev.tourId }, {
            $inc: {
              stockAdult: prev.quantityAdult,
              stockChildren: prev.quantityChildren,
              stockBaby: prev.quantityBaby
            }
          });
        }
        deductedTours.length = 0;
        res.json({
          code: "error",
          message: "Mã giảm giá đã hết lượt sử dụng!"
        });
        return;
      }
      couponDeductedId = couponApplied.id;
    }

    // Thanh toán
    const total = Math.max(0, subTotal - discount);

    const newRecord = new Order({
      orderCode: orderCode,
      userId: req.user ? req.user.id : "",
      fullName: req.body.fullName,
      phone: req.body.phone,
      note: req.body.note || "",
      items: itemsFinal,
      subTotal: subTotal,
      discount: discount,
      couponCode: couponCode,
      total: total,
      paymentMethod: req.body.paymentMethod,
      paymentStatus: "unpaid", // unpaid: chưa thanh toán, paid: đã thanh toán
      status: "initial" // initial: khởi tạo, done: hoàn thành, cancel: hủy
    });
    await newRecord.save();

    res.json({
      code: "success",
      message: "Đặt hàng thành công!",
      orderId: newRecord.id
    })
  } catch (error) {
    console.log(error);

    // Hoàn tồn kho & lượt mã giảm giá nếu lỗi xảy ra sau khi đã trừ
    for (const prev of deductedTours) {
      try {
        await Tour.updateOne({ _id: prev.tourId }, {
          $inc: {
            stockAdult: prev.quantityAdult,
            stockChildren: prev.quantityChildren,
            stockBaby: prev.quantityBaby
          }
        });
      } catch (e) {}
    }
    if (couponDeductedId) {
      try {
        await Coupon.updateOne({ _id: couponDeductedId }, { $inc: { quantity: 1 } });
      } catch (e) {}
    }

    res.json({
      code: "error",
      message: "Đặt hàng không thành công!"
    })
  }
}

module.exports.success = async (req, res) => {
  try {
    const { orderId, phone } = req.query;

    const orderDetail = await Order.findOne({
      _id: orderId,
      phone: phone
    })

    if(!orderDetail) {
      res.redirect("/");
      return;
    }

    const paymentMethodInfo = variableConfig.paymentMethod.find(item => item.value == orderDetail.paymentMethod);
    orderDetail.paymentMethodName = paymentMethodInfo ? paymentMethodInfo.label : "";

    const paymentStatusInfo = variableConfig.paymentStatus.find(item => item.value == orderDetail.paymentStatus);
    orderDetail.paymentStatusName = paymentStatusInfo ? paymentStatusInfo.label : "";

    const statusInfo = variableConfig.orderStatus.find(item => item.value == orderDetail.status);
    orderDetail.statusName = statusInfo ? statusInfo.label : "";

    orderDetail.createdAtFormat = moment(orderDetail.createdAt).format("HH:mm - DD/MM/YYYY");

    for (const item of orderDetail.items) {
      const infoTour = await Tour.findOne({
        _id: item.tourId,
        deleted: false
      })

      if(infoTour) {
        item.slug = infoTour.slug;
      }

      item.departureDateFormat = moment(item.departureDate).format("DD/MM/YYYY");

      const locationFrom = String(item.locationFrom ?? "").trim();
      if(locationFrom) {
        const city = await City.findById(locationFrom);
        if(city) {
          item.locationFromName = city.name;
        }
      }
    }

    res.render("client/pages/order-success", {
      pageTitle: "Đặt hàng thành công",
      orderDetail: orderDetail
    });
  } catch (error) {
    console.log(error);
    res.redirect("/");
  }
}

module.exports.paymentZaloPay = async (req, res) => {
  let orderDetail = null;
  try {
    const orderId = req.query.orderId;
  
    orderDetail = await Order.findOne({
      _id: orderId,
      paymentStatus: "unpaid",
      deleted: false
    });

    if(!orderDetail) {
      res.redirect("/");
      return;
    }

    // APP INFO
    const config = {
      app_id: process.env.ZALOPAY_APPID,
      key1: process.env.ZALOPAY_KEY1,
      key2: process.env.ZALOPAY_KEY2,
      endpoint: `${process.env.ZALOPAY_DOMAIN}/v2/create`
    };

    const embed_data = {
      redirecturl: `${process.env.DOMAIN_WEBSITE}/order/success?orderId=${orderDetail.id}&phone=${orderDetail.phone}`
    };

    const items = [{}];
    const transID = Math.floor(Math.random() * 1000000);
    const order = {
      app_id: config.app_id,
      app_trans_id: `${moment().format('YYMMDD')}_${transID}`, // translation missing: vi.docs.shared.sample_code.comments.app_trans_id
      app_user: `${orderDetail.phone}-${orderDetail.id}`,
      app_time: Date.now(), // miliseconds
      item: JSON.stringify(items),
      embed_data: JSON.stringify(embed_data),
      amount: orderDetail.total,
      description: `Thanh toán đơn hàng ${orderDetail.orderCode}`,
      bank_code: "",
      callback_url: `${process.env.DOMAIN_WEBSITE}/order/payment-zalopay-result`
    };

    // appid|app_trans_id|appuser|amount|apptime|embeddata|item
    const data = config.app_id + "|" + order.app_trans_id + "|" + order.app_user + "|" + order.amount + "|" + order.app_time + "|" + order.embed_data + "|" + order.item;
    order.mac = CryptoJS.HmacSHA256(data, config.key1).toString();

    const response = await axios.post(config.endpoint, null, { params: order });
    if(response.data.return_code == 1) {
      res.redirect(response.data.order_url);
    } else {
      req.flash("error", "Không thể khởi tạo thanh toán ZaloPay lúc này, đơn hàng của bạn vẫn được lưu!");
      res.redirect(`/order/success?orderId=${orderDetail.id}&phone=${orderDetail.phone}`);
    }
  } catch (error) {
    req.flash("error", "Khởi tạo thanh toán ZaloPay thất bại!");
    if (orderDetail) {
      res.redirect(`/order/success?orderId=${orderDetail.id}&phone=${orderDetail.phone}`);
    } else {
      res.redirect("/");
    }
  }
}

module.exports.paymentZaloPayResultPost = async (req, res) => {
  const config = {
    key2: process.env.ZALOPAY_KEY2
  };

  let result = {};

  try {
    let dataStr = req.body.data;
    let reqMac = req.body.mac;

    let mac = CryptoJS.HmacSHA256(dataStr, config.key2).toString();
    console.log("mac =", mac);


    // kiểm tra callback hợp lệ (đến từ ZaloPay server)
    if (reqMac !== mac) {
      // callback không hợp lệ
      result.return_code = -1;
      result.return_message = "mac not equal";
    }
    else {
      // thanh toán thành công
      let dataJson = JSON.parse(dataStr);
      const [ phone, orderId ] = dataJson.app_user.split("-");

      await Order.updateOne({
        _id: orderId,
        phone: phone,
        deleted: false
      }, {
        paymentStatus: "paid"
      })

      result.return_code = 1;
      result.return_message = "success";
    }
  } catch (ex) {
    result.return_code = 0; // ZaloPay server sẽ callback lại (tối đa 3 lần)
    result.return_message = ex.message;
  }

  // thông báo kết quả cho ZaloPay server
  res.json(result);
}

module.exports.paymentVNPay = async (req, res) => {
  let orderDetail = null;
  try {
    const orderId = req.query.orderId;
  
    orderDetail = await Order.findOne({
      _id: orderId,
      paymentStatus: "unpaid",
      deleted: false
    });

    if(!orderDetail) {
      res.redirect("/");
      return;
    }

    let date = new Date();
    let createDate = moment(date).format('YYYYMMDDHHmmss');
    
    let ipAddr = req.headers['x-forwarded-for'] ||
        req.ip ||
        req.socket.remoteAddress ||
        "127.0.0.1";
    
    let tmnCode = process.env.VNPAY_CODE;
    let secretKey = process.env.VNPAY_SECRET;
    let vnpUrl = process.env.VNPAY_URL;

    if(!tmnCode || !secretKey || !vnpUrl) {
      req.flash("error", "Cổng thanh toán VNPay chưa được cấu hình, vui lòng chọn phương thức khác hoặc liên hệ hỗ trợ!");
      res.redirect(`/order/success?orderId=${orderDetail.id}&phone=${orderDetail.phone}`);
      return;
    }
    let returnUrl = `${process.env.DOMAIN_WEBSITE}/order/payment-vnpay-result`;
    let orderIdVNP = `${orderId}-${Date.now()}`;
    let amount = orderDetail.total;
    let bankCode = "";
    
    let locale = "vn";
    let currCode = 'VND';
    let vnp_Params = {};
    vnp_Params['vnp_Version'] = '2.1.0';
    vnp_Params['vnp_Command'] = 'pay';
    vnp_Params['vnp_TmnCode'] = tmnCode;
    vnp_Params['vnp_Locale'] = locale;
    vnp_Params['vnp_CurrCode'] = currCode;
    vnp_Params['vnp_TxnRef'] = orderIdVNP;
    vnp_Params['vnp_OrderInfo'] = 'Thanh toan cho ma GD:' + orderIdVNP;
    vnp_Params['vnp_OrderType'] = 'other';
    vnp_Params['vnp_Amount'] = amount * 100;
    vnp_Params['vnp_ReturnUrl'] = returnUrl;
    vnp_Params['vnp_IpAddr'] = ipAddr;
    vnp_Params['vnp_CreateDate'] = createDate;
    if(bankCode !== null && bankCode !== ''){
        vnp_Params['vnp_BankCode'] = bankCode;
    }

    vnp_Params = sortHelper.sortObject(vnp_Params);

    let querystring = require('qs');
    let signData = querystring.stringify(vnp_Params, { encode: false });
    let hmac = crypto.createHmac("sha512", secretKey);
    let signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex"); 
    vnp_Params['vnp_SecureHash'] = signed;
    vnpUrl += '?' + querystring.stringify(vnp_Params, { encode: false });

    res.redirect(vnpUrl)
  } catch (error) {
    req.flash("error", "Khởi tạo thanh toán VNPay thất bại!");
    if (orderDetail) {
      res.redirect(`/order/success?orderId=${orderDetail.id}&phone=${orderDetail.phone}`);
    } else {
      res.redirect("/");
    }
  }
}

module.exports.paymentVNPayResult = async (req, res) => {
  try {
    let vnp_Params = { ...req.query };

    let secureHash = vnp_Params['vnp_SecureHash'];
    let secretKey = process.env.VNPAY_SECRET;

    if (!secretKey || !secureHash || !vnp_Params['vnp_TxnRef']) {
      res.redirect("/");
      return;
    }

    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];

    vnp_Params = sortHelper.sortObject(vnp_Params);

    let querystring = require('qs');
    let signData = querystring.stringify(vnp_Params, { encode: false });
    let hmac = crypto.createHmac("sha512", secretKey);
    let signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex");

    const sigBuf = Buffer.from(String(secureHash), "utf-8");
    const expectedBuf = Buffer.from(signed, "utf-8");
    const isSignatureValid = sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf);
    
    if(isSignatureValid){
      if(vnp_Params["vnp_ResponseCode"] == "00" && vnp_Params["vnp_TransactionStatus"] == "00") {
        const [ orderId ] = vnp_Params["vnp_TxnRef"].split("-");

        const orderDetail = await Order.findOne({
          _id: orderId,
          deleted: false
        });

        if(!orderDetail) {
          res.redirect("/");
          return;
        }

        await Order.updateOne({
          _id: orderId,
          deleted: false
        }, {
          paymentStatus: "paid"
        })

        res.redirect(`${process.env.DOMAIN_WEBSITE}/order/success?orderId=${orderId}&phone=${orderDetail.phone}`);
      } else {
        res.redirect("/");
      }
    } else{
      res.redirect("/");
    }
  } catch (error) {
    res.redirect("/");
  }
}

module.exports.paymentMoMo = async (req, res) => {
  let orderDetail = null;
  try {
    const orderId = req.query.orderId;

    orderDetail = await Order.findOne({
      _id: orderId,
      paymentStatus: "unpaid",
      deleted: false
    });

    if(!orderDetail) {
      res.redirect("/");
      return;
    }

    const partnerCode = process.env.MOMO_PARTNER_CODE || "MOMO";
    const accessKey = process.env.MOMO_ACCESS_KEY || "F8BBA842ECF85";
    const secretKey = process.env.MOMO_SECRET_KEY || "K951B6PE1waDMi640xX08PD3vg6EkVlz";
    const endpoint = process.env.MOMO_ENDPOINT || "https://test-payment.momo.vn/v2/gateway/api/create";

    const requestId = `${partnerCode}${Date.now()}`;
    const orderIdMoMo = `${orderDetail.id}-${Date.now()}`;
    const orderInfo = `Thanh toán đơn hàng ${orderDetail.orderCode}`;
    const redirectUrl = `${process.env.DOMAIN_WEBSITE}/order/success?orderId=${orderDetail.id}&phone=${orderDetail.phone}`;
    const ipnUrl = `${process.env.DOMAIN_WEBSITE}/order/payment-momo-result`;
    const amount = String(orderDetail.total);
    const requestType = "captureWallet";
    const extraData = Buffer.from(JSON.stringify({
      orderId: orderDetail.id,
      phone: orderDetail.phone
    })).toString("base64");

    const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${orderIdMoMo}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;

    const signature = crypto
      .createHmac("sha256", secretKey)
      .update(rawSignature)
      .digest("hex");

    const requestBody = {
      partnerCode: partnerCode,
      accessKey: accessKey,
      requestId: requestId,
      amount: amount,
      orderId: orderIdMoMo,
      orderInfo: orderInfo,
      redirectUrl: redirectUrl,
      ipnUrl: ipnUrl,
      extraData: extraData,
      requestType: requestType,
      signature: signature,
      lang: "vi"
    };

    const response = await axios.post(endpoint, requestBody, {
      headers: {
        "Content-Type": "application/json"
      }
    });

    if(response.data && response.data.resultCode == 0 && response.data.payUrl) {
      res.redirect(response.data.payUrl);
    } else {
      req.flash("error", "Không thể khởi tạo thanh toán MoMo lúc này, đơn hàng của bạn vẫn được lưu!");
      res.redirect(`/order/success?orderId=${orderDetail.id}&phone=${orderDetail.phone}`);
    }
  } catch (error) {
    console.log(error);
    req.flash("error", "Khởi tạo thanh toán MoMo thất bại!");
    if (orderDetail) {
      res.redirect(`/order/success?orderId=${orderDetail.id}&phone=${orderDetail.phone}`);
    } else {
      res.redirect("/");
    }
  }
}

module.exports.paymentMoMoResultPost = async (req, res) => {
  try {
    const accessKey = process.env.MOMO_ACCESS_KEY || "F8BBA842ECF85";
    const secretKey = process.env.MOMO_SECRET_KEY || "K951B6PE1waDMi640xX08PD3vg6EkVlz";

    const {
      amount,
      extraData,
      message,
      orderId,
      orderInfo,
      orderType,
      partnerCode,
      payType,
      requestId,
      responseTime,
      resultCode,
      transId,
      signature
    } = req.body;

    const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&message=${message}&orderId=${orderId}&orderInfo=${orderInfo}&orderType=${orderType}&partnerCode=${partnerCode}&payType=${payType}&requestId=${requestId}&responseTime=${responseTime}&resultCode=${resultCode}&transId=${transId}`;

    const expectedSignature = crypto
      .createHmac("sha256", secretKey)
      .update(rawSignature)
      .digest("hex");

    if(signature === expectedSignature && resultCode == 0) {
      let realOrderId = orderId ? orderId.split("-")[0] : "";
      if(extraData) {
        try {
          const decoded = JSON.parse(Buffer.from(extraData, "base64").toString("utf-8"));
          if(decoded.orderId) {
            realOrderId = decoded.orderId;
          }
        } catch (e) {}
      }

      if(realOrderId) {
        await Order.updateOne({
          _id: realOrderId,
          deleted: false
        }, {
          paymentStatus: "paid"
        });
      }
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({
      code: "error",
      message: error.message
    });
  }
}
