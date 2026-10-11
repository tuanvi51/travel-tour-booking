const express = require('express');
const path = require('path');
const mongoose = require('mongoose');

mongoose.connect('mongodb+srv://letuanvi1510206_db_user:zXS08xTonrWEQ23u@cluster0.8ukszne.mongodb.net/tour-management');

const Tour = mongoose.model('Tour', {
  name: String,
  vehicle: String
}, 'tours');

const app = express();
const port = 3000;

// thiet lap views 
app.set("views", path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// thiet lap thu muc chua file tinh cua fe
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.render("client/pages/home", {
    pageTitle: "Trang chủ"
  })
});

app.get('/tours', async (req, res) => {
  const tourList = await Tour.find({});
  console.log("Danh sách tour từ DB:", tourList);
  res.render("client/pages/tour-list", {
    pageTitle: "Danh sách tour",
    tourList: tourList
  })
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});