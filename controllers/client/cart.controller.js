const Tour = require("../../models/tour.model");
const City = require("../../models/city.model");
const moment = require("moment");

module.exports.cart = async (req, res) => {
  res.render("client/pages/cart", {
    pageTitle: "Giỏ hàng"
  })
}

module.exports.detail = async (req, res) => {
  try {
    const cart = Array.isArray(req.body) ? req.body : [];
    const cartValid = [];

    for(const item of cart) {
      if(!item.tourId) continue;

      const tourInfo = await Tour.findOne({
        _id: item.tourId,
        status: "active",
        deleted: false
      });

      if(tourInfo) {
        item.avatar = tourInfo.avatar;
        item.name = tourInfo.name;
        item.slug = tourInfo.slug;
        item.departureDateFormat = moment(tourInfo.departureDate).format("DD/MM/YYYY");
        item.priceNewAdult = tourInfo.priceNewAdult;
        item.priceNewChildren = tourInfo.priceNewChildren;
        item.priceNewBaby = tourInfo.priceNewBaby;
        item.stockAdult = tourInfo.stockAdult;
        item.stockChildren = tourInfo.stockChildren;
        item.stockBaby = tourInfo.stockBaby;

        if(item.locationFrom) {
          const city = await City.findOne({
            _id: item.locationFrom
          });
          item.locationFromName = city ? city.name : "";
        } else {
          item.locationFromName = "";
        }

        cartValid.push(item);
      }
    }

    res.json({
      code: "success",
      cart: cartValid
    })
  } catch (error) {
    res.json({
      code: "error",
      message: "Không thể tải giỏ hàng!",
      cart: []
    })
  }
}