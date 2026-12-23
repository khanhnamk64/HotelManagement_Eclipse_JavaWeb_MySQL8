package dal;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.*;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Tang truy xuat du lieu (DAO) 100% PreparedStatement + JDBC Transaction
 * cho Cong Khach hang va 12 phan he PMS Khach san An Tram tren MySQL 8.0 CE.
 */
public class HotelPMSDao {

    private static volatile boolean customerAccountsReady = false;

    private void ensureCustomerAccountsTable(Connection conn) throws SQLException {
        if (customerAccountsReady) {
            return;
        }
        String ddl = "CREATE TABLE IF NOT EXISTS customer_accounts ("
                + "account_id INT AUTO_INCREMENT PRIMARY KEY, "
                + "customer_id INT NOT NULL UNIQUE, "
                + "username VARCHAR(60) NOT NULL UNIQUE, "
                + "password_hash VARCHAR(255) NOT NULL, "
                + "status ENUM('ACTIVE', 'LOCKED') DEFAULT 'ACTIVE', "
                + "last_login_at DATETIME NULL, "
                + "created_at DATETIME DEFAULT CURRENT_TIMESTAMP, "
                + "FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE"
                + ") ENGINE=InnoDB";
        try (Statement st = conn.createStatement()) {
            st.execute(ddl);
            customerAccountsReady = true;
        }
    }

