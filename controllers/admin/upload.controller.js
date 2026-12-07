module.exports.imagePost = async (req, res) => {
  if(!req.file) {
    res.json({
      code: "error",
      message: "Vui lòng chọn ảnh tải lên!"
    });
    return;
  }

  res.json({
    location: req.file.path
  })
}