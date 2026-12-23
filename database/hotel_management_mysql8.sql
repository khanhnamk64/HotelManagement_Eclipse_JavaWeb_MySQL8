-- =============================================================================
-- DO AN QUAN LY KHACH SAN - KHACH SAN AN TRAM (AN TRAM HOTEL PMS)
-- Dia chi: Duong Vo Nguyen Giap, quan Son Tra, Da Nang
-- He quan tri CSDL: MySQL 8.0 CE (InnoDB, utf8mb4_unicode_ci)
-- Cau truc gon 3 nhom vai tro: Khach hang, Le tan, Quan tri he thong (14 bang + 1 view)
-- =============================================================================

DROP DATABASE IF EXISTS hotel_pms_db;
CREATE DATABASE hotel_pms_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hotel_pms_db;

-- =============================================================================
-- QUAN TRI HE THONG & PHAN QUYEN (ADMIN, RECEPTIONIST)
-- =============================================================================
CREATE TABLE roles (
    role_id INT AUTO_INCREMENT PRIMARY KEY,
    role_code VARCHAR(30) NOT NULL UNIQUE,
    role_name VARCHAR(100) NOT NULL,
    permissions_json JSON NOT NULL
) ENGINE=InnoDB;

CREATE TABLE employees (
    employee_id INT AUTO_INCREMENT PRIMARY KEY,
    emp_code VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) UNIQUE,
    phone VARCHAR(20),
    department VARCHAR(80),
    position_title VARCHAR(80),
    role_id INT NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    shift_name ENUM('Ca Sáng (06:00-14:00)', 'Ca Chiều (14:00-22:00)', 'Ca Đêm (22:00-06:00)', 'Hành chính') DEFAULT 'Ca Sáng (06:00-14:00)',
    base_salary DECIMAL(15,2) DEFAULT 9000000.00,
    status ENUM('ACTIVE', 'ON_LEAVE', 'INACTIVE') DEFAULT 'ACTIVE',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB;

CREATE TABLE system_audit_logs (
    log_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT,
    actor_label VARCHAR(120),
    module_name VARCHAR(60) NOT NULL,
    action_type VARCHAR(80) NOT NULL,
    description TEXT,
    ip_address VARCHAR(45) DEFAULT '127.0.0.1',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees(employee_id),
    INDEX idx_audit_created (created_at)
) ENGINE=InnoDB;

