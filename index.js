const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
require("dotenv").config();

mongoose.connect(process.env.DATABASE);

const clientRoutes = require("./routes/client/index.route");

const app = express();
const port = 3000;

// thiet lap views 
app.set("views", path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// thiet lap thu muc chua file tinh cua fe
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', clientRoutes)


app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
