const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    websiteName: String,
    phone: String,
    email: String,
    address: String,
    heroDesc: String,
    bankName: String,
    bankAccountName: String,
    bankAccountNumber: String,
    facebook: String,
    instagram: String,
    twitter: String,
    youtube: String,
    logo: String,
    favicon: String
  }
);

const SettingWebsiteInfo = mongoose.model('SettingWebsiteInfo', schema, "setting-website-info");

module.exports = SettingWebsiteInfo;
