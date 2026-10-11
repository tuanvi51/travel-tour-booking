const express = require('express');
const path  = require('path');

const app = express();
const port = 3000;

// thiet lap views 
app.set("views", path.join( __dirname, 'views'));
app.set('view engine', 'pug');

// thiet lap thu muc chua file tinh cua fe
app.use(express.static(path.join( __dirname, 'public')));

app.get('/', (req, res) =>{
  res.render("client/pages/home")
});

app.get('/tours', (req, res) => {
  res.render("client/pages/tour-list")
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});