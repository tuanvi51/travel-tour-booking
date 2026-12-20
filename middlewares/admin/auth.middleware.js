const jwt = require('jsonwebtoken');
const AccountAdmin = require('../../models/account-admin.model');
const Role = require('../../models/role.model');
const Order = require('../../models/order.model');

module.exports.verifyToken = async (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      res.redirect(`/${pathAdmin}/account/login`);
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { id, email } = decoded;

    const existAccount = await AccountAdmin.findOne({
      _id: id,
      email: email,
      status: "active",
      deleted: false
    })

    if (!existAccount) {
      res.clearCookie("token");
      res.redirect(`/${pathAdmin}/account/login`);
      return;
    }

    let role = null;
    if (existAccount.role) {
      role = await Role.findOne({
        _id: existAccount.role,
        deleted: false
      })
    }

    existAccount.roleName = role ? role.name : "";
    const permissions = role ? role.permissions : [];

    req.account = existAccount;

    req.permissions = permissions;

    res.locals.account = existAccount;

    res.locals.permissions = permissions;

    res.locals.notifyCount = 0;
    if (req.method === "GET") {
      const canSeeOrders = permissions.includes("order-view");
      const canSeeAdmins = permissions.includes("setting-account-admin-view");
      if (canSeeOrders || canSeeAdmins) {
        const [pendingOrders, pendingAdmins] = await Promise.all([
          canSeeOrders ? Order.countDocuments({ status: "initial", deleted: false }) : 0,
          canSeeAdmins ? AccountAdmin.countDocuments({ status: "initial", deleted: false }) : 0
        ]);
        res.locals.notifyCount = pendingOrders + pendingAdmins;
      }
    }

    next();
  } catch (error) {
    res.clearCookie("token");
    res.redirect(`/${pathAdmin}/account/login`);
  }
}