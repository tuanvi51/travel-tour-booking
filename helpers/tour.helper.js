module.exports.hasPrices = (tour) => {
  return [tour.priceNewAdult, tour.priceNewChildren, tour.priceNewBaby]
    .every(price => Number.isFinite(price) && price >= 0);
}