    // =========================================================================
    // XAC THUC & AUDIT LOG
    // =========================================================================
    public Map<String, Object> authenticate(String username, String rawPassword) throws SQLException {
        String sql = "SELECT e.employee_id, e.emp_code, e.full_name, e.email, e.department, e.position_title, "
                + "e.username, e.shift_name, r.role_code, r.role_name, r.permissions_json "
                + "FROM employees e JOIN roles r ON e.role_id = r.role_id "
                + "WHERE e.username = ? AND e.password_hash = ? AND e.status = 'ACTIVE'";
        String hashed = PasswordUtil.sha256(rawPassword);
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username);
            ps.setString(2, hashed);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    Map<String, Object> user = new LinkedHashMap<>();
                    user.put("employeeId", rs.getInt("employee_id"));
                    user.put("empCode", rs.getString("emp_code"));
                    user.put("fullName", rs.getString("full_name"));
                    user.put("email", rs.getString("email"));
                    user.put("department", rs.getString("department"));
                    user.put("positionTitle", rs.getString("position_title"));
                    user.put("username", rs.getString("username"));
                    user.put("shiftName", rs.getString("shift_name"));
                    user.put("roleCode", rs.getString("role_code"));
                    user.put("roleName", rs.getString("role_name"));
                    user.put("permissionsJson", rs.getString("permissions_json"));
                    return user;
                }
            }
        }
        return null;
    }

    public Map<String, Object> getCustomerAccountProfile(int customerId) throws SQLException {
        String sql = "SELECT ca.account_id, ca.username, ca.status, ca.last_login_at, ca.created_at, "
                + "c.customer_id, c.cust_code, c.full_name, c.phone, c.email, "
                + "c.membership_tier, c.loyalty_points, c.total_stays, c.total_spent "
                + "FROM customer_accounts ca JOIN customers c ON ca.customer_id = c.customer_id "
                + "WHERE c.customer_id = ?";
        try (Connection conn = DBConnection.getConnection()) {
            ensureCustomerAccountsTable(conn);
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setInt(1, customerId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        return null;
                    }
                    return mapCustomerAccountRow(rs);
                }
            }
        }
    }

    private Map<String, Object> mapCustomerAccountRow(ResultSet rs) throws SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("accountType", "CUSTOMER");
        m.put("accountId", rs.getInt("account_id"));
        m.put("customerId", rs.getInt("customer_id"));
        m.put("custCode", rs.getString("cust_code"));
        m.put("username", rs.getString("username"));
        m.put("fullName", rs.getString("full_name"));
        m.put("phone", rs.getString("phone"));
        m.put("email", rs.getString("email"));
        m.put("membershipTier", rs.getString("membership_tier"));
        m.put("loyaltyPoints", rs.getInt("loyalty_points"));
        m.put("totalStays", rs.getInt("total_stays"));
        m.put("totalSpent", rs.getBigDecimal("total_spent"));
        return m;
    }

    public Map<String, Object> authenticateCustomer(String identifier, String rawPassword) throws SQLException {
        String id = identifier == null ? "" : identifier.trim();
        if (id.isEmpty() || rawPassword == null || rawPassword.isEmpty()) {
            return null;
        }
        String phoneNorm = normalizePhone(id);
        String hashed = PasswordUtil.sha256(rawPassword);
        String sql = "SELECT ca.account_id, ca.username, ca.status, ca.last_login_at, ca.created_at, "
                + "c.customer_id, c.cust_code, c.full_name, c.phone, c.email, "
                + "c.membership_tier, c.loyalty_points, c.total_stays, c.total_spent "
                + "FROM customer_accounts ca JOIN customers c ON ca.customer_id = c.customer_id "
                + "WHERE ca.status = 'ACTIVE' AND ca.password_hash = ? "
                + "AND (LOWER(ca.username) = LOWER(?) OR LOWER(COALESCE(c.email, '')) = LOWER(?) "
                + "OR (? <> '' AND REPLACE(REPLACE(REPLACE(REPLACE(c.phone, ' ', ''), '-', ''), '.', ''), '+', '') = ?)) "
                + "LIMIT 1";
        try (Connection conn = DBConnection.getConnection()) {
            ensureCustomerAccountsTable(conn);
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, hashed);
                ps.setString(2, id);
                ps.setString(3, id);
                ps.setString(4, phoneNorm);
                ps.setString(5, phoneNorm);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        return null;
                    }
                    Map<String, Object> user = mapCustomerAccountRow(rs);
                    try (PreparedStatement up = conn.prepareStatement(
                            "UPDATE customer_accounts SET last_login_at = NOW() WHERE account_id = ?")) {
                        up.setInt(1, (Integer) user.get("accountId"));
                        up.executeUpdate();
                    }
                    return user;
                }
            }
        }
    }

    public Map<String, Object> registerCustomerAccount(String fullName, String phone, String email,
                                                       String username, String rawPassword, String ipAddress) throws SQLException {
        String cleanName = fullName == null ? "" : fullName.trim();
        String cleanPhoneRaw = phone == null ? "" : phone.trim();
        String cleanPhoneNorm = normalizePhone(cleanPhoneRaw);
        String cleanEmail = email == null ? "" : email.trim();
        String cleanUser = username == null ? "" : username.trim();

        if (cleanName.length() < 2) {
            throw new IllegalArgumentException("Vui lòng nhập họ và tên đầy đủ.");
        }
        if (cleanPhoneNorm.length() < 8) {
            throw new IllegalArgumentException("Số điện thoại không hợp lệ (cần ít nhất 8 chữ số).");
        }
        if (!cleanUser.matches("^[A-Za-z0-9._-]{4,40}$")) {
            throw new IllegalArgumentException("Tên đăng nhập dài 4–40 ký tự, chỉ gồm chữ cái, số, dấu chấm, gạch ngang hoặc gạch dưới.");
        }
        if (rawPassword == null || rawPassword.length() < 6) {
            throw new IllegalArgumentException("Mật khẩu phải có ít nhất 6 ký tự.");
        }
        if (!cleanEmail.isEmpty() && !cleanEmail.contains("@")) {
            throw new IllegalArgumentException("Địa chỉ email không đúng định dạng.");
        }

        int customerId;
        try (Connection conn = DBConnection.getConnection()) {
            ensureCustomerAccountsTable(conn);
            conn.setAutoCommit(false);
            try {
                // 1. Kiem tra trung username voi ca customer_accounts lan employees
                try (PreparedStatement ps = conn.prepareStatement(
                        "SELECT 1 FROM customer_accounts WHERE LOWER(username) = LOWER(?) "
                        + "UNION SELECT 1 FROM employees WHERE LOWER(username) = LOWER(?) LIMIT 1")) {
                    ps.setString(1, cleanUser);
                    ps.setString(2, cleanUser);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (rs.next()) {
                            throw new IllegalStateException("Tên đăng nhập '" + cleanUser + "' đã được sử dụng. Vui lòng chọn tên khác.");
                        }
                    }
                }

                // 2. Kiem tra ho so khach hang theo so dien thoai
                Integer existingCustId = null;
                String existingEmail = null;
                try (PreparedStatement ps = conn.prepareStatement(
                        "SELECT customer_id, email FROM customers "
                        + "WHERE REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '.', ''), '+', '') = ? LIMIT 1 FOR UPDATE")) {
                    ps.setString(1, cleanPhoneNorm);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (rs.next()) {
                            existingCustId = rs.getInt("customer_id");
                            existingEmail = rs.getString("email");
                        }
                    }
                }

                if (existingCustId != null) {
                    try (PreparedStatement ps = conn.prepareStatement(
                            "SELECT 1 FROM customer_accounts WHERE customer_id = ? LIMIT 1")) {
                        ps.setInt(1, existingCustId);
                        try (ResultSet rs = ps.executeQuery()) {
                            if (rs.next()) {
                                throw new IllegalStateException("Số điện thoại này đã đăng ký tài khoản. Vui lòng chuyển sang mục Đăng nhập.");
                            }
                        }
                    }
                    customerId = existingCustId;
                    if (!cleanEmail.isEmpty() && (existingEmail == null || existingEmail.isBlank())) {
                        try (PreparedStatement up = conn.prepareStatement(
                                "UPDATE customers SET email = ? WHERE customer_id = ?")) {
                            up.setString(1, cleanEmail);
                            up.setInt(2, customerId);
                            up.executeUpdate();
                        }
                    }
                } else {
                    String code = "KH" + String.format("%03d", nextSeq(conn, "SELECT COALESCE(MAX(customer_id), 0) + 1 FROM customers"));
                    String idCard = "WEB-" + cleanPhoneNorm;
                    try (PreparedStatement ps = conn.prepareStatement(
                            "INSERT INTO customers (cust_code, full_name, id_card_passport, phone, email, membership_tier) "
                            + "VALUES (?, ?, ?, ?, ?, 'STANDARD')", Statement.RETURN_GENERATED_KEYS)) {
                        ps.setString(1, code);
                        ps.setString(2, cleanName);
                        ps.setString(3, idCard);
                        ps.setString(4, cleanPhoneRaw);
                        ps.setString(5, cleanEmail.isEmpty() ? null : cleanEmail);
                        ps.executeUpdate();
                        try (ResultSet keys = ps.getGeneratedKeys()) {
                            if (!keys.next()) {
                                throw new SQLException("Không thể tạo hồ sơ khách hàng mới.");
                            }
                            customerId = keys.getInt(1);
                        }
                    }
                }

                // 3. Tao tai khoan khach hang
                try (PreparedStatement ps = conn.prepareStatement(
                        "INSERT INTO customer_accounts (customer_id, username, password_hash, status, last_login_at) "
                        + "VALUES (?, ?, ?, 'ACTIVE', NOW())")) {
                    ps.setInt(1, customerId);
                    ps.setString(2, cleanUser);
                    ps.setString(3, PasswordUtil.sha256(rawPassword));
                    ps.executeUpdate();
                }

                recordAudit(conn, null, "Khách hàng " + cleanUser + " (" + cleanName + ")",
                        "Tài khoản khách hàng", "CUSTOMER_REGISTER",
                        "Đăng ký tài khoản khách hàng mới (" + cleanPhoneRaw + ")", ipAddress);

                conn.commit();
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            }
        }
        return getCustomerAccountProfile(customerId);
    }

    public List<Map<String, Object>> listCustomerBookings(int customerId) throws SQLException {
        String sql = "SELECT r.reservation_id, r.booking_code, r.check_in_date, r.check_out_date, "
                + "r.num_adults, r.num_children, r.room_rate_per_night, r.deposit_amount, r.promo_code, "
                + "r.booking_channel, r.booking_status, r.special_requests, "
                + "c.full_name, c.phone, c.email, c.membership_tier, c.loyalty_points, c.total_stays, "
                + "rt.type_name, rt.bed_config, rt.area_m2, rm.room_number, rm.floor_number "
                + "FROM reservations r "
                + "JOIN customers c ON r.customer_id = c.customer_id "
                + "JOIN room_types rt ON r.room_type_id = rt.room_type_id "
                + "LEFT JOIN rooms rm ON r.room_id = rm.room_id "
                + "WHERE r.customer_id = ? "
                + "ORDER BY r.check_in_date DESC, r.reservation_id DESC";
        List<Map<String, Object>> results = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, customerId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    int reservationId = rs.getInt("reservation_id");
                    LocalDate inD = rs.getDate("check_in_date").toLocalDate();
                    LocalDate outD = rs.getDate("check_out_date").toLocalDate();
                    long nights = Math.max(1, ChronoUnit.DAYS.between(inD, outD));
                    BigDecimal rate = rs.getBigDecimal("room_rate_per_night");
                    BigDecimal roomSubtotal = rate.multiply(BigDecimal.valueOf(nights));
                    String status = rs.getString("booking_status");

                    List<Map<String, Object>> services = new ArrayList<>();
                    BigDecimal serviceSubtotal = BigDecimal.ZERO;
                    String svcSql = "SELECT sc.service_name, rs.quantity, rs.unit_price, rs.total_amount, rs.note "
                            + "FROM reservation_services rs JOIN service_catalog sc ON rs.service_id = sc.service_id "
                            + "WHERE rs.reservation_id = ? ORDER BY rs.res_service_id ASC";
                    try (PreparedStatement sps = conn.prepareStatement(svcSql)) {
                        sps.setInt(1, reservationId);
                        try (ResultSet srs = sps.executeQuery()) {
                            while (srs.next()) {
                                Map<String, Object> sv = new LinkedHashMap<>();
                                BigDecimal lineTotal = srs.getBigDecimal("total_amount");
                                sv.put("serviceName", srs.getString("service_name"));
                                sv.put("quantity", srs.getInt("quantity"));
                                sv.put("unitPrice", srs.getBigDecimal("unit_price"));
                                sv.put("lineTotal", lineTotal);
                                sv.put("note", srs.getString("note"));
                                services.add(sv);
                                if (lineTotal != null) {
                                    serviceSubtotal = serviceSubtotal.add(lineTotal);
                                }
                            }
                        }
                    }

                    long hoursUntilCheckIn = Duration.between(LocalDateTime.now(), inD.atTime(14, 0)).toHours();
                    boolean cancellableStatus = "PENDING".equals(status) || "CONFIRMED".equals(status);
                    boolean canCancel = cancellableStatus && hoursUntilCheckIn >= 48;
                    String cancelPolicyNote;
                    if ("CANCELLED".equals(status)) {
                        cancelPolicyNote = "Đơn đặt phòng này đã được hủy.";
                    } else if ("CHECKED_IN".equals(status)) {
                        cancelPolicyNote = "Đơn đang lưu trú tại khách sạn.";
                    } else if ("CHECKED_OUT".equals(status)) {
                        cancelPolicyNote = "Đơn đặt phòng này đã hoàn tất trả phòng.";
                    } else if (canCancel) {
                        cancelPolicyNote = "Đủ điều kiện hủy miễn phí trực tuyến (còn khoảng " + hoursUntilCheckIn + " giờ trước 14:00 ngày nhận phòng).";
                    } else {
                        cancelPolicyNote = "Đơn dưới 48 giờ trước giờ nhận phòng 14:00. Vui lòng liên hệ lễ tân 24/24 để được hỗ trợ.";
                    }

                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("bookingCode", rs.getString("booking_code"));
                    m.put("customerName", rs.getString("full_name"));
                    m.put("phone", rs.getString("phone"));
                    m.put("email", rs.getString("email"));
                    m.put("membershipTier", rs.getString("membership_tier"));
                    m.put("loyaltyPoints", rs.getInt("loyalty_points"));
                    m.put("totalStays", rs.getInt("total_stays"));
                    m.put("roomTypeName", rs.getString("type_name"));
                    m.put("bedConfig", rs.getString("bed_config"));
                    m.put("areaM2", rs.getInt("area_m2"));
                    m.put("roomNumber", rs.getString("room_number"));
                    m.put("floorNumber", rs.getObject("floor_number"));
                    m.put("checkIn", inD.toString());
                    m.put("checkOut", outD.toString());
                    m.put("nights", nights);
                    m.put("adults", rs.getInt("num_adults"));
                    m.put("children", rs.getInt("num_children"));
                    m.put("guests", rs.getInt("num_adults") + rs.getInt("num_children"));
                    m.put("ratePerNight", rate);
                    m.put("roomSubtotal", roomSubtotal);
                    m.put("serviceSubtotal", serviceSubtotal);
                    m.put("estimatedTotal", roomSubtotal.add(serviceSubtotal));
                    m.put("deposit", rs.getBigDecimal("deposit_amount"));
                    m.put("promoCode", rs.getString("promo_code"));
                    m.put("channel", rs.getString("booking_channel"));
                    m.put("status", status);
                    m.put("specialRequests", rs.getString("special_requests"));
                    m.put("services", services);
                    m.put("hoursUntilCheckIn", hoursUntilCheckIn);
                    m.put("canCancel", canCancel);
                    m.put("cancelPolicyNote", cancelPolicyNote);
                    results.add(m);
                }
            }
        }
        return results;
    }

    public void recordAudit(Connection conn, Integer employeeId, String actorLabel, String moduleName,
                            String actionType, String description, String ipAddress) throws SQLException {
        String sql = "INSERT INTO system_audit_logs (employee_id, actor_label, module_name, action_type, description, ip_address) "
                + "VALUES (?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            if (employeeId != null) ps.setInt(1, employeeId); else ps.setNull(1, Types.INTEGER);
            ps.setString(2, actorLabel);
            ps.setString(3, moduleName);
            ps.setString(4, actionType);
            ps.setString(5, description);
            ps.setString(6, ipAddress != null ? ipAddress : "127.0.0.1");
            ps.executeUpdate();
        }
    }

    public void recordAuditStandalone(Integer employeeId, String actorLabel, String moduleName,
                                      String actionType, String description, String ipAddress) {
        try (Connection conn = DBConnection.getConnection()) {
            recordAudit(conn, employeeId, actorLabel, moduleName, actionType, description, ipAddress);
        } catch (SQLException ignored) {
        }
    }

    // =========================================================================
    // CONG KHACH HANG (PUBLIC PORTAL) & TIM PHONG TRONG CHONG TRUNG LICH
    // =========================================================================
    public Map<String, String> getSystemConfigs() throws SQLException {
        Map<String, String> map = new LinkedHashMap<>();
        String sql = "SELECT config_key, config_value FROM system_configs ORDER BY config_key";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                map.put(rs.getString("config_key"), rs.getString("config_value"));
            }
        }
        return map;
    }

    public List<Map<String, Object>> listRoomTypes() throws SQLException {
        String sql = "SELECT rt.room_type_id, rt.type_code, rt.type_name, rt.bed_config, rt.base_price, rt.weekend_price, "
                + "rt.max_adults, rt.max_children, rt.area_m2, rt.amenities, rt.description, rt.image_url, rt.cancellation_policy, "
                + "(SELECT COUNT(*) FROM rooms r WHERE r.room_type_id = rt.room_type_id) AS total_rooms, "
                + "(SELECT COUNT(*) FROM rooms r WHERE r.room_type_id = rt.room_type_id AND r.room_status = 'AVAILABLE') AS available_now "
                + "FROM room_types rt ORDER BY rt.base_price ASC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("roomTypeId", rs.getInt("room_type_id"));
                m.put("typeCode", rs.getString("type_code"));
                m.put("typeName", rs.getString("type_name"));
                m.put("bedConfig", rs.getString("bed_config"));
                m.put("basePrice", rs.getBigDecimal("base_price"));
                m.put("weekendPrice", rs.getBigDecimal("weekend_price"));
                m.put("maxAdults", rs.getInt("max_adults"));
                m.put("maxChildren", rs.getInt("max_children"));
                m.put("areaM2", rs.getInt("area_m2"));
                m.put("amenities", rs.getString("amenities"));
                m.put("description", rs.getString("description"));
                m.put("imageUrl", rs.getString("image_url"));
                m.put("cancellationPolicy", rs.getString("cancellation_policy"));
                m.put("totalRooms", rs.getInt("total_rooms"));
                m.put("availableNow", rs.getInt("available_now"));
                list.add(m);
            }
        }
        return list;
    }

    public List<Map<String, Object>> searchAvailableRooms(String checkIn, String checkOut, Integer roomTypeId, int guests) throws SQLException {
        LocalDate inDate = LocalDate.parse(checkIn);
        LocalDate outDate = LocalDate.parse(checkOut);
        LocalDate today = LocalDate.now();
        if (inDate.isBefore(today)) {
            throw new IllegalArgumentException("Ngày nhận phòng không được nhỏ hơn ngày hôm nay (" + today + ").");
        }
        if (!outDate.isAfter(inDate)) {
            throw new IllegalArgumentException("Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.");
        }
        long nights = ChronoUnit.DAYS.between(inDate, outDate);

        StringBuilder sql = new StringBuilder(
                "SELECT r.room_id, r.room_number, r.floor_number, r.room_status, r.clean_status, "
                + "rt.room_type_id, rt.type_code, rt.type_name, rt.bed_config, rt.base_price, rt.weekend_price, "
                + "rt.max_adults, rt.max_children, rt.area_m2, rt.amenities, rt.image_url "
                + "FROM rooms r JOIN room_types rt ON r.room_type_id = rt.room_type_id "
                + "WHERE r.room_status <> 'MAINTENANCE' AND (rt.max_adults + rt.max_children) >= ? ");
        if (roomTypeId != null && roomTypeId > 0) {
            sql.append("AND r.room_type_id = ? ");
        }
        sql.append("AND r.room_id NOT IN ("
                + "  SELECT room_id FROM reservations "
                + "  WHERE room_id IS NOT NULL "
                + "  AND booking_status IN ('CONFIRMED', 'CHECKED_IN') "
                + "  AND check_in_date < ? AND check_out_date > ?"
                + ") ORDER BY rt.base_price ASC, r.floor_number ASC, r.room_number ASC");

        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            int idx = 1;
            ps.setInt(idx++, Math.max(1, guests));
            if (roomTypeId != null && roomTypeId > 0) {
                ps.setInt(idx++, roomTypeId);
            }
            ps.setDate(idx++, java.sql.Date.valueOf(outDate));
            ps.setDate(idx, java.sql.Date.valueOf(inDate));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    BigDecimal rate = rs.getBigDecimal("base_price");
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("roomId", rs.getInt("room_id"));
                    row.put("roomNumber", rs.getString("room_number"));
                    row.put("floorNumber", rs.getInt("floor_number"));
                    row.put("roomStatus", rs.getString("room_status"));
                    row.put("roomTypeId", rs.getInt("room_type_id"));
                    row.put("typeCode", rs.getString("type_code"));
                    row.put("typeName", rs.getString("type_name"));
                    row.put("bedConfig", rs.getString("bed_config"));
                    row.put("basePrice", rate);
                    row.put("weekendPrice", rs.getBigDecimal("weekend_price"));
                    row.put("maxAdults", rs.getInt("max_adults"));
                    row.put("maxChildren", rs.getInt("max_children"));
                    row.put("areaM2", rs.getInt("area_m2"));
                    row.put("amenities", rs.getString("amenities"));
                    row.put("imageUrl", rs.getString("image_url"));
                    row.put("nights", nights);
                    row.put("estimatedTotal", rate.multiply(BigDecimal.valueOf(nights)));
                    list.add(row);
                }
            }
        }
        return list;
    }

    public Map<String, Object> createPublicBooking(String fullName, String phone, String email, String idCard,
                                                   int roomTypeId, String checkIn, String checkOut,
                                                   int adults, int children, String specialRequests,
                                                   String promoCode, String ipAddress) throws SQLException {
        return createPublicBooking(fullName, phone, email, idCard, roomTypeId, null, checkIn, checkOut,
                adults, children, specialRequests, promoCode, ipAddress);
    }

    public Map<String, Object> createPublicBooking(String fullName, String phone, String email, String idCard,
                                                   int roomTypeId, Integer requestedRoomId, String checkIn, String checkOut,
                                                   int adults, int children, String specialRequests,
                                                   String promoCode, String ipAddress) throws SQLException {
        LocalDate inDate = LocalDate.parse(checkIn);
        LocalDate outDate = LocalDate.parse(checkOut);
        LocalDate today = LocalDate.now();
        if (inDate.isBefore(today)) {
            throw new IllegalArgumentException("Ngày nhận phòng không được nhỏ hơn ngày hôm nay (" + today + ").");
        }
        if (!outDate.isAfter(inDate)) {
            throw new IllegalArgumentException("Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.");
        }
        long nights = ChronoUnit.DAYS.between(inDate, outDate);

        try (Connection conn = DBConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                // 1. Tim dung phong khach chon (neu truyen roomId) hoac phong trong phu hop thuoc hang phong (FOR UPDATE)
                int roomId;
                int effectiveRoomTypeId = roomTypeId;
                String roomNumber;
                BigDecimal basePrice;
                String typeName;

                if (requestedRoomId != null && requestedRoomId > 0) {
                    String exactRoomSql = "SELECT r.room_id, r.room_number, r.room_type_id, r.room_status, rt.base_price, rt.type_name "
                            + "FROM rooms r JOIN room_types rt ON r.room_type_id = rt.room_type_id "
                            + "WHERE r.room_id = ? FOR UPDATE";
                    try (PreparedStatement ps = conn.prepareStatement(exactRoomSql)) {
                        ps.setInt(1, requestedRoomId);
                        try (ResultSet rs = ps.executeQuery()) {
                            if (!rs.next()) {
                                throw new IllegalArgumentException("Không tìm thấy phòng đã chọn trong hệ thống.");
                            }
                            roomId = rs.getInt("room_id");
                            roomNumber = rs.getString("room_number");
                            effectiveRoomTypeId = rs.getInt("room_type_id");
                            basePrice = rs.getBigDecimal("base_price");
                            typeName = rs.getString("type_name");
                            if ("MAINTENANCE".equals(rs.getString("room_status"))) {
                                throw new IllegalStateException("Phòng " + roomNumber + " hiện đang bảo trì. Vui lòng chọn phòng khác.");
                            }
                        }
                    }
                    String overlapSql = "SELECT COUNT(*) FROM reservations "
                            + "WHERE room_id = ? AND booking_status IN ('CONFIRMED', 'CHECKED_IN') "
                            + "AND check_in_date < ? AND check_out_date > ?";
                    try (PreparedStatement ps = conn.prepareStatement(overlapSql)) {
                        ps.setInt(1, roomId);
                        ps.setDate(2, java.sql.Date.valueOf(outDate));
                        ps.setDate(3, java.sql.Date.valueOf(inDate));
                        try (ResultSet rs = ps.executeQuery()) {
                            if (rs.next() && rs.getInt(1) > 0) {
                                throw new IllegalStateException("Phòng " + roomNumber + " đã có khách đặt trong khoảng ngày bạn chọn. Vui lòng chọn phòng hoặc ngày khác.");
                            }
                        }
                    }
                } else {
                    String findRoomSql = "SELECT r.room_id, r.room_number, r.room_type_id, rt.base_price, rt.type_name "
                            + "FROM rooms r JOIN room_types rt ON r.room_type_id = rt.room_type_id "
                            + "WHERE r.room_type_id = ? AND r.room_status <> 'MAINTENANCE' "
                            + "AND r.room_id NOT IN ("
                            + "  SELECT room_id FROM reservations "
                            + "  WHERE room_id IS NOT NULL "
                            + "  AND booking_status IN ('CONFIRMED', 'CHECKED_IN') "
                            + "  AND check_in_date < ? AND check_out_date > ?"
                            + ") ORDER BY r.floor_number ASC, r.room_number ASC LIMIT 1 FOR UPDATE";
                    try (PreparedStatement ps = conn.prepareStatement(findRoomSql)) {
                        ps.setInt(1, roomTypeId);
                        ps.setDate(2, java.sql.Date.valueOf(outDate));
                        ps.setDate(3, java.sql.Date.valueOf(inDate));
                        try (ResultSet rs = ps.executeQuery()) {
                            if (!rs.next()) {
                                throw new IllegalStateException("Hạng phòng này đã kín trong khoảng ngày bạn chọn. Vui lòng chọn ngày hoặc hạng phòng khác.");
                            }
                            roomId = rs.getInt("room_id");
                            roomNumber = rs.getString("room_number");
                            effectiveRoomTypeId = rs.getInt("room_type_id");
                            basePrice = rs.getBigDecimal("base_price");
                            typeName = rs.getString("type_name");
                        }
                    }
                }

                // 2. Tim hoac tao khach hang
                int customerId = findOrCreateCustomer(conn, fullName, phone, email, idCard);

                // 3. Kiem tra ma khuyen mai (neu co)
                BigDecimal roomTotal = basePrice.multiply(BigDecimal.valueOf(nights));
                BigDecimal discount = BigDecimal.ZERO;
                String validPromo = null;
                if (promoCode != null && !promoCode.isBlank()) {
                    String promoSql = "SELECT promo_id, promo_code, promo_type, discount_value, min_order_value, usage_limit, used_count "
                            + "FROM promotions WHERE promo_code = ? AND status = 'ACTIVE' "
                            + "AND CURDATE() BETWEEN valid_from AND valid_to AND used_count < usage_limit FOR UPDATE";
                    try (PreparedStatement ps = conn.prepareStatement(promoSql)) {
                        ps.setString(1, promoCode.toUpperCase(Locale.ROOT));
                        try (ResultSet rs = ps.executeQuery()) {
                            if (rs.next()) {
                                BigDecimal minOrder = rs.getBigDecimal("min_order_value");
                                if (roomTotal.compareTo(minOrder) >= 0) {
                                    String pType = rs.getString("promo_type");
                                    BigDecimal pVal = rs.getBigDecimal("discount_value");
                                    if ("PERCENT".equals(pType)) {
                                        discount = roomTotal.multiply(pVal).divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
                                    } else {
                                        discount = pVal.min(roomTotal);
                                    }
                                    validPromo = rs.getString("promo_code");
                                    try (PreparedStatement up = conn.prepareStatement(
                                            "UPDATE promotions SET used_count = used_count + 1 WHERE promo_id = ?")) {
                                        up.setInt(1, rs.getInt("promo_id"));
                                        up.executeUpdate();
                                    }
                                }
                            }
                        }
                    }
                }

                // 4. Tao ma dat phong duy nhat
                String bookingCode = generateBookingCode(conn);
                String insertSql = "INSERT INTO reservations (booking_code, customer_id, room_type_id, room_id, booking_channel, "
                        + "check_in_date, check_out_date, num_adults, num_children, room_rate_per_night, deposit_amount, "
                        + "promo_code, booking_status, special_requests) "
                        + "VALUES (?, ?, ?, ?, 'WEBSITE', ?, ?, ?, ?, ?, 0, ?, 'CONFIRMED', ?)";
                try (PreparedStatement ps = conn.prepareStatement(insertSql)) {
                    ps.setString(1, bookingCode);
                    ps.setInt(2, customerId);
                    ps.setInt(3, effectiveRoomTypeId);
                    ps.setInt(4, roomId);
                    ps.setDate(5, java.sql.Date.valueOf(inDate));
                    ps.setDate(6, java.sql.Date.valueOf(outDate));
                    ps.setInt(7, Math.max(1, adults));
                    ps.setInt(8, Math.max(0, children));
                    ps.setBigDecimal(9, basePrice);
                    ps.setString(10, validPromo);
                    ps.setString(11, specialRequests);
                    ps.executeUpdate();
                }

                // Neu ngay check-in la hom nay/ngay mai va phong dang AVAILABLE, cap nhat sang RESERVED
                if (!inDate.isAfter(LocalDate.now().plusDays(1))) {
                    try (PreparedStatement up = conn.prepareStatement(
                            "UPDATE rooms SET room_status = 'RESERVED' WHERE room_id = ? AND room_status = 'AVAILABLE'")) {
                        up.setInt(1, roomId);
                        up.executeUpdate();
                    }
                }

                recordAudit(conn, null, "Khách đặt qua Website (" + fullName + ")", "Đặt phòng trực tuyến",
                        "WEB_BOOKING", "Đơn " + bookingCode + " — " + typeName + " (phòng " + roomNumber + "), " + checkIn + " đến " + checkOut, ipAddress);

                conn.commit();

                Map<String, Object> out = new LinkedHashMap<>();
                out.put("bookingCode", bookingCode);
                out.put("roomNumber", roomNumber);
                out.put("roomTypeName", typeName);
                out.put("checkIn", checkIn);
                out.put("checkOut", checkOut);
                out.put("nights", nights);
                out.put("ratePerNight", basePrice);
                out.put("discount", discount);
                out.put("estimatedTotal", roomTotal.subtract(discount));
                out.put("promoApplied", validPromo);
                return out;
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            }
        }
    }

    private String normalizePhone(String phone) {
        return phone == null ? "" : phone.replaceAll("[^0-9]", "");
    }

    public Map<String, Object> lookupBooking(String bookingCode, String phone) throws SQLException {
        String cleanCode = bookingCode == null ? "" : bookingCode.trim().toUpperCase(Locale.ROOT);
        String cleanPhone = normalizePhone(phone);
        if (cleanCode.isEmpty() || cleanPhone.length() < 8) {
            throw new IllegalArgumentException("Vui lòng nhập đúng mã đặt phòng và số điện thoại (ít nhất 8 chữ số).");
        }

        String sql = "SELECT r.reservation_id, r.booking_code, r.check_in_date, r.check_out_date, r.num_adults, r.num_children, "
                + "r.room_rate_per_night, r.deposit_amount, r.promo_code, r.booking_status, r.booking_channel, r.special_requests, "
                + "rt.type_name, rt.bed_config, rt.area_m2, rm.room_number, rm.floor_number, "
                + "c.full_name, c.phone, c.email, c.membership_tier, c.loyalty_points, c.total_stays "
                + "FROM reservations r "
                + "JOIN customers c ON r.customer_id = c.customer_id "
                + "JOIN room_types rt ON r.room_type_id = rt.room_type_id "
                + "LEFT JOIN rooms rm ON r.room_id = rm.room_id "
                + "WHERE UPPER(r.booking_code) = ? "
                + "AND REPLACE(REPLACE(REPLACE(REPLACE(c.phone, ' ', ''), '-', ''), '.', ''), '+', '') = ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, cleanCode);
            ps.setString(2, cleanPhone);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    return null;
                }
                int reservationId = rs.getInt("reservation_id");
                LocalDate inD = rs.getDate("check_in_date").toLocalDate();
                LocalDate outD = rs.getDate("check_out_date").toLocalDate();
                long nights = Math.max(1, ChronoUnit.DAYS.between(inD, outD));
                BigDecimal rate = rs.getBigDecimal("room_rate_per_night");
                BigDecimal roomSubtotal = rate.multiply(BigDecimal.valueOf(nights));
                String status = rs.getString("booking_status");

                // Lay dich vu phat sinh (neu co)
                List<Map<String, Object>> services = new ArrayList<>();
                BigDecimal serviceSubtotal = BigDecimal.ZERO;
                String svcSql = "SELECT sc.service_name, rs.quantity, rs.unit_price, rs.total_amount, rs.note "
                        + "FROM reservation_services rs JOIN service_catalog sc ON rs.service_id = sc.service_id "
                        + "WHERE rs.reservation_id = ? ORDER BY rs.res_service_id ASC";
                try (PreparedStatement sps = conn.prepareStatement(svcSql)) {
                    sps.setInt(1, reservationId);
                    try (ResultSet srs = sps.executeQuery()) {
                        while (srs.next()) {
                            Map<String, Object> sv = new LinkedHashMap<>();
                            BigDecimal lineTotal = srs.getBigDecimal("total_amount");
                            sv.put("serviceName", srs.getString("service_name"));
                            sv.put("quantity", srs.getInt("quantity"));
                            sv.put("unitPrice", srs.getBigDecimal("unit_price"));
                            sv.put("lineTotal", lineTotal);
                            sv.put("note", srs.getString("note"));
                            services.add(sv);
                            if (lineTotal != null) {
                                serviceSubtotal = serviceSubtotal.add(lineTotal);
                            }
                        }
                    }
                }

                // Chinh sach huy mien phi truoc 48 gio (tinh den 14:00 ngay nhan phong)
                long hoursUntilCheckIn = Duration.between(LocalDateTime.now(), inD.atTime(14, 0)).toHours();
                boolean cancellableStatus = "PENDING".equals(status) || "CONFIRMED".equals(status);
                boolean canCancel = cancellableStatus && hoursUntilCheckIn >= 48;
                String cancelPolicyNote;
                if ("CANCELLED".equals(status)) {
                    cancelPolicyNote = "Đơn đặt phòng này đã được hủy.";
                } else if ("CHECKED_IN".equals(status)) {
                    cancelPolicyNote = "Đơn đang lưu trú tại khách sạn. Mọi thay đổi lịch trả phòng vui lòng báo trực tiếp tại quầy lễ tân.";
                } else if ("CHECKED_OUT".equals(status)) {
                    cancelPolicyNote = "Đơn đặt phòng này đã hoàn tất trả phòng.";
                } else if (canCancel) {
                    cancelPolicyNote = "Đủ điều kiện hủy miễn phí trực tuyến (còn khoảng " + hoursUntilCheckIn + " giờ trước giờ nhận phòng 14:00).";
                } else {
                    cancelPolicyNote = "Đơn đã vào khung dưới 48 giờ trước giờ nhận phòng 14:00 nên không tự hủy trực tuyến. Vui lòng liên hệ lễ tân trực 24/24 để được hỗ trợ.";
                }

                Map<String, Object> m = new LinkedHashMap<>();
                m.put("bookingCode", rs.getString("booking_code"));
                m.put("customerName", rs.getString("full_name"));
                m.put("phone", rs.getString("phone"));
                m.put("email", rs.getString("email"));
                m.put("membershipTier", rs.getString("membership_tier"));
                m.put("loyaltyPoints", rs.getInt("loyalty_points"));
                m.put("totalStays", rs.getInt("total_stays"));
                m.put("roomTypeName", rs.getString("type_name"));
                m.put("bedConfig", rs.getString("bed_config"));
                m.put("areaM2", rs.getInt("area_m2"));
                m.put("roomNumber", rs.getString("room_number"));
                m.put("floorNumber", rs.getObject("floor_number"));
                m.put("checkIn", inD.toString());
                m.put("checkOut", outD.toString());
                m.put("nights", nights);
                m.put("adults", rs.getInt("num_adults"));
                m.put("children", rs.getInt("num_children"));
                m.put("guests", rs.getInt("num_adults") + rs.getInt("num_children"));
                m.put("ratePerNight", rate);
                m.put("roomSubtotal", roomSubtotal);
                m.put("serviceSubtotal", serviceSubtotal);
                m.put("estimatedTotal", roomSubtotal.add(serviceSubtotal));
                m.put("deposit", rs.getBigDecimal("deposit_amount"));
                m.put("promoCode", rs.getString("promo_code"));
                m.put("channel", rs.getString("booking_channel"));
                m.put("status", status);
                m.put("specialRequests", rs.getString("special_requests"));
                m.put("services", services);
                m.put("hoursUntilCheckIn", hoursUntilCheckIn);
                m.put("canCancel", canCancel);
                m.put("cancelPolicyNote", cancelPolicyNote);
                return m;
            }
        }
    }

    public Map<String, Object> cancelPublicBooking(String bookingCode, String phone, String reason, String ipAddress) throws SQLException {
        String cleanCode = bookingCode == null ? "" : bookingCode.trim().toUpperCase(Locale.ROOT);
        String cleanPhone = normalizePhone(phone);
        if (cleanCode.isEmpty() || cleanPhone.length() < 8) {
            throw new IllegalArgumentException("Vui lòng nhập đầy đủ mã đặt phòng và số điện thoại hợp lệ.");
        }

        try (Connection conn = DBConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                String sql = "SELECT r.reservation_id, r.booking_code, r.room_id, r.check_in_date, r.booking_status, r.special_requests, c.full_name "
                        + "FROM reservations r JOIN customers c ON r.customer_id = c.customer_id "
                        + "WHERE UPPER(r.booking_code) = ? "
                        + "AND REPLACE(REPLACE(REPLACE(REPLACE(c.phone, ' ', ''), '-', ''), '.', ''), '+', '') = ? "
                        + "FOR UPDATE";
                int resId;
                Integer roomId;
                LocalDate inDate;
                String status;
                String oldReq;
                String fullName;
                try (PreparedStatement ps = conn.prepareStatement(sql)) {
                    ps.setString(1, cleanCode);
                    ps.setString(2, cleanPhone);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) {
                            throw new IllegalArgumentException("Không tìm thấy đơn đặt phòng khớp với mã đơn và số điện thoại này.");
                        }
                        resId = rs.getInt("reservation_id");
                        roomId = (Integer) rs.getObject("room_id");
                        inDate = rs.getDate("check_in_date").toLocalDate();
                        status = rs.getString("booking_status");
                        oldReq = rs.getString("special_requests");
                        fullName = rs.getString("full_name");
                    }
                }

                if (!"PENDING".equals(status) && !"CONFIRMED".equals(status)) {
                    throw new IllegalStateException("Đơn ở trạng thái hiện tại không thể hủy trực tuyến.");
                }
                long hoursUntilCheckIn = Duration.between(LocalDateTime.now(), inDate.atTime(14, 0)).toHours();
                if (hoursUntilCheckIn < 48) {
                    throw new IllegalStateException("Đơn còn dưới 48 giờ trước giờ nhận phòng 14:00 nên không thể tự hủy trực tuyến. Vui lòng liên hệ lễ tân trực 24/24.");
                }

                String cleanReason = reason == null ? "" : reason.trim();
                String mergedReq = (oldReq == null || oldReq.isBlank()) ? "" : oldReq + " | ";
                mergedReq += "Khách tự hủy trực tuyến" + (cleanReason.isEmpty() ? "" : ": " + cleanReason);

                try (PreparedStatement up = conn.prepareStatement(
                        "UPDATE reservations SET booking_status = 'CANCELLED', special_requests = ? WHERE reservation_id = ?")) {
                    up.setString(1, mergedReq);
                    up.setInt(2, resId);
                    up.executeUpdate();
                }

                if (roomId != null) {
                    try (PreparedStatement upRoom = conn.prepareStatement(
                            "UPDATE rooms SET room_status = 'AVAILABLE' WHERE room_id = ? AND room_status = 'RESERVED'")) {
                        upRoom.setInt(1, roomId);
                        upRoom.executeUpdate();
                    }
                }

                recordAudit(conn, null, "Khách tự hủy (" + fullName + ")", "Tra cứu & Hủy đặt phòng",
                        "GUEST_CANCEL", "Hủy miễn phí đơn " + cleanCode + " trước 48 giờ" + (cleanReason.isEmpty() ? "" : " — Lý do: " + cleanReason), ipAddress);

                conn.commit();
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            }
        }
        return lookupBooking(cleanCode, cleanPhone);
    }

    private int findOrCreateCustomer(Connection conn, String fullName, String phone, String email, String idCard) throws SQLException {
        String cleanPhoneNorm = normalizePhone(phone);
        String cleanCard = (idCard == null || idCard.isBlank())
                ? "WEB-" + cleanPhoneNorm
                : idCard.trim();
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT customer_id FROM customers WHERE id_card_passport = ? "
                + "OR (? <> '' AND REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '.', ''), '+', '') = ?) LIMIT 1")) {
            ps.setString(1, cleanCard);
            ps.setString(2, cleanPhoneNorm);
            ps.setString(3, cleanPhoneNorm);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return rs.getInt("customer_id");
                }
            }
        }
        String code = "KH" + String.format("%03d", nextSeq(conn, "SELECT COALESCE(MAX(customer_id), 0) + 1 FROM customers"));
        String ins = "INSERT INTO customers (cust_code, full_name, id_card_passport, phone, email, membership_tier) "
                + "VALUES (?, ?, ?, ?, ?, 'STANDARD')";
        try (PreparedStatement ps = conn.prepareStatement(ins, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, code);
            ps.setString(2, fullName.trim());
            ps.setString(3, cleanCard);
            ps.setString(4, phone.trim());
            ps.setString(5, email != null && !email.isBlank() ? email.trim() : null);
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    return keys.getInt(1);
                }
            }
        }
        throw new SQLException("Không thể tạo hồ sơ khách hàng mới.");
    }

    private int nextSeq(Connection conn, String sql) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 1;
        }
    }

    private String generateBookingCode(Connection conn) throws SQLException {
        String ym = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMM"));
        int seq = nextSeq(conn, "SELECT COALESCE(MAX(reservation_id), 0) + 1 FROM reservations");
        return String.format("BK-%s-%03d", ym, seq);
    }

    // =========================================================================
    // TONG HOP DU LIEU CHO 12 PHAN HE PMS
    // =========================================================================
    public Map<String, Object> getFullPmsState() throws SQLException {
        Map<String, Object> state = new LinkedHashMap<>();
        state.put("configs", getSystemConfigs());
        state.put("kpi", getKpiMetrics());
        state.put("roomTypes", listRoomTypes());
        state.put("rooms", listRooms());
        state.put("reservations", listReservations());
        state.put("stayGuests", listStayGuests());
        state.put("housekeepingTasks", listHousekeepingTasks());
        state.put("customers", listCustomers());
        state.put("feedbacks", listFeedbacks());
        state.put("serviceCatalog", listServiceCatalog());
        state.put("serviceOrders", listReservationServices());
        state.put("invoices", listInvoices());
        state.put("seasonalPricing", listSeasonalPricing());
        state.put("promotions", listPromotions());
        state.put("employees", listEmployees());
        state.put("inventory", listInventory());
        state.put("reports", getAnalyticsReport());
        state.put("roles", listRoles());
        state.put("auditLogs", listAuditLogs());
        return state;
    }

    public Map<String, Object> getKpiMetrics() throws SQLException {
        Map<String, Object> kpi = new LinkedHashMap<>();
        String sql = "SELECT * FROM vw_hotel_kpi_summary";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            if (rs.next()) {
                kpi.put("totalRooms", rs.getInt("total_rooms"));
                kpi.put("occupiedRooms", rs.getInt("occupied_rooms"));
                kpi.put("availableRooms", rs.getInt("available_rooms"));
                kpi.put("cleaningRooms", rs.getInt("cleaning_rooms"));
                kpi.put("maintenanceRooms", rs.getInt("maintenance_rooms"));
                kpi.put("activeStays", rs.getInt("active_stays"));
                kpi.put("upcomingBookings", rs.getInt("upcoming_bookings"));
                kpi.put("occupancyRatePct", rs.getDouble("occupancy_rate_pct"));
                kpi.put("adrVnd", rs.getDouble("adr_vnd"));
                kpi.put("revparVnd", rs.getDouble("revpar_vnd"));
                kpi.put("totalRevenueVnd", rs.getDouble("total_revenue_vnd"));
            }
        }
        return kpi;
    }

    public List<Map<String, Object>> listRooms() throws SQLException {
        String sql = "SELECT r.room_id, r.room_number, r.floor_number, r.room_type_id, r.room_status, r.clean_status, r.notes, "
                + "rt.type_code, rt.type_name, rt.base_price, rt.weekend_price, rt.area_m2, rt.max_adults, rt.max_children "
                + "FROM rooms r JOIN room_types rt ON r.room_type_id = rt.room_type_id "
                + "ORDER BY r.floor_number ASC, r.room_number ASC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("roomId", rs.getInt("room_id"));
                m.put("roomNumber", rs.getString("room_number"));
                m.put("floorNumber", rs.getInt("floor_number"));
                m.put("roomTypeId", rs.getInt("room_type_id"));
                m.put("typeCode", rs.getString("type_code"));
                m.put("typeName", rs.getString("type_name"));
                m.put("basePrice", rs.getBigDecimal("base_price"));
                m.put("areaM2", rs.getInt("area_m2"));
                m.put("maxAdults", rs.getInt("max_adults"));
                m.put("maxChildren", rs.getInt("max_children"));
                m.put("roomStatus", rs.getString("room_status"));
                m.put("cleanStatus", rs.getString("clean_status"));
                m.put("notes", rs.getString("notes"));
                list.add(m);
            }
        }
        return list;
    }

    public List<Map<String, Object>> listReservations() throws SQLException {
        String sql = "SELECT r.reservation_id, r.booking_code, r.customer_id, c.cust_code, c.full_name, c.phone, c.membership_tier, "
                + "r.room_type_id, rt.type_code, rt.type_name, r.room_id, rm.room_number, "
                + "r.booking_channel, r.is_group_booking, r.group_name, r.check_in_date, r.check_out_date, "
                + "r.actual_check_in, r.actual_check_out, r.num_adults, r.num_children, r.room_rate_per_night, "
                + "r.deposit_amount, r.cancellation_policy, r.promo_code, r.booking_status, r.special_requests, "
                + "(SELECT COALESCE(SUM(rs2.total_amount), 0) FROM reservation_services rs2 WHERE rs2.reservation_id = r.reservation_id) AS service_total "
                + "FROM reservations r "
                + "JOIN customers c ON r.customer_id = c.customer_id "
                + "JOIN room_types rt ON r.room_type_id = rt.room_type_id "
                + "LEFT JOIN rooms rm ON r.room_id = rm.room_id "
                + "ORDER BY FIELD(r.booking_status, 'CHECKED_IN', 'CONFIRMED', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW'), r.check_in_date DESC, r.reservation_id DESC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                LocalDate inD = rs.getDate("check_in_date").toLocalDate();
                LocalDate outD = rs.getDate("check_out_date").toLocalDate();
                long nights = Math.max(1, ChronoUnit.DAYS.between(inD, outD));
                BigDecimal rate = rs.getBigDecimal("room_rate_per_night");
                BigDecimal roomTotal = rate.multiply(BigDecimal.valueOf(nights));
                BigDecimal svcTotal = rs.getBigDecimal("service_total");

                Map<String, Object> m = new LinkedHashMap<>();
                m.put("reservationId", rs.getInt("reservation_id"));
                m.put("bookingCode", rs.getString("booking_code"));
                m.put("customerId", rs.getInt("customer_id"));
                m.put("custCode", rs.getString("cust_code"));
                m.put("customerName", rs.getString("full_name"));
                m.put("customerPhone", rs.getString("phone"));
                m.put("membershipTier", rs.getString("membership_tier"));
                m.put("roomTypeId", rs.getInt("room_type_id"));
                m.put("typeCode", rs.getString("type_code"));
                m.put("typeName", rs.getString("type_name"));
                m.put("roomId", rs.getObject("room_id"));
                m.put("roomNumber", rs.getString("room_number"));
                m.put("channel", rs.getString("booking_channel"));
                m.put("isGroup", rs.getBoolean("is_group_booking"));
                m.put("groupName", rs.getString("group_name"));
                m.put("checkIn", inD.toString());
                m.put("checkOut", outD.toString());
                m.put("nights", nights);
                m.put("numAdults", rs.getInt("num_adults"));
                m.put("numChildren", rs.getInt("num_children"));
                m.put("ratePerNight", rate);
                m.put("roomTotal", roomTotal);
                m.put("serviceTotal", svcTotal);
                m.put("deposit", rs.getBigDecimal("deposit_amount"));
                m.put("cancellationPolicy", rs.getString("cancellation_policy"));
                m.put("promoCode", rs.getString("promo_code"));
                m.put("status", rs.getString("booking_status"));
                m.put("specialRequests", rs.getString("special_requests"));
                list.add(m);
            }
        }
        return list;
    }

    public Map<String, Object> createPmsReservation(int customerId, int roomTypeId, Integer roomId,
                                                    String channel, boolean isGroup, String groupName,
                                                    String checkIn, String checkOut, int adults, int children,
                                                    double deposit, String promoCode, String specialRequests,
                                                    Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        LocalDate inDate = LocalDate.parse(checkIn);
        LocalDate outDate = LocalDate.parse(checkOut);
        if (!outDate.isAfter(inDate)) {
            throw new IllegalArgumentException("Ngày trả phòng phải sau ngày nhận phòng.");
        }

        try (Connection conn = DBConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                // Lay gia hang phong
                BigDecimal rate;
                try (PreparedStatement ps = conn.prepareStatement("SELECT base_price FROM room_types WHERE room_type_id = ?")) {
                    ps.setInt(1, roomTypeId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy hạng phòng.");
                        rate = rs.getBigDecimal("base_price");
                    }
                }

                // Kiem tra trung lich neu co chi dinh roomId
                if (roomId != null && roomId > 0) {
                    String conflictSql = "SELECT booking_code FROM reservations "
                            + "WHERE room_id = ? AND booking_status IN ('CONFIRMED', 'CHECKED_IN') "
                            + "AND check_in_date < ? AND check_out_date > ? LIMIT 1";
                    try (PreparedStatement ps = conn.prepareStatement(conflictSql)) {
                        ps.setInt(1, roomId);
                        ps.setDate(2, java.sql.Date.valueOf(outDate));
                        ps.setDate(3, java.sql.Date.valueOf(inDate));
                        try (ResultSet rs = ps.executeQuery()) {
                            if (rs.next()) {
                                throw new IllegalStateException("Phòng đã có đơn " + rs.getString("booking_code") + " trong khoảng ngày này.");
                            }
                        }
                    }
                }

                String bookingCode = generateBookingCode(conn);
                String sql = "INSERT INTO reservations (booking_code, customer_id, room_type_id, room_id, booking_channel, "
                        + "is_group_booking, group_name, check_in_date, check_out_date, num_adults, num_children, "
                        + "room_rate_per_night, deposit_amount, promo_code, booking_status, special_requests, created_by) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CONFIRMED', ?, ?)";
                int newId;
                try (PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
                    ps.setString(1, bookingCode);
                    ps.setInt(2, customerId);
                    ps.setInt(3, roomTypeId);
                    if (roomId != null && roomId > 0) ps.setInt(4, roomId); else ps.setNull(4, Types.INTEGER);
                    ps.setString(5, channel != null && !channel.isBlank() ? channel : "DIRECT");
                    ps.setBoolean(6, isGroup);
                    ps.setString(7, isGroup ? groupName : null);
                    ps.setDate(8, java.sql.Date.valueOf(inDate));
                    ps.setDate(9, java.sql.Date.valueOf(outDate));
                    ps.setInt(10, Math.max(1, adults));
                    ps.setInt(11, Math.max(0, children));
                    ps.setBigDecimal(12, rate);
                    ps.setBigDecimal(13, BigDecimal.valueOf(Math.max(0, deposit)));
                    ps.setString(14, promoCode != null && !promoCode.isBlank() ? promoCode.toUpperCase(Locale.ROOT) : null);
                    ps.setString(15, specialRequests);
                    if (actorId != null) ps.setInt(16, actorId); else ps.setNull(16, Types.INTEGER);
                    ps.executeUpdate();
                    try (ResultSet keys = ps.getGeneratedKeys()) {
                        keys.next();
                        newId = keys.getInt(1);
                    }
                }

                if (roomId != null && roomId > 0 && !inDate.isAfter(LocalDate.now().plusDays(1))) {
                    try (PreparedStatement up = conn.prepareStatement(
                            "UPDATE rooms SET room_status = 'RESERVED' WHERE room_id = ? AND room_status = 'AVAILABLE'")) {
                        up.setInt(1, roomId);
                        up.executeUpdate();
                    }
                }

                recordAudit(conn, actorId, actorLabel, "Đặt phòng", "CREATE_RESERVATION",
                        "Tạo đơn đặt phòng " + bookingCode + " (" + checkIn + " → " + checkOut + ")", ipAddress);
                conn.commit();

                Map<String, Object> out = new LinkedHashMap<>();
                out.put("reservationId", newId);
                out.put("bookingCode", bookingCode);
                return out;
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            }
        }
    }

    public void cancelReservation(int reservationId, Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                Integer roomId = null;
                String code = "";
                try (PreparedStatement ps = conn.prepareStatement(
                        "SELECT booking_code, room_id, booking_status FROM reservations WHERE reservation_id = ? FOR UPDATE")) {
                    ps.setInt(1, reservationId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy đơn đặt phòng.");
                        String st = rs.getString("booking_status");
                        if (!"CONFIRMED".equals(st)) {
                            throw new IllegalStateException("Chỉ có thể hủy đơn đang ở trạng thái Đã xác nhận (CONFIRMED).");
                        }
                        code = rs.getString("booking_code");
                        roomId = (Integer) rs.getObject("room_id");
                    }
                }
                try (PreparedStatement up = conn.prepareStatement(
                        "UPDATE reservations SET booking_status = 'CANCELLED' WHERE reservation_id = ?")) {
                    up.setInt(1, reservationId);
                    up.executeUpdate();
                }
                if (roomId != null) {
                    try (PreparedStatement up = conn.prepareStatement(
                            "UPDATE rooms SET room_status = 'AVAILABLE' WHERE room_id = ? AND room_status = 'RESERVED'")) {
                        up.setInt(1, roomId);
                        up.executeUpdate();
                    }
                }
                recordAudit(conn, actorId, actorLabel, "Đặt phòng", "CANCEL_RESERVATION", "Hủy đơn đặt phòng " + code, ipAddress);
                conn.commit();
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            }
        }
    }

    // =========================================================================
    // PHAN HE 2: LE TAN (CHECK-IN, CHECK-OUT + HOA DON VAT, DOI PHONG, GIA HAN)
    // =========================================================================
    public void processCheckIn(int reservationId, int roomId, Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                String bookingCode;
                int customerId;
                try (PreparedStatement ps = conn.prepareStatement(
                        "SELECT booking_code, customer_id, booking_status FROM reservations WHERE reservation_id = ? FOR UPDATE")) {
                    ps.setInt(1, reservationId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy đơn đặt phòng.");
                        if (!"CONFIRMED".equals(rs.getString("booking_status"))) {
                            throw new IllegalStateException("Đơn không ở trạng thái chờ nhận phòng (CONFIRMED).");
                        }
                        bookingCode = rs.getString("booking_code");
                        customerId = rs.getInt("customer_id");
                    }
                }

                String roomNumber;
                try (PreparedStatement ps = conn.prepareStatement(
                        "SELECT room_number, room_status FROM rooms WHERE room_id = ? FOR UPDATE")) {
                    ps.setInt(1, roomId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy phòng được gán.");
                        String st = rs.getString("room_status");
                        if ("OCCUPIED".equals(st) || "MAINTENANCE".equals(st)) {
                            throw new IllegalStateException("Phòng " + rs.getString("room_number") + " hiện không thể nhận khách (" + st + ").");
                        }
                        roomNumber = rs.getString("room_number");
                    }
                }

                try (PreparedStatement ps1 = conn.prepareStatement(
                        "UPDATE reservations SET booking_status = 'CHECKED_IN', room_id = ?, actual_check_in = NOW() WHERE reservation_id = ?");
                     PreparedStatement ps2 = conn.prepareStatement(
                        "UPDATE rooms SET room_status = 'OCCUPIED', clean_status = 'CLEAN' WHERE room_id = ?")) {
                    ps1.setInt(1, roomId);
                    ps1.setInt(2, reservationId);
                    ps1.executeUpdate();
                    ps2.setInt(1, roomId);
                    ps2.executeUpdate();
                }

                // Tu dong them khach chinh vao stay_guests neu chua co
                try (PreparedStatement chk = conn.prepareStatement(
                        "SELECT COUNT(*) FROM stay_guests WHERE reservation_id = ?")) {
                    chk.setInt(1, reservationId);
                    try (ResultSet rs = chk.executeQuery()) {
                        if (rs.next() && rs.getInt(1) == 0) {
                            try (PreparedStatement ins = conn.prepareStatement(
                                    "INSERT INTO stay_guests (reservation_id, full_name, id_card_passport, nationality, room_number, is_primary_guest) "
                                    + "SELECT ?, full_name, id_card_passport, nationality, ?, TRUE FROM customers WHERE customer_id = ?")) {
                                ins.setInt(1, reservationId);
                                ins.setString(2, roomNumber);
                                ins.setInt(3, customerId);
                                ins.executeUpdate();
                            }
                        }
                    }
                }

                recordAudit(conn, actorId, actorLabel, "Quản lý lễ tân", "CHECK_IN",
                        "Nhận phòng " + roomNumber + " cho đơn " + bookingCode, ipAddress);
                conn.commit();
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            }
        }
    }

    public Map<String, Object> processCheckOut(int reservationId, String paymentMethod, double extraDiscount,
                                               String vatCompany, String vatTaxCode,
                                               Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                String bookingCode;
                int customerId;
                Integer roomId;
                LocalDate inDate;
                LocalDate outDate;
                BigDecimal rate;
                BigDecimal deposit;
                try (PreparedStatement ps = conn.prepareStatement(
                        "SELECT booking_code, customer_id, room_id, check_in_date, check_out_date, room_rate_per_night, deposit_amount, booking_status "
                        + "FROM reservations WHERE reservation_id = ? FOR UPDATE")) {
                    ps.setInt(1, reservationId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy đơn lưu trú.");
                        if (!"CHECKED_IN".equals(rs.getString("booking_status"))) {
                            throw new IllegalStateException("Chỉ có thể trả phòng cho đơn đang lưu trú (CHECKED_IN).");
                        }
                        bookingCode = rs.getString("booking_code");
                        customerId = rs.getInt("customer_id");
                        roomId = (Integer) rs.getObject("room_id");
                        inDate = rs.getDate("check_in_date").toLocalDate();
                        outDate = rs.getDate("check_out_date").toLocalDate();
                        rate = rs.getBigDecimal("room_rate_per_night");
                        deposit = rs.getBigDecimal("deposit_amount");
                    }
                }

                long nights = Math.max(1, ChronoUnit.DAYS.between(inDate, outDate));
                BigDecimal roomTotal = rate.multiply(BigDecimal.valueOf(nights));

                BigDecimal serviceTotal = BigDecimal.ZERO;
                try (PreparedStatement ps = conn.prepareStatement(
                        "SELECT COALESCE(SUM(total_amount), 0) FROM reservation_services WHERE reservation_id = ?")) {
                    ps.setInt(1, reservationId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (rs.next()) serviceTotal = rs.getBigDecimal(1);
                    }
                }

                BigDecimal discount = BigDecimal.valueOf(Math.max(0, extraDiscount));
                BigDecimal subTotal = roomTotal.add(serviceTotal).subtract(discount).max(BigDecimal.ZERO);
                BigDecimal vatPercent = BigDecimal.valueOf(8);
                BigDecimal vatAmount = subTotal.multiply(vatPercent).divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
                BigDecimal finalPayable = subTotal.add(vatAmount).subtract(deposit).max(BigDecimal.ZERO);

                String invCode = String.format("HD-VAT-%s-%03d",
                        LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMM")),
                        nextSeq(conn, "SELECT COALESCE(MAX(invoice_id), 0) + 1 FROM invoices"));
                String method = (paymentMethod != null && !paymentMethod.isBlank()) ? paymentMethod : "BANK_TRANSFER";

                int invoiceId;
                try (PreparedStatement ps = conn.prepareStatement(
                        "INSERT INTO invoices (invoice_code, reservation_id, room_charge_total, service_charge_total, discount_amount, "
                        + "deposit_deducted, vat_percent, vat_amount, final_payable, payment_method, payment_status, "
                        + "vat_company_name, vat_tax_code, issued_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PAID', ?, ?, ?)",
                        Statement.RETURN_GENERATED_KEYS)) {
                    ps.setString(1, invCode);
                    ps.setInt(2, reservationId);
                    ps.setBigDecimal(3, roomTotal);
                    ps.setBigDecimal(4, serviceTotal);
                    ps.setBigDecimal(5, discount);
                    ps.setBigDecimal(6, deposit);
                    ps.setBigDecimal(7, vatPercent);
                    ps.setBigDecimal(8, vatAmount);
                    ps.setBigDecimal(9, finalPayable);
                    ps.setString(10, method);
                    ps.setString(11, vatCompany != null && !vatCompany.isBlank() ? vatCompany.trim() : null);
                    ps.setString(12, vatTaxCode != null && !vatTaxCode.isBlank() ? vatTaxCode.trim() : null);
                    if (actorId != null) ps.setInt(13, actorId); else ps.setNull(13, Types.INTEGER);
                    ps.executeUpdate();
                    try (ResultSet keys = ps.getGeneratedKeys()) {
                        keys.next();
                        invoiceId = keys.getInt(1);
                    }
                }

                // Cap nhat don sang CHECKED_OUT
                try (PreparedStatement ps = conn.prepareStatement(
                        "UPDATE reservations SET booking_status = 'CHECKED_OUT', actual_check_out = NOW() WHERE reservation_id = ?")) {
                    ps.setInt(1, reservationId);
                    ps.executeUpdate();
                }

                // Cap nhat phong sang CLEANING & DIRTY + tu dong tao task don phong
                if (roomId != null) {
                    try (PreparedStatement ps = conn.prepareStatement(
                            "UPDATE rooms SET room_status = 'CLEANING', clean_status = 'DIRTY', notes = 'Khách vừa trả phòng' WHERE room_id = ?")) {
                        ps.setInt(1, roomId);
                        ps.executeUpdate();
                    }
                    int hkEmpId = findDefaultHousekeepingEmployee(conn);
                    try (PreparedStatement ps = conn.prepareStatement(
                            "INSERT INTO housekeeping_tasks (room_id, assigned_to, task_type, priority, task_status) "
                            + "VALUES (?, ?, 'CHECKOUT_CLEAN', 'URGENT', 'PENDING')")) {
                        ps.setInt(1, roomId);
                        ps.setInt(2, hkEmpId);
                        ps.executeUpdate();
                    }
                }

                // Cong diem than thiet & tong chi tieu khach hang
                int pointsAdded = subTotal.divide(BigDecimal.valueOf(100000), 0, RoundingMode.DOWN).intValue();
                try (PreparedStatement ps = conn.prepareStatement(
                        "UPDATE customers SET total_stays = total_stays + 1, total_spent = total_spent + ?, "
                        + "loyalty_points = loyalty_points + ? WHERE customer_id = ?")) {
                    ps.setBigDecimal(1, subTotal.add(vatAmount));
                    ps.setInt(2, pointsAdded);
                    ps.setInt(3, customerId);
                    ps.executeUpdate();
                }

                recordAudit(conn, actorId, actorLabel, "Quản lý lễ tân", "CHECK_OUT",
                        "Trả phòng đơn " + bookingCode + " & lập hóa đơn " + invCode + " (" + finalPayable.toPlainString() + " ₫)", ipAddress);
                conn.commit();

                Map<String, Object> out = new LinkedHashMap<>();
                out.put("invoiceId", invoiceId);
                out.put("invoiceCode", invCode);
                out.put("finalPayable", finalPayable);
                return out;
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            }
        }
    }

    private int findDefaultHousekeepingEmployee(Connection conn) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                "SELECT e.employee_id FROM employees e JOIN roles r ON e.role_id = r.role_id "
                + "WHERE r.role_code = 'HOUSEKEEPING' AND e.status = 'ACTIVE' LIMIT 1");
             ResultSet rs = ps.executeQuery()) {
            if (rs.next()) return rs.getInt(1);
        }
        return 1;
    }

    public void changeRoom(int reservationId, int newRoomId, Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                Integer oldRoomId;
                String bookingCode;
                try (PreparedStatement ps = conn.prepareStatement(
                        "SELECT booking_code, room_id, booking_status FROM reservations WHERE reservation_id = ? FOR UPDATE")) {
                    ps.setInt(1, reservationId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy đơn.");
                        if (!"CHECKED_IN".equals(rs.getString("booking_status"))) {
                            throw new IllegalStateException("Chỉ đổi phòng cho khách đang lưu trú.");
                        }
                        bookingCode = rs.getString("booking_code");
                        oldRoomId = (Integer) rs.getObject("room_id");
                    }
                }
                String newRoomNum;
                int newRoomTypeId;
                try (PreparedStatement ps = conn.prepareStatement(
                        "SELECT room_number, room_type_id, room_status FROM rooms WHERE room_id = ? FOR UPDATE")) {
                    ps.setInt(1, newRoomId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy phòng mới.");
                        if (!"AVAILABLE".equals(rs.getString("room_status"))) {
                            throw new IllegalStateException("Phòng " + rs.getString("room_number") + " không ở trạng thái Trống.");
                        }
                        newRoomNum = rs.getString("room_number");
                        newRoomTypeId = rs.getInt("room_type_id");
                    }
                }
                if (oldRoomId != null) {
                    try (PreparedStatement up = conn.prepareStatement(
                            "UPDATE rooms SET room_status = 'CLEANING', clean_status = 'DIRTY' WHERE room_id = ?")) {
                        up.setInt(1, oldRoomId);
                        up.executeUpdate();
                    }
                }
                try (PreparedStatement upRoom = conn.prepareStatement("UPDATE rooms SET room_status = 'OCCUPIED' WHERE room_id = ?");
                     PreparedStatement upRes = conn.prepareStatement("UPDATE reservations SET room_id = ?, room_type_id = ? WHERE reservation_id = ?");
                     PreparedStatement upGuest = conn.prepareStatement("UPDATE stay_guests SET room_number = ? WHERE reservation_id = ?")) {
                    upRoom.setInt(1, newRoomId);
                    upRoom.executeUpdate();
                    upRes.setInt(1, newRoomId);
                    upRes.setInt(2, newRoomTypeId);
                    upRes.setInt(3, reservationId);
                    upRes.executeUpdate();
                    upGuest.setString(1, newRoomNum);
                    upGuest.setInt(2, reservationId);
                    upGuest.executeUpdate();
                }
                recordAudit(conn, actorId, actorLabel, "Quản lý lễ tân", "CHANGE_ROOM",
                        "Đổi đơn " + bookingCode + " sang phòng " + newRoomNum, ipAddress);
                conn.commit();
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            }
        }
    }

    public void extendStay(int reservationId, String newCheckOut, Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        LocalDate targetOut = LocalDate.parse(newCheckOut);
        try (Connection conn = DBConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                Integer roomId;
                LocalDate curIn;
                LocalDate curOut;
                String bookingCode;
                try (PreparedStatement ps = conn.prepareStatement(
                        "SELECT booking_code, room_id, check_in_date, check_out_date FROM reservations WHERE reservation_id = ? FOR UPDATE")) {
                    ps.setInt(1, reservationId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy đơn.");
                        bookingCode = rs.getString("booking_code");
                        roomId = (Integer) rs.getObject("room_id");
                        curIn = rs.getDate("check_in_date").toLocalDate();
                        curOut = rs.getDate("check_out_date").toLocalDate();
                    }
                }
                if (!targetOut.isAfter(curOut)) {
                    throw new IllegalArgumentException("Ngày trả phòng mới phải sau ngày trả phòng hiện tại (" + curOut + ").");
                }
                if (roomId != null) {
                    try (PreparedStatement ps = conn.prepareStatement(
                            "SELECT booking_code FROM reservations WHERE room_id = ? AND reservation_id <> ? "
                            + "AND booking_status IN ('CONFIRMED', 'CHECKED_IN') AND check_in_date < ? AND check_out_date > ? LIMIT 1")) {
                        ps.setInt(1, roomId);
                        ps.setInt(2, reservationId);
                        ps.setDate(3, java.sql.Date.valueOf(targetOut));
                        ps.setDate(4, java.sql.Date.valueOf(curIn));
                        try (ResultSet rs = ps.executeQuery()) {
                            if (rs.next()) {
                                throw new IllegalStateException("Không thể gia hạn do trùng với đơn " + rs.getString("booking_code"));
                            }
                        }
                    }
                }
                try (PreparedStatement up = conn.prepareStatement(
                        "UPDATE reservations SET check_out_date = ? WHERE reservation_id = ?")) {
                    up.setDate(1, java.sql.Date.valueOf(targetOut));
                    up.setInt(2, reservationId);
                    up.executeUpdate();
                }
                recordAudit(conn, actorId, actorLabel, "Quản lý lễ tân", "EXTEND_STAY",
                        "Gia hạn lưu trú đơn " + bookingCode + " đến " + targetOut, ipAddress);
                conn.commit();
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            }
        }
    }

    public List<Map<String, Object>> listStayGuests() throws SQLException {
        String sql = "SELECT sg.stay_guest_id, sg.reservation_id, r.booking_code, sg.full_name, sg.id_card_passport, "
                + "sg.birth_year, sg.nationality, sg.room_number, sg.is_primary_guest "
                + "FROM stay_guests sg JOIN reservations r ON sg.reservation_id = r.reservation_id "
                + "WHERE r.booking_status = 'CHECKED_IN' ORDER BY sg.room_number ASC, sg.is_primary_guest DESC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("stayGuestId", rs.getInt("stay_guest_id"));
                m.put("reservationId", rs.getInt("reservation_id"));
                m.put("bookingCode", rs.getString("booking_code"));
                m.put("fullName", rs.getString("full_name"));
                m.put("idCard", rs.getString("id_card_passport"));
                m.put("birthYear", rs.getObject("birth_year"));
                m.put("nationality", rs.getString("nationality"));
                m.put("roomNumber", rs.getString("room_number"));
                m.put("isPrimary", rs.getBoolean("is_primary_guest"));
                list.add(m);
            }
        }
        return list;
    }

    public void addStayGuest(int reservationId, String fullName, String idCard, String nationality,
                             Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            String roomNumber = null;
            try (PreparedStatement ps = conn.prepareStatement(
                    "SELECT rm.room_number FROM reservations r LEFT JOIN rooms rm ON r.room_id = rm.room_id WHERE r.reservation_id = ?")) {
                ps.setInt(1, reservationId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) roomNumber = rs.getString("room_number");
                }
            }
            try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO stay_guests (reservation_id, full_name, id_card_passport, nationality, room_number, is_primary_guest) "
                    + "VALUES (?, ?, ?, ?, ?, FALSE)")) {
                ps.setInt(1, reservationId);
                ps.setString(2, fullName.trim());
                ps.setString(3, idCard.trim());
                ps.setString(4, nationality != null && !nationality.isBlank() ? nationality.trim() : "Việt Nam");
                ps.setString(5, roomNumber);
                ps.executeUpdate();
            }
            recordAudit(conn, actorId, actorLabel, "Quản lý lễ tân", "ADD_STAY_GUEST",
                    "Thêm khách ở cùng " + fullName + " (phòng " + roomNumber + ")", ipAddress);
        }
    }

    // =========================================================================
    // PHAN HE 3: QUAN LY PHONG
    // =========================================================================
    public void updateRoomStatus(int roomId, String roomStatus, String cleanStatus, String notes,
                                 Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            try (PreparedStatement ps = conn.prepareStatement(
                    "UPDATE rooms SET room_status = ?, clean_status = ?, notes = ? WHERE room_id = ?")) {
                ps.setString(1, roomStatus);
                ps.setString(2, cleanStatus);
                ps.setString(3, notes);
                ps.setInt(4, roomId);
                ps.executeUpdate();
            }
            recordAudit(conn, actorId, actorLabel, "Quản lý phòng", "UPDATE_ROOM_STATUS",
                    "Cập nhật phòng #" + roomId + " → " + roomStatus + " / " + cleanStatus, ipAddress);
        }
    }

    // =========================================================================
    // PHAN HE 4: BUONG PHONG (HOUSEKEEPING)
    // =========================================================================
    public List<Map<String, Object>> listHousekeepingTasks() throws SQLException {
        String sql = "SELECT t.task_id, t.room_id, r.room_number, r.floor_number, t.assigned_to, e.full_name AS assignee_name, "
                + "t.task_type, t.priority, t.task_status, t.minibar_consumed, t.minibar_charge, t.lost_and_found_item, t.scheduled_time, t.completed_at "
                + "FROM housekeeping_tasks t "
                + "JOIN rooms r ON t.room_id = r.room_id "
                + "JOIN employees e ON t.assigned_to = e.employee_id "
                + "ORDER BY FIELD(t.task_status, 'IN_PROGRESS', 'PENDING', 'COMPLETED', 'INSPECTED'), t.task_id DESC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("taskId", rs.getInt("task_id"));
                m.put("roomId", rs.getInt("room_id"));
                m.put("roomNumber", rs.getString("room_number"));
                m.put("assignedTo", rs.getInt("assigned_to"));
                m.put("assigneeName", rs.getString("assignee_name"));
                m.put("taskType", rs.getString("task_type"));
                m.put("priority", rs.getString("priority"));
                m.put("taskStatus", rs.getString("task_status"));
                m.put("minibarConsumed", rs.getString("minibar_consumed"));
                m.put("minibarCharge", rs.getBigDecimal("minibar_charge"));
                m.put("lostAndFound", rs.getString("lost_and_found_item"));
                m.put("scheduledTime", rs.getString("scheduled_time"));
                list.add(m);
            }
        }
        return list;
    }

    public void createHousekeepingTask(int roomId, int assignedTo, String taskType, String priority,
                                       Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO housekeeping_tasks (room_id, assigned_to, task_type, priority, task_status) VALUES (?, ?, ?, ?, 'PENDING')")) {
                ps.setInt(1, roomId);
                ps.setInt(2, assignedTo);
                ps.setString(3, taskType);
                ps.setString(4, priority);
                ps.executeUpdate();
            }
            recordAudit(conn, actorId, actorLabel, "Buồng phòng", "ASSIGN_TASK",
                    "Giao việc " + taskType + " cho phòng #" + roomId, ipAddress);
        }
    }

    public void updateHousekeepingTask(int taskId, String taskStatus, String minibarConsumed, double minibarCharge,
                                       String lostFound, Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                int roomId;
                try (PreparedStatement ps = conn.prepareStatement("SELECT room_id FROM housekeeping_tasks WHERE task_id = ? FOR UPDATE")) {
                    ps.setInt(1, taskId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy phiếu dọn phòng.");
                        roomId = rs.getInt("room_id");
                    }
                }
                try (PreparedStatement up = conn.prepareStatement(
                        "UPDATE housekeeping_tasks SET task_status = ?, minibar_consumed = ?, minibar_charge = ?, "
                        + "lost_and_found_item = ?, completed_at = IF(? IN ('COMPLETED','INSPECTED'), NOW(), completed_at) "
                        + "WHERE task_id = ?")) {
                    up.setString(1, taskStatus);
                    up.setString(2, minibarConsumed);
                    up.setBigDecimal(3, BigDecimal.valueOf(Math.max(0, minibarCharge)));
                    up.setString(4, lostFound);
                    up.setString(5, taskStatus);
                    up.setInt(6, taskId);
                    up.executeUpdate();
                }
                if ("COMPLETED".equals(taskStatus) || "INSPECTED".equals(taskStatus)) {
                    try (PreparedStatement upRoom = conn.prepareStatement(
                            "UPDATE rooms SET room_status = IF(room_status = 'CLEANING', 'AVAILABLE', room_status), "
                            + "clean_status = ? WHERE room_id = ?")) {
                        upRoom.setString(1, "INSPECTED".equals(taskStatus) ? "INSPECTED" : "CLEAN");
                        upRoom.setInt(2, roomId);
                        upRoom.executeUpdate();
                    }
                }
                recordAudit(conn, actorId, actorLabel, "Buồng phòng", "UPDATE_TASK",
                        "Cập nhật phiếu buồng phòng #" + taskId + " → " + taskStatus, ipAddress);
                conn.commit();
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            }
        }
    }

    // =========================================================================
    // PHAN HE 5: KHACH HANG (CRM)
    // =========================================================================
    public List<Map<String, Object>> listCustomers() throws SQLException {
        String sql = "SELECT customer_id, cust_code, full_name, id_card_passport, nationality, phone, email, "
                + "membership_tier, loyalty_points, total_stays, total_spent, special_preferences "
                + "FROM customers ORDER BY total_spent DESC, customer_id DESC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("customerId", rs.getInt("customer_id"));
                m.put("custCode", rs.getString("cust_code"));
                m.put("fullName", rs.getString("full_name"));
                m.put("idCard", rs.getString("id_card_passport"));
                m.put("nationality", rs.getString("nationality"));
                m.put("phone", rs.getString("phone"));
                m.put("email", rs.getString("email"));
                m.put("tier", rs.getString("membership_tier"));
                m.put("points", rs.getInt("loyalty_points"));
                m.put("stays", rs.getInt("total_stays"));
                m.put("totalSpent", rs.getBigDecimal("total_spent"));
                m.put("preferences", rs.getString("special_preferences"));
                list.add(m);
            }
        }
        return list;
    }

    public void createCustomer(String fullName, String idCard, String nationality, String phone, String email,
                               String tier, String preferences, Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            String code = "KH" + String.format("%03d", nextSeq(conn, "SELECT COALESCE(MAX(customer_id), 0) + 1 FROM customers"));
            try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO customers (cust_code, full_name, id_card_passport, nationality, phone, email, membership_tier, special_preferences) "
                    + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)")) {
                ps.setString(1, code);
                ps.setString(2, fullName.trim());
                ps.setString(3, idCard.trim());
                ps.setString(4, nationality != null && !nationality.isBlank() ? nationality.trim() : "Việt Nam");
                ps.setString(5, phone.trim());
                ps.setString(6, email != null && !email.isBlank() ? email.trim() : null);
                ps.setString(7, tier != null && !tier.isBlank() ? tier : "STANDARD");
                ps.setString(8, preferences);
                ps.executeUpdate();
            }
            recordAudit(conn, actorId, actorLabel, "Khách hàng (CRM)", "CREATE_CUSTOMER",
                    "Thêm hồ sơ khách hàng " + fullName + " (" + code + ")", ipAddress);
        }
    }

    public List<Map<String, Object>> listFeedbacks() throws SQLException {
        String sql = "SELECT f.feedback_id, c.full_name, f.rating, f.channel, f.comment, f.special_request, f.status, f.created_at "
                + "FROM customer_feedbacks f JOIN customers c ON f.customer_id = c.customer_id ORDER BY f.feedback_id DESC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("feedbackId", rs.getInt("feedback_id"));
                m.put("customerName", rs.getString("full_name"));
                m.put("rating", rs.getInt("rating"));
                m.put("channel", rs.getString("channel"));
                m.put("comment", rs.getString("comment"));
                m.put("specialRequest", rs.getString("special_request"));
                m.put("status", rs.getString("status"));
                m.put("createdAt", rs.getString("created_at"));
                list.add(m);
            }
        }
        return list;
    }

    // =========================================================================
    // PHAN HE 6: DICH VU PHAT SINH
    // =========================================================================
    public List<Map<String, Object>> listServiceCatalog() throws SQLException {
        String sql = "SELECT service_id, service_code, service_name, category, unit_name, unit_price, is_active "
                + "FROM service_catalog WHERE is_active = TRUE ORDER BY category, service_code";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("serviceId", rs.getInt("service_id"));
                m.put("serviceCode", rs.getString("service_code"));
                m.put("serviceName", rs.getString("service_name"));
                m.put("category", rs.getString("category"));
                m.put("unitName", rs.getString("unit_name"));
                m.put("unitPrice", rs.getBigDecimal("unit_price"));
                list.add(m);
            }
        }
        return list;
    }

    public List<Map<String, Object>> listReservationServices() throws SQLException {
        String sql = "SELECT rs.res_service_id, rs.reservation_id, r.booking_code, rm.room_number, "
                + "sc.service_name, sc.category, rs.quantity, rs.unit_price, rs.total_amount, rs.used_at, rs.note "
                + "FROM reservation_services rs "
                + "JOIN reservations r ON rs.reservation_id = r.reservation_id "
                + "LEFT JOIN rooms rm ON r.room_id = rm.room_id "
                + "JOIN service_catalog sc ON rs.service_id = sc.service_id "
                + "ORDER BY rs.used_at DESC LIMIT 50";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("resServiceId", rs.getInt("res_service_id"));
                m.put("reservationId", rs.getInt("reservation_id"));
                m.put("bookingCode", rs.getString("booking_code"));
                m.put("roomNumber", rs.getString("room_number"));
                m.put("serviceName", rs.getString("service_name"));
                m.put("category", rs.getString("category"));
                m.put("quantity", rs.getInt("quantity"));
                m.put("unitPrice", rs.getBigDecimal("unit_price"));
                m.put("totalAmount", rs.getBigDecimal("total_amount"));
                m.put("usedAt", rs.getString("used_at"));
                m.put("note", rs.getString("note"));
                list.add(m);
            }
        }
        return list;
    }

    public void addReservationService(int reservationId, int serviceId, int quantity, String note,
                                      Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            BigDecimal price;
            String svcName;
            try (PreparedStatement ps = conn.prepareStatement(
                    "SELECT service_name, unit_price FROM service_catalog WHERE service_id = ?")) {
                ps.setInt(1, serviceId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy dịch vụ.");
                    svcName = rs.getString("service_name");
                    price = rs.getBigDecimal("unit_price");
                }
            }
            try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO reservation_services (reservation_id, service_id, quantity, unit_price, note) VALUES (?, ?, ?, ?, ?)")) {
                ps.setInt(1, reservationId);
                ps.setInt(2, serviceId);
                ps.setInt(3, Math.max(1, quantity));
                ps.setBigDecimal(4, price);
                ps.setString(5, note);
                ps.executeUpdate();
            }
            recordAudit(conn, actorId, actorLabel, "Dịch vụ phát sinh", "ADD_SERVICE",
                    "Ghi nhận " + quantity + "x " + svcName + " vào đơn #" + reservationId, ipAddress);
        }
    }

    // =========================================================================
    // PHAN HE 7: HOA DON VAT & THANH TOAN
    // =========================================================================
    public List<Map<String, Object>> listInvoices() throws SQLException {
        String sql = "SELECT i.invoice_id, i.invoice_code, i.reservation_id, r.booking_code, c.full_name, rm.room_number, "
                + "i.room_charge_total, i.service_charge_total, i.discount_amount, i.deposit_deducted, "
                + "i.vat_percent, i.vat_amount, i.final_payable, i.payment_method, i.payment_status, "
                + "i.vat_company_name, i.vat_tax_code, i.issued_at "
                + "FROM invoices i "
                + "JOIN reservations r ON i.reservation_id = r.reservation_id "
                + "JOIN customers c ON r.customer_id = c.customer_id "
                + "LEFT JOIN rooms rm ON r.room_id = rm.room_id "
                + "ORDER BY i.issued_at DESC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("invoiceId", rs.getInt("invoice_id"));
                m.put("invoiceCode", rs.getString("invoice_code"));
                m.put("reservationId", rs.getInt("reservation_id"));
                m.put("bookingCode", rs.getString("booking_code"));
                m.put("customerName", rs.getString("full_name"));
                m.put("roomNumber", rs.getString("room_number"));
                m.put("roomTotal", rs.getBigDecimal("room_charge_total"));
                m.put("serviceTotal", rs.getBigDecimal("service_charge_total"));
                m.put("discount", rs.getBigDecimal("discount_amount"));
                m.put("deposit", rs.getBigDecimal("deposit_deducted"));
                m.put("vatPercent", rs.getBigDecimal("vat_percent"));
                m.put("vatAmount", rs.getBigDecimal("vat_amount"));
                m.put("finalPayable", rs.getBigDecimal("final_payable"));
                m.put("paymentMethod", rs.getString("payment_method"));
                m.put("paymentStatus", rs.getString("payment_status"));
                m.put("vatCompany", rs.getString("vat_company_name"));
                m.put("vatTaxCode", rs.getString("vat_tax_code"));
                m.put("issuedAt", rs.getString("issued_at"));
                list.add(m);
            }
        }
        return list;
    }

    public void markInvoicePaid(int invoiceId, String paymentMethod, Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            try (PreparedStatement ps = conn.prepareStatement(
                    "UPDATE invoices SET payment_status = 'PAID', payment_method = ? WHERE invoice_id = ?")) {
                ps.setString(1, paymentMethod != null && !paymentMethod.isBlank() ? paymentMethod : "BANK_TRANSFER");
                ps.setInt(2, invoiceId);
                ps.executeUpdate();
            }
            recordAudit(conn, actorId, actorLabel, "Thanh toán & VAT", "MARK_PAID",
                    "Xác nhận thanh toán đủ hóa đơn #" + invoiceId + " (" + paymentMethod + ")", ipAddress);
        }
    }

    // =========================================================================
    // PHAN HE 8: GIA THEO MUA & KHUYEN MAI
    // =========================================================================
    public List<Map<String, Object>> listSeasonalPricing() throws SQLException {
        String sql = "SELECT season_id, season_name, season_type, start_date, end_date, multiplier, surcharge_amount, is_active "
                + "FROM seasonal_pricing ORDER BY season_id DESC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("seasonId", rs.getInt("season_id"));
                m.put("seasonName", rs.getString("season_name"));
                m.put("seasonType", rs.getString("season_type"));
                m.put("startDate", rs.getString("start_date"));
                m.put("endDate", rs.getString("end_date"));
                m.put("multiplier", rs.getBigDecimal("multiplier"));
                m.put("surcharge", rs.getBigDecimal("surcharge_amount"));
                m.put("isActive", rs.getBoolean("is_active"));
                list.add(m);
            }
        }
        return list;
    }

    public void createSeasonalPricing(String name, String type, String startDate, String endDate, double multiplier, double surcharge,
                                      Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO seasonal_pricing (season_name, season_type, start_date, end_date, multiplier, surcharge_amount, is_active) "
                    + "VALUES (?, ?, ?, ?, ?, ?, TRUE)")) {
                ps.setString(1, name.trim());
                ps.setString(2, type);
                ps.setDate(3, java.sql.Date.valueOf(startDate));
                ps.setDate(4, java.sql.Date.valueOf(endDate));
                ps.setBigDecimal(5, BigDecimal.valueOf(multiplier));
                ps.setBigDecimal(6, BigDecimal.valueOf(surcharge));
                ps.executeUpdate();
            }
            recordAudit(conn, actorId, actorLabel, "Giá & Khuyến mãi", "CREATE_SEASON_PRICE",
                    "Thêm chính sách giá: " + name, ipAddress);
        }
    }

    public List<Map<String, Object>> listPromotions() throws SQLException {
        String sql = "SELECT promo_id, promo_code, promo_name, promo_type, discount_value, min_order_value, "
                + "valid_from, valid_to, usage_limit, used_count, status FROM promotions ORDER BY promo_id DESC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("promoId", rs.getInt("promo_id"));
                m.put("promoCode", rs.getString("promo_code"));
                m.put("promoName", rs.getString("promo_name"));
                m.put("promoType", rs.getString("promo_type"));
                m.put("discountValue", rs.getBigDecimal("discount_value"));
                m.put("minOrderValue", rs.getBigDecimal("min_order_value"));
                m.put("validFrom", rs.getString("valid_from"));
                m.put("validTo", rs.getString("valid_to"));
                m.put("usageLimit", rs.getInt("usage_limit"));
                m.put("usedCount", rs.getInt("used_count"));
                m.put("status", rs.getString("status"));
                list.add(m);
            }
        }
        return list;
    }

    public void createPromotion(String code, String name, String type, double value, double minOrder,
                                String validFrom, String validTo, int limit,
                                Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO promotions (promo_code, promo_name, promo_type, discount_value, min_order_value, valid_from, valid_to, usage_limit, status) "
                    + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')")) {
                ps.setString(1, code.trim().toUpperCase(Locale.ROOT));
                ps.setString(2, name.trim());
                ps.setString(3, type);
                ps.setBigDecimal(4, BigDecimal.valueOf(value));
                ps.setBigDecimal(5, BigDecimal.valueOf(Math.max(0, minOrder)));
                ps.setDate(6, java.sql.Date.valueOf(validFrom));
                ps.setDate(7, java.sql.Date.valueOf(validTo));
                ps.setInt(8, Math.max(1, limit));
                ps.executeUpdate();
            }
            recordAudit(conn, actorId, actorLabel, "Giá & Khuyến mãi", "CREATE_PROMO",
                    "Tạo mã khuyến mãi " + code.toUpperCase(Locale.ROOT), ipAddress);
        }
    }

    // =========================================================================
    // PHAN HE 9: NHAN SU & CHAM CONG
    // =========================================================================
    public List<Map<String, Object>> listEmployees() throws SQLException {
        String sql = "SELECT e.employee_id, e.emp_code, e.full_name, e.email, e.phone, e.department, e.position_title, "
                + "e.username, e.shift_name, e.base_salary, e.status, r.role_code, r.role_name, "
                + "(SELECT DATE_FORMAT(a.check_in_time, '%H:%i %d/%m') FROM attendance_logs a "
                + " WHERE a.employee_id = e.employee_id ORDER BY a.attendance_id DESC LIMIT 1) AS last_checkin "
                + "FROM employees e JOIN roles r ON e.role_id = r.role_id ORDER BY e.employee_id ASC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("employeeId", rs.getInt("employee_id"));
                m.put("empCode", rs.getString("emp_code"));
                m.put("fullName", rs.getString("full_name"));
                m.put("email", rs.getString("email"));
                m.put("phone", rs.getString("phone"));
                m.put("department", rs.getString("department"));
                m.put("positionTitle", rs.getString("position_title"));
                m.put("username", rs.getString("username"));
                m.put("shiftName", rs.getString("shift_name"));
                m.put("baseSalary", rs.getBigDecimal("base_salary"));
                m.put("status", rs.getString("status"));
                m.put("roleCode", rs.getString("role_code"));
                m.put("roleName", rs.getString("role_name"));
                m.put("lastCheckIn", rs.getString("last_checkin"));
                list.add(m);
            }
        }
        return list;
    }

    public void clockInEmployee(int employeeId, Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            String shift;
            String empName;
            try (PreparedStatement ps = conn.prepareStatement("SELECT full_name, shift_name FROM employees WHERE employee_id = ?")) {
                ps.setInt(1, employeeId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy nhân viên.");
                    empName = rs.getString("full_name");
                    shift = rs.getString("shift_name");
                }
            }
            try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO attendance_logs (employee_id, work_date, shift_name, check_in_time, attendance_status, note) "
                    + "VALUES (?, CURDATE(), ?, NOW(), 'ON_TIME', 'Chấm công trực tiếp trên PMS')")) {
                ps.setInt(1, employeeId);
                ps.setString(2, shift);
                ps.executeUpdate();
            }
            recordAudit(conn, actorId, actorLabel, "Nhân sự & Ca trực", "CLOCK_IN",
                    "Ghi nhận chấm công ca trực cho " + empName + " lúc " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm")), ipAddress);
        }
    }

    // =========================================================================
    // PHAN HE 10: KHO & VAT TU TIEU HAO
    // =========================================================================
    public List<Map<String, Object>> listInventory() throws SQLException {
        String sql = "SELECT item_id, item_code, item_name, category, unit, stock_qty, min_threshold, unit_cost, supplier_name "
                + "FROM inventory_items ORDER BY (stock_qty <= min_threshold) DESC, item_code ASC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("itemId", rs.getInt("item_id"));
                m.put("itemCode", rs.getString("item_code"));
                m.put("itemName", rs.getString("item_name"));
                m.put("category", rs.getString("category"));
                m.put("unit", rs.getString("unit"));
                m.put("stockQty", rs.getInt("stock_qty"));
                m.put("minThreshold", rs.getInt("min_threshold"));
                m.put("unitCost", rs.getBigDecimal("unit_cost"));
                m.put("supplierName", rs.getString("supplier_name"));
                list.add(m);
            }
        }
        return list;
    }

    public void adjustInventoryStock(int itemId, String txType, int quantity, String note,
                                     Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        if (quantity <= 0) throw new IllegalArgumentException("Số lượng phải lớn hơn 0.");
        try (Connection conn = DBConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                int current;
                String itemName;
                BigDecimal unitCost;
                try (PreparedStatement ps = conn.prepareStatement(
                        "SELECT item_name, stock_qty, unit_cost FROM inventory_items WHERE item_id = ? FOR UPDATE")) {
                    ps.setInt(1, itemId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) throw new IllegalArgumentException("Không tìm thấy vật tư.");
                        itemName = rs.getString("item_name");
                        current = rs.getInt("stock_qty");
                        unitCost = rs.getBigDecimal("unit_cost");
                    }
                }
                int nextQty = "IMPORT".equals(txType) ? current + quantity : Math.max(0, current - quantity);
                try (PreparedStatement up = conn.prepareStatement("UPDATE inventory_items SET stock_qty = ? WHERE item_id = ?");
                     PreparedStatement tx = conn.prepareStatement(
                             "INSERT INTO inventory_transactions (item_id, tx_type, quantity, unit_cost, reference_note, performed_by) "
                             + "VALUES (?, ?, ?, ?, ?, ?)")) {
                    up.setInt(1, nextQty);
                    up.setInt(2, itemId);
                    up.executeUpdate();
                    tx.setInt(1, itemId);
                    tx.setString(2, txType);
                    tx.setInt(3, quantity);
                    tx.setBigDecimal(4, unitCost);
                    tx.setString(5, note != null ? note : ("IMPORT".equals(txType) ? "Nhập kho bổ sung" : "Xuất kho vận hành"));
                    if (actorId != null) tx.setInt(6, actorId); else tx.setNull(6, Types.INTEGER);
                    tx.executeUpdate();
                }
                recordAudit(conn, actorId, actorLabel, "Kho vật tư", txType,
                        ("IMPORT".equals(txType) ? "Nhập " : "Xuất ") + quantity + " " + itemName + " (tồn mới: " + nextQty + ")", ipAddress);
                conn.commit();
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            }
        }
    }

    // =========================================================================
    // PHAN HE 11: BAO CAO THONG KE THUC TU MYSQL 8.0
    // =========================================================================
    public Map<String, Object> getAnalyticsReport() throws SQLException {
        Map<String, Object> rep = new LinkedHashMap<>();
        try (Connection conn = DBConnection.getConnection()) {
            // 1. Doanh thu phong & dich vu theo thang (tu invoices)
            List<Map<String, Object>> monthly = new ArrayList<>();
            String mSql = "SELECT DATE_FORMAT(issued_at, '%Y-%m') AS ym, "
                    + "COALESCE(SUM(room_charge_total), 0) AS room_rev, "
                    + "COALESCE(SUM(service_charge_total), 0) AS service_rev, "
                    + "COALESCE(SUM(final_payable), 0) AS paid_rev "
                    + "FROM invoices WHERE payment_status IN ('PAID', 'PARTIALLY_PAID') "
                    + "GROUP BY DATE_FORMAT(issued_at, '%Y-%m') ORDER BY ym ASC";
            try (PreparedStatement ps = conn.prepareStatement(mSql);
                 ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("month", rs.getString("ym"));
                    row.put("roomRevenue", rs.getBigDecimal("room_rev"));
                    row.put("serviceRevenue", rs.getBigDecimal("service_rev"));
                    row.put("totalRevenue", rs.getBigDecimal("paid_rev"));
                    monthly.add(row);
                }
            }
            rep.put("monthlyRevenue", monthly);

            // 2. Ty trong kenh dat phong (tu reservations)
            List<Map<String, Object>> channels = new ArrayList<>();
            String cSql = "SELECT booking_channel, COUNT(*) AS cnt FROM reservations "
                    + "WHERE booking_status <> 'CANCELLED' GROUP BY booking_channel ORDER BY cnt DESC";
            try (PreparedStatement ps = conn.prepareStatement(cSql);
                 ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("channel", rs.getString("booking_channel"));
                    row.put("count", rs.getInt("cnt"));
                    channels.add(row);
                }
            }
            rep.put("channels", channels);

            // 3. Cong no chua thu du
            List<Map<String, Object>> unpaid = new ArrayList<>();
            String uSql = "SELECT i.invoice_code, c.full_name, i.final_payable, i.payment_status, i.vat_company_name "
                    + "FROM invoices i JOIN reservations r ON i.reservation_id = r.reservation_id "
                    + "JOIN customers c ON r.customer_id = c.customer_id "
                    + "WHERE i.payment_status IN ('UNPAID', 'PARTIALLY_PAID') ORDER BY i.issued_at DESC";
            try (PreparedStatement ps = conn.prepareStatement(uSql);
                 ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("invoiceCode", rs.getString("invoice_code"));
                    row.put("customerName", rs.getString("full_name"));
                    row.put("company", rs.getString("vat_company_name"));
                    row.put("amount", rs.getBigDecimal("final_payable"));
                    row.put("status", rs.getString("payment_status"));
                    unpaid.add(row);
                }
            }
            rep.put("unpaidInvoices", unpaid);
        }
        return rep;
    }

    // =========================================================================
    // PHAN HE 12: QUAN TRI HE THONG & NHAT KY AUDIT
    // =========================================================================
    public List<Map<String, Object>> listRoles() throws SQLException {
        String sql = "SELECT role_id, role_code, role_name, permissions_json FROM roles ORDER BY role_id ASC";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("roleId", rs.getInt("role_id"));
                m.put("roleCode", rs.getString("role_code"));
                m.put("roleName", rs.getString("role_name"));
                m.put("permissionsJson", rs.getString("permissions_json"));
                list.add(m);
            }
        }
        return list;
    }

    public List<Map<String, Object>> listAuditLogs() throws SQLException {
        String sql = "SELECT log_id, actor_label, module_name, action_type, description, ip_address, created_at "
                + "FROM system_audit_logs ORDER BY log_id DESC LIMIT 60";
        List<Map<String, Object>> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("logId", rs.getLong("log_id"));
                m.put("actor", rs.getString("actor_label"));
                m.put("module", rs.getString("module_name"));
                m.put("actionType", rs.getString("action_type"));
                m.put("description", rs.getString("description"));
                m.put("ipAddress", rs.getString("ip_address"));
                m.put("createdAt", rs.getString("created_at"));
                list.add(m);
            }
        }
        return list;
    }

    public void updateSystemConfig(String key, String value, Integer actorId, String actorLabel, String ipAddress) throws SQLException {
        try (Connection conn = DBConnection.getConnection()) {
            try (PreparedStatement ps = conn.prepareStatement(
                    "UPDATE system_configs SET config_value = ? WHERE config_key = ?")) {
                ps.setString(1, value.trim());
                ps.setString(2, key.trim());
                ps.executeUpdate();
            }
            recordAudit(conn, actorId, actorLabel, "Quản trị hệ thống", "UPDATE_CONFIG",
                    "Cập nhật cấu hình " + key + " = " + value, ipAddress);
        }
    }
}
