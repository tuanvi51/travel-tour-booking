
module.exports.list = async (req, res) => {
    res.render("admin/pages/order-list", {
        pageTitle: "Danh sách order",
    })
}

module.exports.edit = async (req, res) => {
    res.render("admin/pages/order-edit", {
        pageTitle: "Sửa order",
    })
}