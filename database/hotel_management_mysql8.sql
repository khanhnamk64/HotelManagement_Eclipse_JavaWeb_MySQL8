-- =============================================================================
-- DO AN QUAN LY KHACH SAN - KHACH SAN AN TRAM (AN TRAM HOTEL PMS)
-- Dia chi: Duong Vo Nguyen Giap, quan Son Tra, Da Nang
-- He quan tri CSDL: MySQL 8.0 CE (InnoDB, utf8mb4_unicode_ci)
-- Tich hop day du 12 phan he nghiep vu + Cong khach hang dat phong truc tuyen
-- =============================================================================

DROP DATABASE IF EXISTS hotel_pms_db;
CREATE DATABASE hotel_pms_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hotel_pms_db;

-- =============================================================================
-- PHAN HE 9 & 12: NHAN SU, PHAN QUYEN & QUAN TRI HE THONG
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

CREATE TABLE attendance_logs (
    attendance_id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    work_date DATE NOT NULL,
    shift_name VARCHAR(60) NOT NULL,
    check_in_time DATETIME,
    check_out_time DATETIME,
    attendance_status ENUM('ON_TIME', 'LATE', 'ABSENT', 'OVERTIME') DEFAULT 'ON_TIME',
    note VARCHAR(255),
    FOREIGN KEY (employee_id) REFERENCES employees(employee_id),
    INDEX idx_attendance_emp_date (employee_id, work_date)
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
-- PHAN HE 3: QUAN LY HANG PHONG & SO DO TANG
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
-- PHAN HE 5: QUAN LY KHACH HANG (CRM)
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
-- PHAN HE 8: GIA THEO MUA & KHUYEN MAI
-- =============================================================================
CREATE TABLE seasonal_pricing (
    season_id INT AUTO_INCREMENT PRIMARY KEY,
    season_name VARCHAR(120) NOT NULL,
    season_type ENUM('SEASONAL', 'HOLIDAY', 'WEEKEND') DEFAULT 'SEASONAL',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    multiplier DECIMAL(5,2) NOT NULL DEFAULT 1.20,
    surcharge_amount DECIMAL(15,2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE promotions (
    promo_id INT AUTO_INCREMENT PRIMARY KEY,
    promo_code VARCHAR(30) NOT NULL UNIQUE,
    promo_name VARCHAR(150) NOT NULL,
    promo_type ENUM('PERCENT', 'FIXED_AMOUNT', 'COMBO_PACKAGE') DEFAULT 'PERCENT',
    discount_value DECIMAL(15,2) NOT NULL,
    min_order_value DECIMAL(15,2) DEFAULT 0.00,
    valid_from DATE NOT NULL,
    valid_to DATE NOT NULL,
    usage_limit INT DEFAULT 100,
    used_count INT DEFAULT 0,
    status ENUM('ACTIVE', 'EXPIRED', 'PAUSED') DEFAULT 'ACTIVE'
) ENGINE=InnoDB;

-- =============================================================================
-- PHAN HE 1 & 2: DAT PHONG DA KENH & LE TAN (FRONT DESK)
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
    promo_code VARCHAR(30),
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
-- PHAN HE 4: BUONG PHONG (HOUSEKEEPING, MINIBAR, DO THAT LAC)
-- =============================================================================
CREATE TABLE housekeeping_tasks (
    task_id INT AUTO_INCREMENT PRIMARY KEY,
    room_id INT NOT NULL,
    assigned_to INT NOT NULL,
    task_type ENUM('DAILY_CLEAN', 'CHECKOUT_CLEAN', 'DEEP_CLEAN', 'MAINTENANCE_CHECK') DEFAULT 'CHECKOUT_CLEAN',
    priority ENUM('NORMAL', 'HIGH', 'URGENT') DEFAULT 'NORMAL',
    task_status ENUM('PENDING', 'IN_PROGRESS', 'COMPLETED', 'INSPECTED') DEFAULT 'PENDING',
    minibar_consumed VARCHAR(255) DEFAULT 'Không sử dụng',
    minibar_charge DECIMAL(15,2) DEFAULT 0.00,
    lost_and_found_item VARCHAR(255),
    scheduled_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    FOREIGN KEY (room_id) REFERENCES rooms(room_id),
    FOREIGN KEY (assigned_to) REFERENCES employees(employee_id)
) ENGINE=InnoDB;

-- =============================================================================
-- PHAN HE 6: DICH VU PHAT SINH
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
-- PHAN HE 7: THANH TOAN & HOA DON VAT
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
-- PHAN HE 10: KHO & VAT TU TIEU HAO
-- =============================================================================
CREATE TABLE inventory_items (
    item_id INT AUTO_INCREMENT PRIMARY KEY,
    item_code VARCHAR(25) NOT NULL UNIQUE,
    item_name VARCHAR(120) NOT NULL,
    category ENUM('AMENITIES', 'FOOD_BEVERAGE', 'LINEN', 'CLEANING_SUPPLY', 'MINIBAR') NOT NULL,
    unit VARCHAR(30) NOT NULL,
    stock_qty INT NOT NULL DEFAULT 0,
    min_threshold INT NOT NULL DEFAULT 20,
    unit_cost DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    supplier_name VARCHAR(120),
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE inventory_transactions (
    tx_id INT AUTO_INCREMENT PRIMARY KEY,
    item_id INT NOT NULL,
    tx_type ENUM('IMPORT', 'EXPORT', 'ADJUSTMENT') NOT NULL,
    quantity INT NOT NULL,
    unit_cost DECIMAL(15,2) DEFAULT 0.00,
    reference_note VARCHAR(255),
    performed_by INT,
    tx_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (item_id) REFERENCES inventory_items(item_id),
    FOREIGN KEY (performed_by) REFERENCES employees(employee_id)
) ENGINE=InnoDB;

-- =============================================================================
-- PHAN HE 11: VIEW THONG KE KPI (OCCUPANCY RATE, ADR, REVPAR, DOANH THU)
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
-- DU LIEU MAU DAY DU CHO KHACH SAN AN TRAM (DA NANG)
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
('ADMIN', 'Quản trị hệ thống', '{"all": true}'),
('MANAGER', 'Quản lý khách sạn', '{"reservation": true, "frontdesk": true, "rooms": true, "housekeeping": true, "crm": true, "services": true, "billing": true, "pricing": true, "hr": true, "inventory": true, "reports": true}'),
('RECEPTIONIST', 'Lễ tân (Front Desk)', '{"reservation": true, "frontdesk": true, "rooms": true, "crm": true, "services": true, "billing": true}'),
('HOUSEKEEPING', 'Buồng phòng', '{"housekeeping": true, "rooms": true, "inventory": true}'),
('ACCOUNTANT', 'Kế toán', '{"billing": true, "pricing": true, "inventory": true, "reports": true}');

-- Mat khau duoc bam SHA-256 thuc:
-- admin/admin123, quanly01/quanly123, letan01/letan123, letan02/letan123, buongphong01/bp123, ketoan01/kt123
INSERT INTO employees (emp_code, full_name, email, phone, department, position_title, role_id, username, password_hash, shift_name, base_salary) VALUES
('NV001', 'Nguyễn Minh Hoàng', 'hoang.nm@antramhotel.example', '0905112233', 'Ban Giám đốc', 'Giám đốc vận hành', 1, 'admin', SHA2('admin123', 256), 'Hành chính', 26000000),
('NV002', 'Võ Thanh Lâm', 'lam.vt@antramhotel.example', '0905223344', 'Quản lý khách sạn', 'Quản lý khối lưu trú', 2, 'quanly01', SHA2('quanly123', 256), 'Hành chính', 19500000),
('NV003', 'Trần Thị Mai Hương', 'huong.ttm@antramhotel.example', '0912334455', 'Bộ phận Lễ tân', 'Trưởng ca Lễ tân', 3, 'letan01', SHA2('letan123', 256), 'Ca Sáng (06:00-14:00)', 11500000),
('NV004', 'Lê Quốc Bảo', 'bao.lq@antramhotel.example', '0988776655', 'Bộ phận Lễ tân', 'Nhân viên Lễ tân', 3, 'letan02', SHA2('letan123', 256), 'Ca Chiều (14:00-22:00)', 9500000),
('NV005', 'Phạm Thị Thu Thủy', 'thuy.ptt@antramhotel.example', '0933445566', 'Bộ phận Buồng phòng', 'Giám sát Buồng phòng', 4, 'buongphong01', SHA2('bp123', 256), 'Ca Sáng (06:00-14:00)', 10000000),
('NV006', 'Đặng Văn Khoa', 'khoa.dv@antramhotel.example', '0977665544', 'Bộ phận Kế toán', 'Kế toán trưởng', 5, 'ketoan01', SHA2('kt123', 256), 'Hành chính', 16500000);

INSERT INTO attendance_logs (employee_id, work_date, shift_name, check_in_time, check_out_time, attendance_status, note) VALUES
(1, '2026-12-11', 'Hành chính', '2026-12-11 07:54:00', NULL, 'ON_TIME', 'Trực điều hành sáng'),
(2, '2026-12-11', 'Hành chính', '2026-12-11 07:58:00', NULL, 'ON_TIME', 'Kiểm tra công suất phòng'),
(3, '2026-12-11', 'Ca Sáng (06:00-14:00)', '2026-12-11 05:55:00', '2026-12-11 14:05:00', 'ON_TIME', 'Bàn giao ca đầy đủ'),
(4, '2026-12-11', 'Ca Chiều (14:00-22:00)', '2026-12-11 13:56:00', NULL, 'ON_TIME', 'Đang trực quầy lễ tân'),
(5, '2026-12-11', 'Ca Sáng (06:00-14:00)', '2026-12-11 06:02:00', '2026-12-11 14:10:00', 'ON_TIME', 'Kiểm phòng tầng 1-4'),
(6, '2026-12-11', 'Hành chính', '2026-12-11 07:57:00', NULL, 'ON_TIME', 'Đối soát hóa đơn tháng 12');

INSERT INTO room_types (type_code, type_name, bed_config, base_price, weekend_price, max_adults, max_children, area_m2, amenities, description, image_url) VALUES
('STD', 'Standard Phố', '1 giường đôi hoặc 2 giường đơn', 850000, 1050000, 2, 1, 26, 'Wifi tốc độ cao, TV 43 inch, điều hòa, ấm đun nước, tủ lạnh mini', 'Phòng gọn gàng ở tầng 1, cửa sổ thoáng nhìn ra đường nội bộ yên tĩnh, phù hợp khách công tác ngắn ngày.', 'assets/img/photo-m61856012-960.jpg'),
('SUP', 'Superior Ban Công', '1 giường lớn Queen', 1250000, 1450000, 2, 2, 32, 'Ban công hướng phố Sơn Trà, TV 50 inch, vòi sen đứng, két sắt, bàn làm việc', 'Có ban công mở đón gió biển buổi sớm, ánh sáng tự nhiên và bàn làm việc rộng cạnh cửa sổ.', 'assets/img/photo-m61880133-960.jpg'),
('DLX', 'Deluxe Hướng Biển', '1 giường King và ghế sofa', 1850000, 2150000, 3, 2, 42, 'Cửa kính nhìn ra biển Mỹ Khê, bồn tắm nằm, máy pha cà phê phin & espresso, minibar', 'Không gian mở tầng 2 hướng thẳng bãi biển Mỹ Khê, bồn tắm riêng và góc ngồi đọc sách.', 'assets/img/photo-f187101691-960.jpg'),
('SUT', 'Suite Gia Đình', '2 phòng ngủ tách biệt', 3200000, 3750000, 4, 2, 64, '2 phòng ngủ riêng, phòng khách nhỏ, bàn ăn 4 chỗ, 2 phòng tắm, minibar đầy đủ', 'Thiết kế cho gia đình hoặc nhóm công tác 4 người, tách riêng khu sinh hoạt chung và phòng ngủ.', 'assets/img/photo-m61847874-960.jpg'),
('TER', 'Suite Sân Hiên Tầng 4', '1 giường King và 1 giường phụ', 4600000, 5400000, 4, 2, 78, 'Sân hiên riêng tầng 4 nhìn ra bán đảo Sơn Trà, bồn tắm nằm, bàn ăn ngoài trời, ăn sáng miễn phí', 'Căn phòng rộng nhất tầng 4 với khoảng sân hiên riêng nhiều nắng gió và tầm nhìn thoáng ra biển.', 'assets/img/photo-f201703820-1280.jpg');

INSERT INTO rooms (room_number, floor_number, room_type_id, room_status, clean_status, notes) VALUES
('101', 1, 1, 'OCCUPIED', 'CLEAN', 'Khách lưu trú từ 09/12'),
('102', 1, 1, 'AVAILABLE', 'INSPECTED', 'Đã kiểm phòng sáng nay'),
('103', 1, 2, 'CLEANING', 'DIRTY', 'Khách vừa trả phòng lúc 11:15'),
('104', 1, 2, 'AVAILABLE', 'INSPECTED', 'Sẵn sàng đón khách'),
('201', 2, 2, 'OCCUPIED', 'CLEAN', 'Đoàn công tác Hội thảo Đà Nẵng'),
('202', 2, 3, 'OCCUPIED', 'CLEAN', 'Khách đặt qua Booking.com'),
('203', 2, 3, 'RESERVED', 'INSPECTED', 'Giữ phòng nhận chiều 12/12'),
('204', 2, 3, 'MAINTENANCE', 'DIRTY', 'Bảo dưỡng điều hòa định kỳ'),
('301', 3, 4, 'OCCUPIED', 'CLEAN', 'Gia đình khách lưu trú 4 đêm'),
('302', 3, 4, 'AVAILABLE', 'INSPECTED', 'Phòng tầng 3 sẵn sàng'),
('401', 4, 5, 'AVAILABLE', 'INSPECTED', 'Suite sân hiên tầng 4'),
('402', 4, 4, 'RESERVED', 'INSPECTED', 'Đặt qua Agoda - Check-in 12/12');

INSERT INTO customers (cust_code, full_name, id_card_passport, nationality, phone, email, membership_tier, loyalty_points, total_stays, total_spent, special_preferences) VALUES
('KH001', 'Phạm Nhật Minh', '001089012345', 'Việt Nam', '0909123456', 'minh.pn@techcorp.example', 'VIP_DIAMOND', 4850, 9, 68500000, 'Phòng tầng cao, gối mềm, nhận phòng sau 14:00'),
('KH002', 'Lê Hoàng Lan Anh', '079194005678', 'Việt Nam', '0918234567', 'lananh.le@mail.example', 'GOLD', 2150, 5, 29400000, 'Phòng không hút thuốc, gần thang máy'),
('KH003', 'David Alexander Miller', 'P98234112', 'United Kingdom', '0901982341', 'david.miller@mail.example', 'SILVER', 980, 2, 14800000, 'Bữa sáng kiểu Âu, cà phê đen không đường'),
('KH004', 'Công ty Du lịch Sông Thu (Đoàn MICE)', '0401234567', 'Việt Nam', '02363822898', 'booking@songthu.example', 'VIP_DIAMOND', 6200, 14, 142000000, 'Check-in nhanh theo danh sách đoàn, xuất hóa đơn VAT 8%'),
('KH005', 'Nguyễn Trương Bảo Ngọc', '040198009876', 'Việt Nam', '0983456789', 'baongoc.nt@mail.example', 'STANDARD', 320, 1, 4500000, 'Cần thêm nôi trẻ em'),
('KH006', 'Trần Đức Thắng', '048091003344', 'Việt Nam', '0935118822', 'thang.td@mail.example', 'SILVER', 1120, 3, 18900000, 'Hóa đơn VAT về công ty xây dựng');

-- Tai khoan khach hang mau (mat khau deu la: 123456)
INSERT INTO customer_accounts (customer_id, username, password_hash, status) VALUES
(1, 'khach01', SHA2('123456', 256), 'ACTIVE'),
(2, 'khach02', SHA2('123456', 256), 'ACTIVE');

INSERT INTO customer_feedbacks (customer_id, rating, channel, comment, special_request, status) VALUES
(1, 5, 'Trực tiếp', 'Phòng 301 thoáng, hai phòng ngủ tách biệt rất tiện cho gia đình có trẻ nhỏ.', 'Giữ lại 2 gối mềm cho lần lưu trú sau', 'RESOLVED'),
(2, 5, 'Website', 'Bữa sáng tầng 1 có mỳ Quảng và cà phê phin ngon, lễ tân hỗ trợ nhận phòng nhanh.', 'Phòng yên tĩnh', 'RESOLVED'),
(3, 4, 'Booking.com', 'Clean sea-view room, airport transfer arrived on time.', 'Late checkout 13:00 if available', 'PENDING');

INSERT INTO seasonal_pricing (season_name, season_type, start_date, end_date, multiplier, surcharge_amount, is_active) VALUES
('Mùa cao điểm biển Đà Nẵng (Tháng 6 - Tháng 8)', 'SEASONAL', '2026-06-01', '2026-08-31', 1.25, 0.00, TRUE),
('Phụ thu Cuối tuần (Thứ 6 - Thứ 7)', 'WEEKEND', '2026-01-01', '2026-12-31', 1.15, 150000.00, TRUE),
('Lễ Giáng Sinh & Năm Mới', 'HOLIDAY', '2026-12-23', '2027-01-03', 1.30, 250000.00, TRUE);

INSERT INTO promotions (promo_code, promo_name, promo_type, discount_value, min_order_value, valid_from, valid_to, usage_limit, used_count, status) VALUES
('VIP20', 'Ưu đãi khách thân thiết hạng VIP (-20%)', 'PERCENT', 20.00, 3000000.00, '2026-01-01', '2026-12-31', 100, 18, 'ACTIVE'),
('MICE10', 'Chiết khấu đoàn công tác & hội thảo (-10%)', 'PERCENT', 10.00, 4000000.00, '2026-01-01', '2026-12-31', 60, 11, 'ACTIVE'),
('BIENHE300', 'Giảm trực tiếp 300.000 ₫ cho đơn đặt trên website', 'FIXED_AMOUNT', 300000.00, 2000000.00, '2026-05-01', '2026-12-31', 80, 24, 'ACTIVE');

-- Don dat phong lich su (de tinh doanh thu thuc tu thang 8 den thang 12) + don hien tai
INSERT INTO reservations (booking_code, customer_id, room_type_id, room_id, booking_channel, is_group_booking, group_name, check_in_date, check_out_date, actual_check_in, actual_check_out, num_adults, num_children, room_rate_per_night, deposit_amount, promo_code, booking_status, special_requests, created_by) VALUES
('BK-202608-001', 1, 5, 11, 'DIRECT', FALSE, NULL, '2026-08-12', '2026-08-15', '2026-08-12 14:05:00', '2026-08-15 11:30:00', 3, 1, 4600000, 4000000, 'VIP20', 'CHECKED_OUT', 'Đón sân bay chiều đến', 3),
('BK-202609-001', 4, 3, 6, 'PHONE', TRUE, 'Đoàn khảo sát Sông Thu T9', '2026-09-08', '2026-09-12', '2026-09-08 14:15:00', '2026-09-12 11:40:00', 3, 0, 1850000, 3000000, 'MICE10', 'CHECKED_OUT', 'Xuất hóa đơn VAT công ty', 3),
('BK-202610-001', 6, 4, 10, 'WEBSITE', FALSE, NULL, '2026-10-16', '2026-10-20', '2026-10-16 14:00:00', '2026-10-20 11:20:00', 4, 1, 3200000, 3200000, 'BIENHE300', 'CHECKED_OUT', 'Cần hóa đơn VAT', 4),
('BK-202611-001', 2, 3, 7, 'BOOKING_COM', FALSE, NULL, '2026-11-10', '2026-11-14', '2026-11-10 14:30:00', '2026-11-14 11:15:00', 2, 1, 1850000, 1850000, NULL, 'CHECKED_OUT', 'Phòng hướng biển tầng 2', 3),
('BK-202611-002', 4, 4, 9, 'DIRECT', TRUE, 'Hội thảo Y khoa Miền Trung', '2026-11-20', '2026-11-24', '2026-11-20 13:50:00', '2026-11-24 11:50:00', 4, 0, 3200000, 5000000, 'MICE10', 'CHECKED_OUT', 'Phục vụ bữa sáng sớm 06:30', 3),
('BK-202612-001', 1, 4, 9, 'DIRECT', FALSE, NULL, '2026-12-09', '2026-12-13', '2026-12-09 14:10:00', NULL, 2, 2, 3200000, 3000000, 'VIP20', 'CHECKED_IN', 'Chuẩn bị thêm 2 gối mềm', 3),
('BK-202612-002', 3, 3, 6, 'BOOKING_COM', FALSE, NULL, '2026-12-10', '2026-12-12', '2026-12-10 15:00:00', NULL, 2, 0, 1850000, 1850000, NULL, 'CHECKED_IN', 'Xe đón sân bay chuyến VN164', 3),
('BK-202612-003', 4, 2, 5, 'PHONE', TRUE, 'Đoàn Hội thảo Sông Thu T12', '2026-12-10', '2026-12-13', '2026-12-10 13:45:00', NULL, 3, 0, 1250000, 2000000, 'MICE10', 'CHECKED_IN', 'Xuất hóa đơn GTGT 8%', 3),
('BK-202612-004', 2, 3, 7, 'AGODA', FALSE, NULL, '2026-12-12', '2026-12-15', NULL, NULL, 2, 1, 1850000, 1500000, NULL, 'CONFIRMED', 'Nhận phòng muộn lúc 18:00', 4),
('BK-202612-005', 5, 1, 1, 'TRAVELOKA', FALSE, NULL, '2026-12-09', '2026-12-12', '2026-12-09 14:00:00', NULL, 2, 1, 850000, 850000, NULL, 'CHECKED_IN', 'Phòng yên tĩnh', 4),
('BK-202612-006', 6, 4, 12, 'WEBSITE', FALSE, NULL, '2026-12-12', '2026-12-16', NULL, NULL, 4, 0, 3200000, 3200000, 'BIENHE300', 'CONFIRMED', 'Cần xuất hóa đơn VAT công ty', 4);

INSERT INTO stay_guests (reservation_id, full_name, id_card_passport, birth_year, nationality, room_number, is_primary_guest) VALUES
(6, 'Phạm Nhật Minh', '001089012345', 1989, 'Việt Nam', '301', TRUE),
(6, 'Vũ Ngọc Minh Châu', '001192004567', 1992, 'Việt Nam', '301', FALSE),
(7, 'David Alexander Miller', 'P98234112', 1984, 'United Kingdom', '202', TRUE),
(8, 'Trần Quốc Tuấn', '048085001122', 1985, 'Việt Nam', '201', TRUE),
(10, 'Nguyễn Trương Bảo Ngọc', '040198009876', 1998, 'Việt Nam', '101', TRUE);

INSERT INTO housekeeping_tasks (room_id, assigned_to, task_type, priority, task_status, minibar_consumed, minibar_charge, lost_and_found_item) VALUES
(3, 5, 'CHECKOUT_CLEAN', 'URGENT', 'IN_PROGRESS', '2 nước khoáng, 1 hạt điều rang', 85000, 'Không có'),
(9, 5, 'DAILY_CLEAN', 'HIGH', 'COMPLETED', '1 nước suối, 2 lon nước ngọt', 65000, 'Không có'),
(8, 5, 'MAINTENANCE_CHECK', 'NORMAL', 'PENDING', 'Không sử dụng', 0, 'Sạc dự phòng màu đen đã bàn giao quầy lễ tân');

INSERT INTO service_catalog (service_code, service_name, category, unit_name, unit_price) VALUES
('DV-RES01', 'Bữa sáng tự chọn tại tầng 1', 'RESTAURANT', 'Suất', 220000),
('DV-RES02', 'Set hải sản phục vụ tại phòng', 'RESTAURANT', 'Set', 680000),
('DV-LAU01', 'Giặt ủi nhanh lấy trong 4 giờ', 'LAUNDRY', 'Kg', 110000),
('DV-SPA01', 'Trị liệu massage thảo dược 90 phút', 'SPA', 'Suất', 550000),
('DV-AIR01', 'Xe 7 chỗ đưa đón sân bay Đà Nẵng', 'AIRPORT_TRANSFER', 'Chuyến', 350000),
('DV-TOUR01', 'Tour bán đảo Sơn Trà nửa ngày', 'TOUR', 'Khách', 650000);

INSERT INTO reservation_services (reservation_id, service_id, quantity, unit_price, note) VALUES
(1, 5, 2, 350000, 'Đưa đón 2 chiều sân bay Đà Nẵng'),
(2, 1, 6, 220000, 'Bữa sáng đoàn tháng 9'),
(3, 2, 2, 680000, 'Set hải sản tối tại phòng 302'),
(4, 4, 2, 550000, 'Spa thảo dược 90 phút'),
(5, 1, 12, 220000, 'Bữa sáng đoàn hội thảo'),
(6, 4, 2, 550000, '2 suất massage thảo dược phòng 301'),
(6, 2, 1, 680000, 'Ăn tối tại phòng 301'),
(7, 5, 1, 350000, 'Đón sân bay chuyến VN164'),
(8, 1, 6, 220000, 'Bữa sáng đoàn Sông Thu'),
(10, 3, 2, 110000, 'Giặt ủi 2kg quần áo phòng 101');

INSERT INTO invoices (invoice_code, reservation_id, room_charge_total, service_charge_total, discount_amount, deposit_deducted, vat_percent, vat_amount, final_payable, payment_method, payment_status, vat_company_name, vat_tax_code, issued_by, issued_at) VALUES
('HD-VAT-202608-001', 1, 13800000, 700000, 2760000, 4000000, 8.00, 939200, 12679200, 'BANK_TRANSFER', 'PAID', NULL, NULL, 6, '2026-08-15 11:35:00'),
('HD-VAT-202609-001', 2, 7400000, 1320000, 740000, 3000000, 8.00, 638400, 8618400, 'BANK_TRANSFER', 'PAID', 'Công ty TNHH Du lịch Sông Thu', '0401234567', 6, '2026-09-12 11:45:00'),
('HD-VAT-202610-001', 3, 12800000, 1360000, 300000, 3200000, 8.00, 1108800, 14968800, 'CREDIT_CARD', 'PAID', 'Công ty Xây dựng Bách Khoa ĐN', '0400988776', 6, '2026-10-20 11:25:00'),
('HD-VAT-202611-001', 4, 7400000, 1100000, 0, 1850000, 8.00, 680000, 9180000, 'CREDIT_CARD', 'PAID', NULL, NULL, 6, '2026-11-14 11:20:00'),
('HD-VAT-202611-002', 5, 12800000, 2640000, 1280000, 5000000, 8.00, 1132800, 15292800, 'BANK_TRANSFER', 'PAID', 'Công ty TNHH Du lịch Sông Thu', '0401234567', 6, '2026-11-24 11:55:00'),
('HD-VAT-202612-001', 10, 2550000, 220000, 0, 850000, 8.00, 221600, 2991600, 'CREDIT_CARD', 'PAID', NULL, NULL, 6, '2026-12-11 10:15:00'),
('HD-VAT-202612-002', 6, 12800000, 1780000, 2560000, 3000000, 8.00, 961600, 12981600, 'BANK_TRANSFER', 'PARTIALLY_PAID', 'Công ty CP Công nghệ TechCorp', '0108992233', 6, '2026-12-11 11:00:00');

INSERT INTO inventory_items (item_code, item_name, category, unit, stock_qty, min_threshold, unit_cost, supplier_name) VALUES
('VT-001', 'Bộ đồ dùng cá nhân tre (bàn chải, lược, dao cạo)', 'AMENITIES', 'Bộ', 380, 100, 18500, 'Vật tư Khách sạn Miền Trung'),
('VT-002', 'Khăn tắm cotton trắng 70x140cm', 'LINEN', 'Chiếc', 145, 50, 145000, 'Dệt may Hòa Thọ'),
('VT-003', 'Nước khoáng đóng chai 500ml (Minibar)', 'MINIBAR', 'Chai', 32, 80, 6500, 'Nhà phân phối Hải Châu'),
('VT-004', 'Cà phê rang mộc Arabica & Robusta', 'FOOD_BEVERAGE', 'Kg', 11, 20, 320000, 'Rang xay Sơn Trà'),
('VT-005', 'Dung dịch khử khuẩn buồng phòng', 'CLEANING_SUPPLY', 'Can 5L', 7, 15, 285000, 'Hóa chất Vệ sinh ĐN');

INSERT INTO inventory_transactions (item_id, tx_type, quantity, unit_cost, reference_note, performed_by) VALUES
(1, 'IMPORT', 200, 18500, 'Nhập kho định kỳ đầu tháng 12', 5),
(3, 'EXPORT', 48, 6500, 'Bổ sung minibar tầng 1-4', 5),
(4, 'EXPORT', 6, 320000, 'Xuất cho quầy ăn sáng tầng 1', 5);

INSERT INTO system_audit_logs (employee_id, actor_label, module_name, action_type, description) VALUES
(3, 'letan01 (Trần Thị Mai Hương)', 'Quản lý lễ tân', 'CHECK_IN', 'Nhận phòng đoàn BK-202612-003 vào phòng 201'),
(6, 'ketoan01 (Đặng Văn Khoa)', 'Thanh toán & VAT', 'ISSUE_INVOICE', 'Lập hóa đơn GTGT HD-VAT-202612-001 (2.991.600 ₫)'),
(5, 'buongphong01 (Phạm Thị Thu Thủy)', 'Buồng phòng', 'ASSIGN_CLEANING', 'Phân công dọn trả phòng 103 sau khi khách check-out'),
(1, 'admin (Nguyễn Minh Hoàng)', 'Quản trị hệ thống', 'INIT_DB', 'Khởi tạo dữ liệu vận hành Khách sạn An Tràm trên MySQL 8.0 CE');
