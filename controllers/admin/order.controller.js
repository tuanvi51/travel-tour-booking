const Order = require("../../models/order.model");
const City = require("../../models/city.model");
const variableConfig = require("../../config/variable");
const moment = require("moment");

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
    const keywordRegex = new RegExp(req.query.keyword.trim(), "i");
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

    const dataUpdate = {
      fullName: req.body.fullName,
      phone: req.body.phone,
      note: req.body.note,
      paymentMethod: req.body.paymentMethod,
      paymentStatus: req.body.paymentStatus,
      status: req.body.status,
      updatedBy: req.account.id
    };

    await Order.updateOne({
      _id: id,
      deleted: false
    }, dataUpdate);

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
    const keywordRegex = new RegExp(req.query.keyword.trim(), "i");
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