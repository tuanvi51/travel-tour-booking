const Order = require("../../models/order.model");
const Tour = require("../../models/tour.model");
const Coupon = require("../../models/coupon.model");
const City = require("../../models/city.model");
const variableConfig = require("../../config/variable");
const moment = require("moment");
const searchHelper = require("../../helpers/search.helper");

module.exports.list = async (req, res) => {
  const find = {
    deleted: false
  };

  // Lọc theo trạng thái đơn hàng
  if(req.query.status) {
    find.status = req.query.status;
  }
  // Hết Lọc theo trạng thái đơn hàng

  // Lọc theo ngày đặt
  const dateFilter = {};
  if(req.query.startDate) {
    const startDate = moment(req.query.startDate).startOf("date").toDate();
    dateFilter.$gte = startDate;
  }
  if(req.query.endDate) {
    const endDate = moment(req.query.endDate).endOf("date").toDate();
    dateFilter.$lte = endDate;
  }
  if(Object.keys(dateFilter).length > 0) {
    find.createdAt = dateFilter;
  }
  // Hết Lọc theo ngày đặt

  // Lọc theo phương thức thanh toán
  if(req.query.paymentMethod) {
    find.paymentMethod = req.query.paymentMethod;
  }
  // Hết Lọc theo phương thức thanh toán

  // Lọc theo trạng thái thanh toán
  if(req.query.paymentStatus) {
    find.paymentStatus = req.query.paymentStatus;
  }
  // Hết Lọc theo trạng thái thanh toán

  // Tìm kiếm
  if(req.query.keyword) {
    const keywordRegex = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    find.$or = [
      { orderCode: keywordRegex },
      { fullName: keywordRegex },
      { phone: keywordRegex }
    ];
  }
  // Hết Tìm kiếm

  // Phân trang
  const limitItems = 5;
  let page = 1;
  if(req.query.page) {
    const currentPage = parseInt(req.query.page);
    if(currentPage > 0) {
      page = currentPage;
    }
  }
  const totalRecord = await Order.countDocuments(find);
  const totalPage = Math.ceil(totalRecord/limitItems);
  if(page > totalPage && totalPage > 0) {
    page = totalPage;
  }
  const skip = (page - 1) * limitItems;
  const pagination = {
    skip: skip,
    totalRecord: totalRecord,
    totalPage: totalPage
  };
  // Hết Phân trang

  const orderList = await Order
    .find(find)
    .sort({
      createdAt: "desc"
    })
    .limit(limitItems)
    .skip(skip);

  for (const orderDetail of orderList) {
    const paymentMethodInfo = variableConfig.paymentMethod.find(item => item.value == orderDetail.paymentMethod);
    orderDetail.paymentMethodName = paymentMethodInfo ? paymentMethodInfo.label : "";

    const paymentStatusInfo = variableConfig.paymentStatus.find(item => item.value == orderDetail.paymentStatus);
    orderDetail.paymentStatusName = paymentStatusInfo ? paymentStatusInfo.label : "";

    const statusInfo = variableConfig.orderStatus.find(item => item.value == orderDetail.status);
    orderDetail.statusName = statusInfo ? statusInfo.label : "";

    orderDetail.createdAtTime = moment(orderDetail.createdAt).format("HH:mm");
    orderDetail.createdAtDate = moment(orderDetail.createdAt).format("DD/MM/YYYY");
  }

  res.render("admin/pages/order-list", {
    pageTitle: "Quản lý đơn hàng",
    orderList: orderList,
    paymentMethod: variableConfig.paymentMethod,
    paymentStatus: variableConfig.paymentStatus,
    orderStatus: variableConfig.orderStatus,
    pagination: pagination
  })
}

module.exports.edit = async (req, res) => {
  try {
    const id = req.params.id;

    const orderDetail = await Order.findOne({
      _id: id,
      deleted: false
    })

    if(!orderDetail) {
      res.redirect(`/${pathAdmin}/order/list`);
      return;
    }

    orderDetail.createdAtFormat = moment(orderDetail.createdAt).format("YYYY-MM-DDTHH:mm");

    for (const item of orderDetail.items) {
      if(item.locationFrom) {
        const city = await City.findOne({
          _id: item.locationFrom
        });
        item.locationFromName = city ? city.name : "";
      } else {
        item.locationFromName = "";
      }
      item.departureDateFormat = moment(item.departureDate).format("DD/MM/YYYY");
    }

    res.render("admin/pages/order-edit", {
      pageTitle: `Đơn hàng: ${orderDetail.orderCode}`,
      orderDetail: orderDetail,
      paymentMethod: variableConfig.paymentMethod,
      paymentStatus: variableConfig.paymentStatus,
      orderStatus: variableConfig.orderStatus
    })
  } catch (error) {
    res.redirect(`/${pathAdmin}/order/list`);
  }
}

