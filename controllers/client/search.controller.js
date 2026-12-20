const Tour = require("../../models/tour.model");
const moment = require("moment");
const searchHelper = require("../../helpers/search.helper");

module.exports.list = async (req, res) => {
  const find = {
    status: "active",
    deleted: false
  };

  // Điểm đi
  if(req.query.locationFrom) {
    find.locations = req.query.locationFrom;
  }
  // Hết Điểm đi

  // Điểm đến
  if(req.query.locationTo && req.query.locationTo.trim()) {
    const keyword = searchHelper.slugifyVi(req.query.locationTo);
    if(keyword) {
      find.slug = new RegExp(keyword, "i");
    } else {
      find.name = new RegExp(searchHelper.escapeRegex(req.query.locationTo.trim()), "i");
    }
  }
  // Hết Điểm đến

  // Ngày khởi hành
  if(req.query.departureDate) {
    const parsedDate = moment(req.query.departureDate);
    if(parsedDate.isValid()) {
      find.departureDate = {
        $gte: parsedDate.clone().startOf("date").toDate(),
        $lte: parsedDate.clone().endOf("date").toDate()
      };
    }
  }
  // Hết Ngày khởi hành

  // Số lượng hành khách
  if(req.query.stockAdult) {
    const val = parseInt(req.query.stockAdult);
    if(val > 0) {
      find.stockAdult = { $gte: val };
    }
  }

  if(req.query.stockChildren) {
    const val = parseInt(req.query.stockChildren);
    if(val > 0) {
      find.stockChildren = { $gte: val };
    }
  }

  if(req.query.stockBaby) {
    const val = parseInt(req.query.stockBaby);
    if(val > 0) {
      find.stockBaby = { $gte: val };
    }
  }
  // Hết Số lượng hành khách

  // Mức giá
  if(req.query.price) {
    const [priceMin, priceMax] = req.query.price.split("-").map(item => parseInt(item));
    if(!isNaN(priceMin) && !isNaN(priceMax)) {
      find.priceNewAdult = {
        $gte: priceMin,
        $lte: priceMax
      };
    }
  }
  // Hết Mức giá

  // Sắp xếp
  const sort = {};
  const sortKey = req.query.sort || "";
  switch (sortKey) {
    case "price-asc":
      sort.priceNewAdult = "asc";
      break;
    case "price-desc":
      sort.priceNewAdult = "desc";
      break;
    case "views-desc":
      sort.views = "desc";
      break;
    default:
      sort.position = "desc";
      break;
  }
  // Hết Sắp xếp

  // Phân trang
  const limitItems = 8;
  let page = 1;
  if(req.query.page) {
    const currentPage = parseInt(req.query.page);
    if(currentPage > 0) {
      page = currentPage;
    }
  }
  const totalTour = await Tour.countDocuments(find);
  const totalPage = Math.ceil(totalTour/limitItems);
  if(page > totalPage && totalPage > 0) {
    page = totalPage;
  }
  const skip = (page - 1) * limitItems;
  const pagination = {
    currentPage: page,
    totalPage: totalPage,
    totalRecord: totalTour
  };
  // Hết Phân trang

  const tourList = await Tour
    .find(find)
    .sort(sort)
    .limit(limitItems)
    .skip(skip);

  for(const item of tourList) {
    item.departureDateFormat = moment(item.departureDate).format("DD/MM/YYYY");
  }

  res.render("client/pages/search", {
    pageTitle: "Kết quả tìm kiếm",
    tourList: tourList,
    totalTour: totalTour,
    pagination: pagination,
    sortKey: sortKey
  });
}