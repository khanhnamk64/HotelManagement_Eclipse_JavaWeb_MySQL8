# Hệ thống Quản lý Khách sạn An Tràm (PMS)

Ứng dụng web quản lý khách sạn **An Tràm** (quận Sơn Trà, Đà Nẵng — 4 tầng, 12 phòng) xây dựng bằng **Java 17 (Jakarta EE 10 / Servlet 6.0)**, **Apache Tomcat 10.1**, **Maven**, và **MySQL 8.0 CE**.

## Chức năng chính
- **Cổng khách hàng (`index.html`):** Giới thiệu 5 hạng phòng, dịch vụ, vị trí, kiểm tra phòng trống theo ngày và đặt phòng trực tuyến (`POST /api/public/book`).
- **Tra cứu & Hủy đặt phòng không cần tài khoản (`lookup.html`):** Tra cứu trạng thái đơn, số phòng, dịch vụ phát sinh, điểm hạng thành viên bằng Mã đơn + SĐT (`GET /api/public/booking-lookup`) và tự hủy miễn phí trước 48 giờ (`POST /api/public/booking-cancel`).
- **Cổng quản trị PMS 12 phân hệ (`login.html` → `pms.html`):** Đăng nhập session với mật khẩu băm SHA-256, phân quyền 5 vai trò (Admin, Manager, Receptionist, Housekeeping, Accountant), Check-in/Check-out xuất hóa đơn VAT 8%, buồng phòng, CRM, dịch vụ, giá theo mùa & khuyến mãi, nhân sự chấm công, kho vật tư, báo cáo doanh thu Chart.js từ SQL thật, nhật ký hệ thống và sao lưu `.sql` bằng `mysqldump`.

## Cài đặt nhanh
1. Nạp cơ sở dữ liệu vào **MySQL Workbench 8.0 CE** (`File -> Open SQL Script -> Execute`, chọn **1 trong 2** file trong thư mục `database/`):
   - `database/hotel_management_mysql8.sql`: bản gốc cấu trúc 19 bảng + view + dữ liệu mẫu sạch ban đầu.
   - `database/hotel_pms_db_workbench_export.sql`: bản xuất đầy đủ (Self-Contained Dump) từ MySQL 8.0 hiện tại (gồm cả dữ liệu mới nhất).
2. Sao chép `src/main/resources/db.properties.example` thành `src/main/resources/db.properties` và cập nhật mật khẩu MySQL nếu khác mặc định.
3. Trong **Eclipse IDE**: `Import -> Existing Maven Projects` → `Maven -> Update Project` → `Run As -> Run on Server (Tomcat v10.1)`.

Xem hướng dẫn chi tiết và danh sách tài khoản mẫu tại [HUONG_DAN_CAI_DAT_ECLIPSE_MYSQL8.md](HUONG_DAN_CAI_DAT_ECLIPSE_MYSQL8.md).
