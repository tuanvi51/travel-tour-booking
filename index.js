const express = require('express');
const path = require('path');

require("dotenv").config();

const database = require('./config/database');

const adminRoutes = require("./routes/admin/index.route");
const clientRoutes = require("./routes/client/index.route");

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
app.locals.pathAdmin = variable.pathAdmin;

//cho phep gui len data dang json
app.use(express.json());

// thiet lap duong dan 
app.use(`/${variable.pathAdmin}`, adminRoutes);
app.use('/', clientRoutes)


app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
