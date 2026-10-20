const express = require('express');
const path = require('path');

require("dotenv").config();

const database = require('./config/database');

const adminRoutes = require("./routes/admin/index.route");
const clientRoutes = require("./routes/client/index.route");

const cookieParser = require('cookie-parser');

const app = express();
const port = 3000;

// ket noi database
database.connect();

// thiet lap views 
app.set("views", path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// thiet lap thu muc chua file tinh cua fe
app.use(express.static(path.join(__dirname, 'public')));

// tao bien toan cuc trong file pug 
app.locals.pathAdmin = variableConfig.pathAdmin;

// tao bien toan cuc trong cac file be
global.pathAdmin = variableConfig.pathAdmin;

//cho phep gui len data dang json
app.use(express.json());
// su dung cookie parser
app.use(cookieParser());

// thiet lap duong dan 
app.use(`/${variableConfig.pathAdmin}`, adminRoutes);
app.use('/', clientRoutes)


app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
