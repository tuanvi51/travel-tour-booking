# TRAVEL — Hệ thống Đặt Tour Du Lịch & Quản trị CMS

Ứng dụng web đặt tour du lịch trực tuyến (Full-stack MVC) được xây dựng bằng **Node.js, Express 5, MongoDB (Mongoose 9), Pug** và **Vanilla JavaScript**. Hệ thống bao gồm giao diện khách hàng (Client) và trang quản trị đa phân quyền (Admin CMS) với tích hợp thanh toán trực tuyến và quản lý tồn kho tự động.

---

## Tính năng nổi bật

### Phía Khách hàng (Client)
- **Trang chủ động:** Hiển thị tour giờ chót kèm đồng hồ đếm ngược, mức giảm giá lớn nhất, điểm đến nổi bật, danh mục tour trong nước / nước ngoài và tin tức mới nhất từ MongoDB.
- **Tìm kiếm & lọc nâng cao:** Lọc theo điểm đi, điểm đến (hỗ trợ tìm kiếm tiếng Việt có dấu kể cả chữ `Đ`/`đ`), ngày khởi hành, số lượng hành khách (người lớn / trẻ em / em bé), khoảng giá, sắp xếp và phân trang.
- **Chi tiết tour & Đánh giá thật:** Thư viện ảnh tương tác (Swiper + ViewerJS), lịch trình chi tiết, thống kê lượt xem, chấm sao trung bình và gửi đánh giá khách hàng.
- **Giỏ hàng & Mã giảm giá:** Lưu giỏ hàng trên `localStorage`, đồng bộ giá/tồn kho thực từ server, kiểm tra & tự động tính lại mã giảm giá (`%` có trần giảm tối đa hoặc giảm cố định, điều kiện đơn tối thiểu).
- **Đặt tour & Thanh toán:** Trừ tồn kho tour và lượt mã giảm giá theo điều kiện nguyên tử chống âm kho; hỗ trợ thanh toán tiền mặt, chuyển khoản ngân hàng (cấu hình động từ Admin), **MoMo**, **ZaloPay**, và **VNPay**.
- **Tài khoản khách hàng:** Đăng ký, đăng nhập (JWT `HttpOnly` cookie `tokenUser` tách biệt với phiên Admin), cập nhật thông tin cá nhân & xem lịch sử đơn hàng đã đặt.
- **Tin tức & Trang thông tin:** Danh sách bài viết (tìm kiếm + phân trang), chi tiết bài viết + bài liên quan, trang Liên hệ, Điều khoản dịch vụ, Chính sách bảo mật.

### Phía Quản trị (Admin CMS)
- **Xác thực & Phân quyền RBAC chặt chẽ:** Đăng nhập JWT cookie (`token`), quên mật khẩu qua OTP email có kiểm tra hạn sử dụng, middleware kiểm tra quyền trên cả route `GET` lẫn API (`POST`/`PATCH`) cho 10 nhóm chức năng.
- **Tổng quan (Dashboard):** Thống kê quản trị viên, người dùng, đơn hàng, doanh thu (loại trừ đơn hủy), biểu đồ so sánh doanh thu theo ngày giữa tháng hiện tại và tháng trước (Chart.js), và thông báo đơn hàng/tài khoản chờ duyệt.
- **Quản lý Danh mục & Tour:** Cây danh mục đa cấp, upload ảnh đơn/đa ảnh lên Cloudinary (FilePond), soạn thảo rich text (TinyMCE), kéo thả sắp xếp lịch trình (SortableJS), thao tác hàng loạt & thùng rác (xóa mềm / khôi phục / xóa vĩnh viễn).
- **Quản lý Đơn hàng:** Lọc đa tiêu chí, cập nhật trạng thái thanh toán & đơn hàng; **tự động hoàn lại chỗ trống tour và lượt mã giảm giá khi hủy đơn** (và kiểm tra trừ lại khi khôi phục).
- **Quản lý Mã giảm giá, Người dùng, Tin tức, Đánh giá & Liên hệ:** Đầy đủ lọc, tìm kiếm an toàn (escape Regex), kiểm duyệt đánh giá (tự động tính lại điểm sao trung bình), và khóa/mở tài khoản khách hàng.
- **Cài đặt hệ thống:** Quản lý thông tin website (logo, favicon, mô tả trang chủ, thông tin ngân hàng, mạng xã hội), tài khoản quản trị và nhóm quyền.

---

## Công nghệ sử dụng

| Lớp | Công nghệ |
| --- | --- |
| Backend | Node.js, Express 5, Mongoose 9, Joi, bcryptjs, jsonwebtoken, Nodemailer |
| Database | MongoDB (Atlas / Local) |
| View Engine & UI | Pug, CSS3, Vanilla JS, Font Awesome 6, Swiper, AOS, ViewerJS, Chart.js |
| Editor & Upload | TinyMCE 7, FilePond 4, SortableJS, JustValidate 4, Multer + Cloudinary |
| Payment | MoMo v2, ZaloPay v2, VNPay 2.1 |

---

## Cấu trúc thư mục

```text
├── config/          # Kết nối DB, danh sách quyền RBAC, hằng số cấu hình
├── controllers/     # Logic xử lý tách riêng client/ và admin/
├── helpers/         # Category tree, Cloudinary, Mail, Search/Regex, Review rating, Sort
├── middlewares/     # Xác thực Admin/Client, kiểm tra quyền RBAC, setting & category locals
├── models/          # Mongoose schemas (Tour, Category, Order, Coupon, User, Blog, Review, ...)
├── public/          # Tài nguyên tĩnh (CSS, JS, ảnh) cho Client và Admin
├── routes/          # Định tuyến tách riêng client/ và admin/
├── validates/       # Joi validation middleware cho từng endpoint
├── views/           # Giao diện Pug (layouts, partials, mixins, pages)
└── index.js         # Điểm khởi chạy ứng dụng Express
```

---

## Hướng dẫn cài đặt & chạy local

1. **Cài đặt thư viện:**
   ```bash
   yarn install
   ```
2. **Tạo file môi trường `.env` từ mẫu:**
   ```bash
   cp env.example .env
   ```
   Cập nhật các biến cần thiết trong `.env`:
   - `DATABASE`: Chuỗi kết nối MongoDB.
   - `JWT_SECRET`: Chuỗi bí mật mạnh để ký JWT.
   - `EMAIL_USERNAME`, `EMAIL_PASSWORD`, `EMAIL_SECURE`: Tài khoản SMTP gửi OTP.
   - `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Cấu hình upload ảnh.
   - `DOMAIN_WEBSITE`: `http://localhost:3000` (hoặc domain deploy thực tế).
   - Các khóa sandbox của `MOMO_*`, `ZALOPAY_*`, `VNPAY_*` nếu test thanh toán trực tuyến.
3. **Khởi chạy ứng dụng:**
   ```bash
   yarn start
   ```
   - Giao diện khách hàng: `http://localhost:3000`
   - Giao diện quản trị: `http://localhost:3000/admin`