module.exports.editPatch = async (req, res) => {
  if(!req.permissions.includes("order-edit")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;

    const order = await Order.findOne({
      _id: id,
      deleted: false
    });

    if(!order) {
      res.json({
        code: "error",
        message: "Thông tin đơn hàng không hợp lệ!"
      })
      return;
    }

    const prevStatus = order.status;
    const nextStatus = req.body.status;

    const dataUpdate = {
      fullName: req.body.fullName,
      phone: req.body.phone,
      note: req.body.note,
      paymentMethod: req.body.paymentMethod,
      paymentStatus: req.body.paymentStatus,
      status: nextStatus,
      updatedBy: req.account.id
    };

    if(prevStatus !== "cancel" && nextStatus === "cancel") {
      // Khóa chuyển trạng thái nguyên tử trước khi hoàn tồn kho/coupon để chống hoàn trùng khi gửi đồng thời
      const orderUpdate = await Order.updateOne({
        _id: id,
        status: prevStatus,
        deleted: false
      }, dataUpdate);

      if(orderUpdate.modifiedCount === 0) {
        res.json({
          code: "error",
          message: "Trạng thái đơn hàng vừa được thay đổi, vui lòng tải lại trang!"
        });
        return;
      }

      for (const item of (order.items || [])) {
        await Tour.updateOne({
          _id: item.tourId
        }, {
          $inc: {
            stockAdult: item.quantityAdult || 0,
            stockChildren: item.quantityChildren || 0,
            stockBaby: item.quantityBaby || 0
          }
        });
      }

      if(order.couponCode) {
        await Coupon.updateOne({
          code: order.couponCode,
          deleted: false
        }, {
          $inc: { quantity: 1 }
        });
      }
    } else if(prevStatus === "cancel" && nextStatus !== "cancel") {
      // Trừ lại tồn kho & lượt mã giảm giá nguyên tử khi khôi phục đơn từ Hủy
      const reDeducted = [];
      const rollbackTours = async () => {
        for (const prev of reDeducted) {
          await Tour.updateOne({ _id: prev.tourId }, {
            $inc: {
              stockAdult: prev.qtyAdult,
              stockChildren: prev.qtyChildren,
              stockBaby: prev.qtyBaby
            }
          });
        }
      };

      for (const item of (order.items || [])) {
        const qtyAdult = item.quantityAdult || 0;
        const qtyChildren = item.quantityChildren || 0;
        const qtyBaby = item.quantityBaby || 0;

        const updateTour = await Tour.updateOne({
          _id: item.tourId,
          stockAdult: { $gte: qtyAdult },
          stockChildren: { $gte: qtyChildren },
          stockBaby: { $gte: qtyBaby }
        }, {
          $inc: {
            stockAdult: -qtyAdult,
            stockChildren: -qtyChildren,
            stockBaby: -qtyBaby
          }
        });

        if(updateTour.modifiedCount === 0) {
          await rollbackTours();
          res.json({
            code: "error",
            message: "Không đủ chỗ trống để khôi phục đơn hàng này!"
          });
          return;
        }
        reDeducted.push({ tourId: item.tourId, qtyAdult, qtyChildren, qtyBaby });
      }

      let couponDeducted = false;
      if(order.couponCode) {
        const couponUpdate = await Coupon.updateOne({
          code: order.couponCode,
          deleted: false,
          quantity: { $gte: 1 }
        }, {
          $inc: { quantity: -1 }
        });

        if(couponUpdate.modifiedCount === 0) {
          await rollbackTours();
          res.json({
            code: "error",
            message: "Mã giảm giá của đơn hàng đã hết lượt hoặc không còn hiệu lực!"
          });
          return;
        }
        couponDeducted = true;
      }

      const orderUpdate = await Order.updateOne({
        _id: id,
        status: prevStatus,
        deleted: false
      }, dataUpdate);

      if(orderUpdate.modifiedCount === 0) {
        await rollbackTours();
        if(couponDeducted) {
          await Coupon.updateOne({ code: order.couponCode, deleted: false }, { $inc: { quantity: 1 } });
        }
        res.json({
          code: "error",
          message: "Trạng thái đơn hàng vừa được thay đổi, vui lòng tải lại trang!"
        });
        return;
      }
    } else {
      await Order.updateOne({
        _id: id,
        deleted: false
      }, dataUpdate);
    }

    req.flash("success", "Cập nhật đơn hàng thành công!");

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Thông tin đơn hàng không hợp lệ!"
    })
  }
}