CREATE TABLE system_configs (
    config_key VARCHAR(80) PRIMARY KEY,
    config_value TEXT NOT NULL,
    description VARCHAR(255),
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =============================================================================
-- QUAN LY HANG PHONG & SO DO TANG
-- =============================================================================
CREATE TABLE room_types (
    room_type_id INT AUTO_INCREMENT PRIMARY KEY,
    type_code VARCHAR(20) NOT NULL UNIQUE,
    type_name VARCHAR(100) NOT NULL,
    bed_config VARCHAR(80) NOT NULL DEFAULT '1 giường đôi',
    base_price DECIMAL(15,2) NOT NULL,
    weekend_price DECIMAL(15,2) NOT NULL,
    max_adults INT NOT NULL DEFAULT 2,
    max_children INT NOT NULL DEFAULT 1,
    area_m2 INT DEFAULT 28,
    amenities VARCHAR(500) NOT NULL,
    description VARCHAR(500),
    image_url VARCHAR(255),
    cancellation_policy VARCHAR(255) DEFAULT 'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc'
) ENGINE=InnoDB;

CREATE TABLE rooms (
    room_id INT AUTO_INCREMENT PRIMARY KEY,
    room_number VARCHAR(10) NOT NULL UNIQUE,
    floor_number INT NOT NULL,
    room_type_id INT NOT NULL,
    room_status ENUM('AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE', 'RESERVED') DEFAULT 'AVAILABLE',
    clean_status ENUM('CLEAN', 'DIRTY', 'INSPECTED') DEFAULT 'CLEAN',
    notes VARCHAR(255),
    FOREIGN KEY (room_type_id) REFERENCES room_types(room_type_id),
    INDEX idx_rooms_status (room_status, room_type_id)
) ENGINE=InnoDB;

-- =============================================================================
-- QUAN LY KHACH HANG & TAI KHOAN KHACH HANG
-- =============================================================================
CREATE TABLE customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    cust_code VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    id_card_passport VARCHAR(40) NOT NULL UNIQUE,
    nationality VARCHAR(60) DEFAULT 'Việt Nam',
    phone VARCHAR(25) NOT NULL,
    email VARCHAR(120),
    membership_tier ENUM('STANDARD', 'SILVER', 'GOLD', 'VIP_DIAMOND') DEFAULT 'STANDARD',
    loyalty_points INT DEFAULT 0,
    total_stays INT DEFAULT 0,
    total_spent DECIMAL(15,2) DEFAULT 0.00,
    special_preferences VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE customer_accounts (
    account_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL UNIQUE,
    username VARCHAR(60) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    status ENUM('ACTIVE', 'LOCKED') DEFAULT 'ACTIVE',
    last_login_at DATETIME NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE customer_feedbacks (
    feedback_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    channel VARCHAR(50) DEFAULT 'Trực tiếp',
    comment TEXT,
    special_request VARCHAR(255),
    status ENUM('PENDING', 'RESOLVED') DEFAULT 'RESOLVED',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
) ENGINE=InnoDB;

-- =============================================================================
-- DAT PHONG & LE TAN (FRONT DESK)
-- =============================================================================
CREATE TABLE reservations (
    reservation_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_code VARCHAR(25) NOT NULL UNIQUE,
    customer_id INT NOT NULL,
    room_type_id INT NOT NULL,
    room_id INT,
    booking_channel ENUM('DIRECT', 'PHONE', 'WEBSITE', 'BOOKING_COM', 'AGODA', 'TRAVELOKA', 'EXPEDIA') DEFAULT 'DIRECT',
    is_group_booking BOOLEAN DEFAULT FALSE,
    group_name VARCHAR(120),
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    actual_check_in DATETIME,
    actual_check_out DATETIME,
    num_adults INT DEFAULT 2,
    num_children INT DEFAULT 0,
    room_rate_per_night DECIMAL(15,2) NOT NULL,
    deposit_amount DECIMAL(15,2) DEFAULT 0.00,
    cancellation_policy VARCHAR(255) DEFAULT 'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',
    booking_status ENUM('CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW') DEFAULT 'CONFIRMED',
    special_requests VARCHAR(255),
    created_by INT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CHECK (check_out_date > check_in_date),
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
    FOREIGN KEY (room_type_id) REFERENCES room_types(room_type_id),
    FOREIGN KEY (room_id) REFERENCES rooms(room_id),
    FOREIGN KEY (created_by) REFERENCES employees(employee_id),
    INDEX idx_res_dates_status (booking_status, check_in_date, check_out_date),
    INDEX idx_res_room (room_id, booking_status)
) ENGINE=InnoDB;

CREATE TABLE stay_guests (
    stay_guest_id INT AUTO_INCREMENT PRIMARY KEY,
    reservation_id INT NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    id_card_passport VARCHAR(40) NOT NULL,
    birth_year INT,
    nationality VARCHAR(60) DEFAULT 'Việt Nam',
    room_number VARCHAR(10),
    is_primary_guest BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =============================================================================
-- DICH VU PHAT SINH
-- =============================================================================
CREATE TABLE service_catalog (
    service_id INT AUTO_INCREMENT PRIMARY KEY,
    service_code VARCHAR(20) NOT NULL UNIQUE,
    service_name VARCHAR(120) NOT NULL,
    category ENUM('RESTAURANT', 'LAUNDRY', 'SPA', 'AIRPORT_TRANSFER', 'TOUR', 'MINIBAR') NOT NULL,
    unit_name VARCHAR(30) DEFAULT 'Lần',
    unit_price DECIMAL(15,2) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE reservation_services (
    res_service_id INT AUTO_INCREMENT PRIMARY KEY,
    reservation_id INT NOT NULL,
    service_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    unit_price DECIMAL(15,2) NOT NULL,
    total_amount DECIMAL(15,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    used_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    note VARCHAR(255),
    FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES service_catalog(service_id)
) ENGINE=InnoDB;

-- =============================================================================
-- THANH TOAN & HOA DON VAT
-- =============================================================================
CREATE TABLE invoices (
    invoice_id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_code VARCHAR(30) NOT NULL UNIQUE,
    reservation_id INT NOT NULL,
    room_charge_total DECIMAL(15,2) NOT NULL,
    service_charge_total DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    deposit_deducted DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    vat_percent DECIMAL(5,2) NOT NULL DEFAULT 8.00,
    vat_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    final_payable DECIMAL(15,2) NOT NULL,
    payment_method ENUM('CASH', 'CREDIT_CARD', 'BANK_TRANSFER', 'MIXED', 'OTA_PREPAID') DEFAULT 'BANK_TRANSFER',
    payment_status ENUM('UNPAID', 'PARTIALLY_PAID', 'PAID', 'REFUNDED') DEFAULT 'PAID',
    vat_company_name VARCHAR(200),
    vat_tax_code VARCHAR(50),
    issued_by INT,
    issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id),
    FOREIGN KEY (issued_by) REFERENCES employees(employee_id),
    INDEX idx_invoices_issued (issued_at, payment_status)
) ENGINE=InnoDB;

-- =============================================================================
-- VIEW THONG KE KPI TONG QUAN (THANH KPI TREN PMS)
-- =============================================================================
CREATE OR REPLACE VIEW vw_hotel_kpi_summary AS
SELECT
    (SELECT COUNT(*) FROM rooms) AS total_rooms,
    (SELECT COUNT(*) FROM rooms WHERE room_status = 'OCCUPIED') AS occupied_rooms,
    (SELECT COUNT(*) FROM rooms WHERE room_status = 'AVAILABLE') AS available_rooms,
    (SELECT COUNT(*) FROM rooms WHERE room_status = 'CLEANING') AS cleaning_rooms,
    (SELECT COUNT(*) FROM rooms WHERE room_status = 'MAINTENANCE') AS maintenance_rooms,
    (SELECT COUNT(*) FROM reservations WHERE booking_status = 'CHECKED_IN') AS active_stays,
    (SELECT COUNT(*) FROM reservations WHERE booking_status = 'CONFIRMED') AS upcoming_bookings,
    ROUND((SELECT COUNT(*) FROM rooms WHERE room_status = 'OCCUPIED') * 100.0 / NULLIF((SELECT COUNT(*) FROM rooms), 0), 1) AS occupancy_rate_pct,
    ROUND((SELECT COALESCE(AVG(room_rate_per_night), 0) FROM reservations WHERE booking_status IN ('CHECKED_IN', 'CHECKED_OUT')), 0) AS adr_vnd,
    ROUND(
        ((SELECT COALESCE(AVG(room_rate_per_night), 0) FROM reservations WHERE booking_status IN ('CHECKED_IN', 'CHECKED_OUT')) *
        ((SELECT COUNT(*) FROM rooms WHERE room_status = 'OCCUPIED') * 1.0 / NULLIF((SELECT COUNT(*) FROM rooms), 0))), 0
    ) AS revpar_vnd,
    (SELECT COALESCE(SUM(final_payable), 0) FROM invoices WHERE payment_status = 'PAID') AS total_revenue_vnd;

-- =============================================================================
-- DU LIEU MAU CHO KHACH SAN AN TRAM (DA NANG)
-- =============================================================================
INSERT INTO system_configs (config_key, config_value, description) VALUES
('hotel_name', 'Khách sạn An Tràm', 'Tên chính thức khách sạn'),
('hotel_address', 'Đường Võ Nguyên Giáp, quận Sơn Trà, Đà Nẵng', 'Địa chỉ hiển thị trên website và hóa đơn'),
('checkin_time', '14:00', 'Giờ nhận phòng tiêu chuẩn'),
('checkout_time', '12:00', 'Giờ trả phòng tiêu chuẩn'),
('breakfast_hours', '06:30 – 09:30', 'Giờ phục vụ bữa sáng tại tầng 1'),
('default_vat_percent', '8', 'Thuế suất GTGT mặc định (%)'),
('cancellation_policy', 'Miễn phí hủy trước 48 giờ; sau 48 giờ tính 50% tiền cọc', 'Chính sách hủy phòng mặc định');

INSERT INTO roles (role_code, role_name, permissions_json) VALUES
('ADMIN', 'Quản trị hệ thống', '{"admin": true}'),
('RECEPTIONIST', 'Lễ tân (Front Desk)', '{"reservation": true, "frontdesk": true, "rooms": true, "crm": true, "services": true, "billing": true}');

-- Mat khau duoc bam SHA-256 thuc:
-- admin/admin123, letan01/letan123, letan02/letan123
INSERT INTO employees (emp_code, full_name, email, phone, department, position_title, role_id, username, password_hash, shift_name, base_salary) VALUES
('NV001', 'Nguyễn Minh Hoàng', 'hoang.nm@antramhotel.example', '0905112233', 'Quản trị hệ thống', 'Quản trị viên hệ thống', 1, 'admin', SHA2('admin123', 256), 'Hành chính', 26000000),
('NV002', 'Trần Thị Mai Hương', 'huong.ttm@antramhotel.example', '0912334455', 'Bộ phận Lễ tân', 'Trưởng ca Lễ tân', 2, 'letan01', SHA2('letan123', 256), 'Ca Sáng (06:00-14:00)', 11500000),
('NV003', 'Lê Quốc Bảo', 'bao.lq@antramhotel.example', '0988776655', 'Bộ phận Lễ tân', 'Nhân viên Lễ tân', 2, 'letan02', SHA2('letan123', 256), 'Ca Chiều (14:00-22:00)', 9500000);

INSERT INTO room_types (type_code, type_name, bed_config, base_price, weekend_price, max_adults, max_children, area_m2, amenities, description, image_url) VALUES
('STD', 'Standard Phố', '1 giường đôi hoặc 2 giường đơn', 850000, 1050000, 2, 1, 26, 'Wifi tốc độ cao, TV 43 inch, điều hòa, ấm đun nước, tủ lạnh mini', 'Phòng gọn gàng ở tầng 1, cửa sổ thoáng nhìn ra đường nội bộ yên tĩnh, phù hợp khách công tác ngắn ngày.', 'assets/img/photo-m61856012-960.jpg'),
('SUP', 'Superior Ban Công', '1 giường lớn Queen', 1250000, 1450000, 2, 2, 32, 'Ban công hướng phố Sơn Trà, TV 50 inch, vòi sen đứng, két sắt, bàn làm việc', 'Có ban công mở đón gió biển buổi sớm, ánh sáng tự nhiên và bàn làm việc rộng cạnh cửa sổ.', 'assets/img/photo-m61880133-960.jpg'),
('DLX', 'Deluxe Hướng Biển', '1 giường King và ghế sofa', 1850000, 2150000, 3, 2, 42, 'Cửa kính nhìn ra biển Mỹ Khê, bồn tắm nằm, máy pha cà phê phin & espresso, minibar', 'Không gian mở tầng 2 hướng thẳng bãi biển Mỹ Khê, bồn tắm riêng và góc ngồi đọc sách.', 'assets/img/photo-f187101691-960.jpg'),
('SUT', 'Suite Gia Đình', '2 phòng ngủ tách biệt', 3200000, 3750000, 4, 2, 64, '2 phòng ngủ riêng, phòng khách nhỏ, bàn ăn 4 chỗ, 2 phòng tắm, minibar đầy đủ', 'Thiết kế cho gia đình hoặc nhóm công tác 4 người, tách riêng khu sinh hoạt chung và phòng ngủ.', 'assets/img/photo-m61847874-960.jpg'),
('TER', 'Suite Sân Hiên Tầng 4', '1 giường King và 1 giường phụ', 4600000, 5400000, 4, 2, 78, 'Sân hiên riêng tầng 4 nhìn ra bán đảo Sơn Trà, bồn tắm nằm, bàn ăn ngoài trời, ăn sáng miễn phí', 'Căn phòng rộng nhất tầng 4 với khoảng sân hiên riêng nhiều nắng gió và tầm nhìn thoáng ra biển.', 'assets/img/photo-f201703820-1280.jpg');

INSERT INTO rooms (room_number, floor_number, room_type_id, room_status, clean_status, notes) VALUES
('101', 1, 1, 'AVAILABLE', 'INSPECTED', NULL),
('102', 1, 1, 'AVAILABLE', 'INSPECTED', NULL),
('103', 1, 2, 'AVAILABLE', 'INSPECTED', NULL),
('104', 1, 2, 'AVAILABLE', 'INSPECTED', NULL),
('201', 2, 2, 'AVAILABLE', 'INSPECTED', NULL),
('202', 2, 3, 'AVAILABLE', 'INSPECTED', NULL),
('203', 2, 3, 'AVAILABLE', 'INSPECTED', NULL),
('204', 2, 3, 'AVAILABLE', 'INSPECTED', NULL),
('301', 3, 4, 'AVAILABLE', 'INSPECTED', NULL),
('302', 3, 4, 'AVAILABLE', 'INSPECTED', NULL),
('401', 4, 5, 'AVAILABLE', 'INSPECTED', NULL),
('402', 4, 4, 'AVAILABLE', 'INSPECTED', NULL);

-- 3 ho so khach hang tuong ung 3 tai khoan dang nhap (bat dau tu 0 diem, 0 luot, 0 chi tieu — khong dung so lieu ao)
INSERT INTO customers (cust_code, full_name, id_card_passport, nationality, phone, email, membership_tier, loyalty_points, total_stays, total_spent, special_preferences) VALUES
('KH001', 'Phạm Nhật Minh', '001089012345', 'Việt Nam', '0909123456', 'minh.pn@techcorp.example', 'STANDARD', 0, 0, 0, NULL),
('KH002', 'Lê Hoàng Lan Anh', '079194005678', 'Việt Nam', '0918234567', 'lananh.le@mail.example', 'STANDARD', 0, 0, 0, NULL),
('KH003', 'Trần Đức Thắng', '048091003344', 'Việt Nam', '0935118822', 'thang.td@mail.example', 'STANDARD', 0, 0, 0, NULL);

-- Tai khoan khach hang (mat khau: 123456)
INSERT INTO customer_accounts (customer_id, username, password_hash, status) VALUES
(1, 'khach01', SHA2('123456', 256), 'ACTIVE'),
(2, 'khach02', SHA2('123456', 256), 'ACTIVE'),
(3, 'khach03', SHA2('123456', 256), 'ACTIVE');

-- Danh muc dich vu thuc te cua khach san
INSERT INTO service_catalog (service_code, service_name, category, unit_name, unit_price) VALUES
('DV-RES01', 'Bữa sáng tự chọn tại tầng 1', 'RESTAURANT', 'Suất', 220000),
('DV-RES02', 'Set hải sản phục vụ tại phòng', 'RESTAURANT', 'Set', 680000),
('DV-LAU01', 'Giặt ủi nhanh lấy trong 4 giờ', 'LAUNDRY', 'Kg', 110000),
('DV-SPA01', 'Trị liệu massage thảo dược 90 phút', 'SPA', 'Suất', 550000),
('DV-AIR01', 'Xe 7 chỗ đưa đón sân bay Đà Nẵng', 'AIRPORT_TRANSFER', 'Chuyến', 350000),
('DV-TOUR01', 'Tour bán đảo Sơn Trà nửa ngày', 'TOUR', 'Khách', 650000);

INSERT INTO system_audit_logs (employee_id, actor_label, module_name, action_type, description) VALUES
(1, 'admin (Nguyễn Minh Hoàng)', 'Quản trị hệ thống', 'INIT_DB', 'Khởi tạo cơ sở dữ liệu sạch Khách sạn An Tràm (không dữ liệu giao dịch ảo)');
