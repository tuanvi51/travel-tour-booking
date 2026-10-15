
module.exports.list = async (req, res) => {
    res.render("admin/pages/tour-list", {
        pageTitle: "Danh sách tour",
    })
}

module.exports.create = async (req, res) => {
    res.render("admin/pages/tour-create", {
        pageTitle: "Thêm tour",
    })
}


module.exports.trash = async (req, res) => {
    res.render("admin/pages/tour-trash", {
        pageTitle: "Thùng rác tour",
    })
}
