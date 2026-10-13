const mongoose = require('mongoose');

module.exports.connect = () => {
    try {
        mongoose.connect(process.env.DATABASE);
        console.log("connect to database");
    }
    catch (error) {
        console.log("Error connecting to database");
    }
}
