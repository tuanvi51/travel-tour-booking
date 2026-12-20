const router = require('express').Router();
const homeRoutes = require("./home.route");
const tourRoutes = require("./tour.route");
const cartRoutes = require("./cart.route");
const contactRoutes = require("./contact.route");
const categoryRoutes = require("./category.route");
const searchRoutes = require("./search.route");
const orderRoutes = require("./order.route");
const couponRoutes = require("./coupon.route");
const userRoutes = require("./user.route");
const blogRoutes = require("./blog.route");

const settingMiddleware = require("../../middlewares/client/setting.middleware");
const categoryMiddleware = require("../../middlewares/client/category.middleware");
const userMiddleware = require("../../middlewares/client/user.middleware");

router.use(settingMiddleware.websiteInfo);
router.use(categoryMiddleware.list);
router.use(userMiddleware.infoUser);

router.use('/', homeRoutes)
router.use('/tour', tourRoutes)
router.use('/cart', cartRoutes)
router.use('/contact', contactRoutes)
router.use('/category', categoryRoutes)
router.use('/search', searchRoutes)
router.use('/order', orderRoutes)
router.use('/coupon', couponRoutes)
router.use('/user', userRoutes)
router.use('/blog', blogRoutes)

router.get('/favicon.ico', (req, res) => res.status(204).end());

router.get('/{*splat}', (req, res) => {
  res.status(404).redirect('/');
})

module.exports = router;