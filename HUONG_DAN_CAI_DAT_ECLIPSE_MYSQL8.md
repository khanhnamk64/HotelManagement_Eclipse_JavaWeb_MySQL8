# HƯỚNG DẪN CÀI ĐẶT & CHẠY ĐỒ ÁN QUẢN LÝ KHÁCH SẠN AN TRÀM (ECLIPSE + TOMCAT 10.1 + MYSQL 8.0 CE)

## 1. Cơ sở dữ liệu MySQL Workbench 8.0 CE (`hotel_pms_db`)
Cơ sở dữ liệu `hotel_pms_db` đã được nạp sẵn vào MySQL Server 8.0 trên máy (`localhost:3306`, user `root`, mật khẩu `123456`).
- Mở **MySQL Workbench 8.0 CE**, kết nối `Local instance MySQL80` và nhấn **Refresh** ở cột Schemas để kiểm tra 19 bảng chuẩn hóa + View `vw_hotel_kpi_summary`.
- Khi cần khởi tạo lại từ đầu, mở file `database/hotel_management_mysql8.sql` trong MySQL Workbench và nhấn **Execute**.
- Cấu hình kết nối nằm gọn tại `src/main/resources/db.properties` (không cần sửa code Java khi đổi mật khẩu).

## 2. Mở và chạy trên Eclipse IDE (Tomcat v10.1 / Jakarta EE 10)
1. Trong **Eclipse IDE**, chuột phải vào dự án `HotelManagement_Eclipse_JavaWeb_MySQL8` → **Refresh** (`F5`).
2. Chuột phải vào dự án → **Maven → Update Project...** → chọn dự án → nhấn **OK** (để Eclipse đồng bộ `jakarta.servlet-api 6.0`, `mysql-connector-j 8.0.33`, `gson 2.10.1`).
3. Chuột phải vào dự án → **Run As → Run on Server** → chọn **Tomcat v10.1 Server at localhost**.

## 3. Các đường dẫn & Tài khoản đăng nhập
- **Trang công khai khách hàng & Đặt phòng trực tuyến:** `http://localhost:8080/HotelManagementWeb/`
- **Tra cứu & Hủy đặt phòng (không cần tài khoản, dùng Mã đơn + SĐT):** `http://localhost:8080/HotelManagementWeb/lookup.html`
- **Cổng đăng nhập quản trị 12 phân hệ PMS:** `http://localhost:8080/HotelManagementWeb/login.html`

| Vai trò | Tên đăng nhập | Mật khẩu | Phạm vi truy cập |
|---|---|---|---|
| Quản trị viên (ADMIN) | `admin` | `admin123` | Đầy đủ 12 phân hệ + Sao lưu SQL thật |
| Quản lý khách sạn (MANAGER) | `quanly01` | `quanly123` | Vận hành, phòng, giá, nhân sự, báo cáo |
| Lễ tân (RECEPTIONIST) | `letan01` | `letan123` | Đặt phòng, Check-in/Check-out, CRM, Dịch vụ, Hóa đơn |
| Buồng phòng (HOUSEKEEPING) | `buongphong01` | `bp123` | Phân công dọn phòng, minibar, đồ thất lạc, kho |
| Kế toán (ACCOUNTANT) | `ketoan01` | `kt123` | Hóa đơn VAT, Giá mùa, Kho, Báo cáo doanh thu |
