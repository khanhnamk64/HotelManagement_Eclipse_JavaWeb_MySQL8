# Hệ thống Quản lý Khách sạn An Tràm (PMS)

Ứng dụng web quản lý khách sạn **An Tràm** (quận Sơn Trà, Đà Nẵng — 4 tầng, 12 phòng) xây dựng theo cấu trúc **Eclipse Dynamic Web Project** với **Java 17 (Jakarta EE 10 / Servlet 6.0)**, **Apache Tomcat 10.1**, và **MySQL 8.0 CE**.

## Cấu trúc dự án
- `src/main/java/dal`: Tầng cơ sở dữ liệu (`DBConnection`, `HotelPMSDao`, `PasswordUtil`, `db.properties`).
- `src/main/java/controller`: Tầng xử lý tác vụ & bộ lọc yêu cầu (`AuthServlet`, `CustomerAuthServlet`, `PublicHotelServlet`, `HotelPMSServlet`, `AuthFilter`, `EncodingFilter`).
- `src/main/java/model`: Tầng mô hình & định dạng dữ liệu hiển thị (`ApiResponse`, `HotelOverview`, `CustomerBookingsView`, `SessionView`, `JsonUtil`).
- `src/main/webapp`: Giao diện HTML/CSS/JS, `WEB-INF/web.xml` và thư viện JAR trong `WEB-INF/lib/` (`mysql-connector-j-8.0.33.jar`, `gson-2.10.1.jar`).
- `build/classes`: Thư mục biên dịch của Eclipse (không theo dõi trong Git).
- `database`: Kịch bản khởi tạo CSDL MySQL 8.0.

## Chức năng chính
- **Cổng khách hàng (`index.html`):** Giới thiệu 5 hạng phòng, dịch vụ, vị trí, kiểm tra phòng trống theo ngày và đặt phòng trực tuyến (`POST /api/public/book`).
- **Tra cứu & Hủy đặt phòng không cần tài khoản (`lookup.html`):** Tra cứu trạng thái đơn, số phòng, dịch vụ phát sinh, điểm hạng thành viên bằng Mã đơn + SĐT (`GET /api/public/booking-lookup`) và tự hủy miễn phí trước 48 giờ (`POST /api/public/booking-cancel`).
- **Cổng quản trị PMS 12 phân hệ (`login.html` → `pms.html`):** Đăng nhập session với mật khẩu băm SHA-256, phân quyền 5 vai trò (Admin, Manager, Receptionist, Housekeeping, Accountant), Check-in/Check-out xuất hóa đơn VAT 8%, buồng phòng, CRM, dịch vụ, giá theo mùa & khuyến mãi, nhân sự chấm công, kho vật tư, báo cáo doanh thu Chart.js từ SQL thật, nhật ký hệ thống và sao lưu `.sql` bằng `mysqldump`.

## Yêu cầu môi trường (bắt buộc đúng phiên bản)
- **JDK:** 17 trở lên *(khuyến nghị JDK 17 LTS hoặc JDK 21)*.
- **Server:** **Apache Tomcat 10.1.x** *(Jakarta EE 10 — **không** dùng Tomcat 9 vì Tomcat 9 dùng `javax.servlet`)*.
- **IDE:** **Eclipse IDE for Enterprise Java and Web Developers**.
- **CSDL:** **MySQL Server 8.0** + **MySQL Workbench 8.0 CE**.

## Hướng dẫn cài đặt cho thành viên nhóm (4 bước)
1. **Tải mã nguồn:**
   ```bash
   git clone https://github.com/khanhnamk64/HotelManagement_Eclipse_JavaWeb_MySQL8.git
   ```
2. **Nạp cơ sở dữ liệu vào MySQL Workbench 8.0 CE:**
   - Mở **File → Open SQL Script...**, chọn **1 trong 2** tệp trong thư mục `database/`:
     - `database/hotel_pms_db_workbench_export.sql`: bản xuất đầy đủ (*Self-Contained Dump*) mới nhất từ máy trưởng nhóm (đã bỏ `DEFINER=` để mọi tài khoản MySQL nạp không lỗi quyền).
     - `database/hotel_management_mysql8.sql`: bản cấu trúc 20 bảng + view + dữ liệu mẫu sạch ban đầu.
   - Bấm biểu tượng tia sét **Execute** → **Refresh** cột `Schemas` để thấy `hotel_pms_db`.
3. **Cấu hình mật khẩu MySQL (nếu máy bạn khác `root` / `123456`):**
   - Sao chép `src/main/java/dal/db.properties.example` thành `src/main/java/dal/db.properties` và sửa `db.password` *(tệp này đã có trong `.gitignore` nên không xung đột Git với thành viên khác)*.
4. **Mở và chạy trong Eclipse IDE:**
   - **File → Import → General → Existing Projects into Workspace** → chọn thư mục dự án → **Finish**.
   - Nếu chưa có Tomcat 10.1 trong tab **Servers**: bấm *No servers are available...* → **Apache → Tomcat v10.1 Server** → trỏ tới thư mục Tomcat 10.1 trên máy bạn.
   - Chuột phải project → **Properties → Targeted Runtimes** → tick **Apache Tomcat v10.1** → **Apply and Close**.
   - Chuột phải project → **Run As → Run on Server** → chọn **Tomcat v10.1** → **Finish**.

## Đường dẫn sau khi chạy
- **Trang khách hàng:** `http://localhost:8080/HotelManagementWeb/`
- **Tra cứu & Hủy đặt phòng:** `http://localhost:8080/HotelManagementWeb/lookup.html`
- **Đăng nhập PMS quản trị:** `http://localhost:8080/HotelManagementWeb/login.html`

## Xử lý nhanh 5 lỗi hay gặp khi kéo về Eclipse
| Lỗi gặp phải | Cách sửa |
|---|---|
| Đỏ import `jakarta.servlet.*` hoặc lỗi 404 toàn bộ API | Chuột phải project → **Properties → Targeted Runtimes** → tick **Apache Tomcat v10.1** *(không dùng Tomcat 9)*, sau đó **Project → Clean...**. |
| `Access denied for user 'root'` hoặc `Unknown database` | Chưa nạp SQL hoặc sai mật khẩu MySQL: làm lại Bước 2 và Bước 3 (`src/main/java/dal/db.properties`). |
| `ClassNotFoundException: com.mysql.cj.jdbc.Driver` | Kiểm tra `src/main/webapp/WEB-INF/lib/` có đủ `mysql-connector-j-8.0.33.jar` và `gson-2.10.1.jar`, rồi **Project → Clean...**. |
| `Port 8080 already in use` | Double-click **Tomcat v10.1** trong tab Servers → mục **Ports** → đổi `HTTP/1.1` sang `8081` → chạy tại `http://localhost:8081/HotelManagementWeb/`. |
| Tab *Problems* báo đỏ/vàng file JS/CSS | Vào **Project → Clean...** → **Clean all projects** *(cấu hình `.jsdtscope` & WST validation đã tắt bộ kiểm tra JS/CSS cũ)*. |
