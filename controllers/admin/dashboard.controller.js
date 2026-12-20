const moment = require("moment");
const AccountAdmin = require("../../models/account-admin.model");
const User = require("../../models/user.model");
const Order = require("../../models/order.model");
const variableConfig = require("../../config/variable");

module.exports.dashboard = async (req, res) => {
  // Section 1
  const overview = {
    totalAdmin: 0,
    totalUser: 0,
    totalOrder: 0,
    totalPrice: 0
  };

  overview.totalAdmin = await AccountAdmin.countDocuments({
    deleted: false
  });

  overview.totalUser = await User.countDocuments({
    deleted: false
  });

  const orderList = await Order.find({
    deleted: false
  }).sort({
    createdAt: "desc"
  });

  overview.totalOrder = orderList.length;

  overview.totalPrice = orderList.reduce((sum, item) => {
    if(item.status != "cancel" && item.paymentStatus == "paid") {
      return sum + (item.total || 0);
    }
    return sum;
  }, 0);
  // End Section 1

  // Section 3: Đơn hàng mới
  const recentOrderList = orderList.slice(0, 5);
  for (const orderDetail of recentOrderList) {
    const paymentMethodInfo = variableConfig.paymentMethod.find(item => item.value == orderDetail.paymentMethod);
    orderDetail.paymentMethodName = paymentMethodInfo ? paymentMethodInfo.label : "";

    const paymentStatusInfo = variableConfig.paymentStatus.find(item => item.value == orderDetail.paymentStatus);
    orderDetail.paymentStatusName = paymentStatusInfo ? paymentStatusInfo.label : "";

    const statusInfo = variableConfig.orderStatus.find(item => item.value == orderDetail.status);
    orderDetail.statusName = statusInfo ? statusInfo.label : "";

    orderDetail.createdAtTime = moment(orderDetail.createdAt).format("HH:mm");
    orderDetail.createdAtDate = moment(orderDetail.createdAt).format("DD/MM/YYYY");
  }
  // End Section 3

  res.render("admin/pages/dashboard", {
    pageTitle: "Tổng quan",
    overview: overview,
    recentOrderList: recentOrderList
  })
}

module.exports.revenueChartPost = async (req, res) => {
  if(!req.permissions.includes("dashboard-view")) {
    res.json({
      code: "error",
      message: "Không có quyền sử dụng tính năng này!"
    });
    return;
  }

  const { currentMonth, currentYear, previousMonth, previousYear, arrayDay } = req.body;

  if(!currentMonth || !currentYear || !previousMonth || !previousYear || !Array.isArray(arrayDay)) {
    res.json({
      code: "error",
      message: "Dữ liệu lọc không hợp lệ!"
    });
    return;
  }

  // Truy vấn tất cả đơn hàng đã thanh toán trong tháng hiện tại
  const ordersCurrentMonth = await Order.find({
    deleted: false,
    status: { $ne: "cancel" },
    paymentStatus: "paid",
    createdAt: {
      $gte: new Date(currentYear, currentMonth - 1, 1),
      $lt: new Date(currentYear, currentMonth, 1)
    }
  })

  // Truy vấn tất cả đơn hàng đã thanh toán trong tháng trước
  const ordersPreviousMonth = await Order.find({
    deleted: false,
    status: { $ne: "cancel" },
    paymentStatus: "paid",
    createdAt: {
      $gte: new Date(previousYear, previousMonth - 1, 1),
      $lt: new Date(previousYear, previousMonth, 1)
    }
  })

  // Tạo mảng doanh thu theo từng ngày
  const dataMonthCurrent = [];
  const dataMonthPrevious = [];

  for (const day of arrayDay) {
    // Tính tổng doanh thu theo từng ngày của tháng này
    let totalCurrent = 0;
    for (const order of ordersCurrentMonth) {
      const orderDate = new Date(order.createdAt).getDate();
      if(day == orderDate) {
        totalCurrent += (order.total || 0);
      }
    }
    dataMonthCurrent.push(totalCurrent);

    // Tính tổng doanh thu theo từng ngày của tháng trước
    let totalPrevious = 0;
    for (const order of ordersPreviousMonth) {
      const orderDate = new Date(order.createdAt).getDate();
      if(day == orderDate) {
        totalPrevious += (order.total || 0);
      }
    }
    dataMonthPrevious.push(totalPrevious);
  }

  res.json({
    code: "success",
    dataMonthCurrent: dataMonthCurrent,
    dataMonthPrevious: dataMonthPrevious
  });
}