module.exports.deletePatch = async (req, res) => {
  if(!req.permissions.includes("order-delete")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;

    await Order.updateOne({
      _id: id
    }, {
      deleted: true,
      deletedBy: req.account.id,
      deletedAt: Date.now()
    });

    req.flash("success", "Xóa đơn hàng thành công!");

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không hợp lệ!"
    })
  }
}

module.exports.trash = async (req, res) => {
  const find = {
    deleted: true
  };

  // Tìm kiếm
  if(req.query.keyword) {
    const keywordRegex = new RegExp(searchHelper.escapeRegex(req.query.keyword.trim()), "i");
    find.$or = [
      { orderCode: keywordRegex },
      { fullName: keywordRegex },
      { phone: keywordRegex }
    ];
  }
  // Hết Tìm kiếm

  // Phân trang
  const limitItems = 5;
  let page = 1;
  if(req.query.page) {
    const currentPage = parseInt(req.query.page);
    if(currentPage > 0) {
      page = currentPage;
    }
  }
  const totalRecord = await Order.countDocuments(find);
  const totalPage = Math.ceil(totalRecord/limitItems);
  if(page > totalPage && totalPage > 0) {
    page = totalPage;
  }
  const skip = (page - 1) * limitItems;
  const pagination = {
    skip: skip,
    totalRecord: totalRecord,
    totalPage: totalPage
  };
  // Hết Phân trang

  const orderList = await Order
    .find(find)
    .sort({
      deletedAt: "desc"
    })
    .limit(limitItems)
    .skip(skip);

  for (const orderDetail of orderList) {
    const paymentMethodInfo = variableConfig.paymentMethod.find(item => item.value == orderDetail.paymentMethod);
    orderDetail.paymentMethodName = paymentMethodInfo ? paymentMethodInfo.label : "";

    const paymentStatusInfo = variableConfig.paymentStatus.find(item => item.value == orderDetail.paymentStatus);
    orderDetail.paymentStatusName = paymentStatusInfo ? paymentStatusInfo.label : "";

    const statusInfo = variableConfig.orderStatus.find(item => item.value == orderDetail.status);
    orderDetail.statusName = statusInfo ? statusInfo.label : "";

    orderDetail.createdAtTime = moment(orderDetail.createdAt).format("HH:mm");
    orderDetail.createdAtDate = moment(orderDetail.createdAt).format("DD/MM/YYYY");
  }

  res.render("admin/pages/order-trash", {
    pageTitle: "Thùng rác đơn hàng",
    orderList: orderList,
    pagination: pagination
  })
}

module.exports.undoPatch = async (req, res) => {
  if(!req.permissions.includes("order-trash")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;

    await Order.updateOne({
      _id: id
    }, {
      deleted: false
    });

    req.flash("success", "Khôi phục đơn hàng thành công!");

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không hợp lệ!"
    })
  }
}

module.exports.deleteDestroyPatch = async (req, res) => {
  if(!req.permissions.includes("order-trash")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const id = req.params.id;

    await Order.deleteOne({
      _id: id
    });

    req.flash("success", "Đã xóa vĩnh viễn đơn hàng thành công!");

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không hợp lệ!"
    })
  }
}

module.exports.trashChangeMultiPatch = async (req, res) => {
  if(!req.permissions.includes("order-trash")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    })
    return;
  }

  try {
    const { option, ids } = req.body;

    switch (option) {
      case "undo":
        await Order.updateMany({
          _id: { $in: ids }
        }, {
          deleted: false
        });
        req.flash("success", "Khôi phục thành công!");
        break;
      case "delete-destroy":
        await Order.deleteMany({
          _id: { $in: ids }
        });
        req.flash("success", "Xóa vĩnh viễn thành công!");
        break;
    }

    res.json({
      code: "success"
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Id không tồn tại trong hệ thống!"
    })
  }
}