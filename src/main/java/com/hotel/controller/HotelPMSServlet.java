package com.hotel.controller;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.hotel.config.DBConnection;
import com.hotel.dao.HotelPMSDao;
import com.hotel.util.JsonUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.time.LocalDate;
import java.util.Map;

/**
 * Controller trung tam phuc vu 12 phan he Quan ly Khach san An Tram (Jakarta EE 10 / Tomcat 10.1).
 */
@WebServlet(urlPatterns = {"/dashboard", "/pms", "/api/pms/*"})
public class HotelPMSServlet extends HttpServlet {
    private final HotelPMSDao dao = new HotelPMSDao();

    @SuppressWarnings("unchecked")
    private Map<String, Object> currentUser(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        return session == null ? null : (Map<String, Object>) session.getAttribute("pmsUser");
    }

    private boolean hasModuleAccess(Map<String, Object> user, String moduleKey) {
        if (user == null) return false;
        String permStr = (String) user.get("permissionsJson");
        if (permStr == null) return false;
        JsonObject perm = JsonParser.parseString(permStr).getAsJsonObject();
        if (perm.has("all") && perm.get("all").getAsBoolean()) return true;
        return moduleKey == null || (perm.has(moduleKey) && perm.get(moduleKey).getAsBoolean());
    }

    private String actorLabel(Map<String, Object> user) {
        return user.get("username") + " (" + user.get("fullName") + ")";
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String servletPath = req.getServletPath();
        if ("/dashboard".equals(servletPath) || "/pms".equals(servletPath)) {
            resp.sendRedirect(req.getContextPath() + "/pms.html");
            return;
        }

        String path = req.getPathInfo() == null ? "" : req.getPathInfo();
        Map<String, Object> user = currentUser(req);

        try {
            if ("/state".equals(path) || path.isEmpty() || "/".equals(path)) {
                JsonUtil.sendOk(resp, dao.getFullPmsState());
                return;
            }
            if ("/kpi".equals(path)) {
                JsonUtil.sendOk(resp, dao.getKpiMetrics());
                return;
            }
            if ("/search-rooms".equals(path)) {
                String checkIn = req.getParameter("checkIn");
                String checkOut = req.getParameter("checkOut");
                String rt = req.getParameter("roomTypeId");
                String g = req.getParameter("guests");
                Integer roomTypeId = (rt != null && !rt.isBlank()) ? Integer.valueOf(rt) : null;
                int guests = (g != null && !g.isBlank()) ? Integer.parseInt(g) : 2;
                JsonUtil.sendOk(resp, dao.searchAvailableRooms(checkIn, checkOut, roomTypeId, guests));
                return;
            }
            if ("/backup".equals(path)) {
                if (!hasModuleAccess(user, "admin")) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Chỉ Quản trị viên mới có quyền sao lưu CSDL.");
                    return;
                }
                streamRealSqlBackup(req, resp, user);
                return;
            }
            JsonUtil.sendError(resp, HttpServletResponse.SC_NOT_FOUND, "API không tồn tại: " + path);
        } catch (IllegalArgumentException | IllegalStateException e) {
            JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            JsonUtil.sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Lỗi xử lý: " + e.getMessage());
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();
        Map<String, Object> user = currentUser(req);
        Integer actorId = (Integer) user.get("employeeId");
        String actor = actorLabel(user);
        String ip = req.getRemoteAddr();

        try {
            JsonObject body = JsonUtil.readBody(req);
            switch (path) {
                case "/reservations/create": {
                    if (!hasModuleAccess(user, "reservation")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Vai trò hiện tại không có quyền tạo đặt phòng.");
                        return;
                    }
                    Map<String, Object> created = dao.createPmsReservation(
                            JsonUtil.numInt(body, "customerId", 0),
                            JsonUtil.numInt(body, "roomTypeId", 0),
                            JsonUtil.numIntNullable(body, "roomId"),
                            JsonUtil.str(body, "channel", "DIRECT"),
                            JsonUtil.bool(body, "isGroup", false),
                            JsonUtil.str(body, "groupName", ""),
                            JsonUtil.str(body, "checkIn", ""),
                            JsonUtil.str(body, "checkOut", ""),
                            JsonUtil.numInt(body, "adults", 2),
                            JsonUtil.numInt(body, "children", 0),
                            JsonUtil.numDouble(body, "deposit", 0),
                            JsonUtil.str(body, "promoCode", ""),
                            JsonUtil.str(body, "specialRequests", ""),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã tạo đơn đặt phòng " + created.get("bookingCode"), created);
                    return;
                }
                case "/reservations/cancel": {
                    if (!hasModuleAccess(user, "reservation")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền hủy đặt phòng.");
                        return;
                    }
                    dao.cancelReservation(JsonUtil.numInt(body, "reservationId", 0), actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã hủy đơn đặt phòng.", null);
                    return;
                }
                case "/frontdesk/checkin": {
                    if (!hasModuleAccess(user, "frontdesk")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền nhận phòng (Check-in).");
                        return;
                    }
                    dao.processCheckIn(
                            JsonUtil.numInt(body, "reservationId", 0),
                            JsonUtil.numInt(body, "roomId", 0),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Nhận phòng (Check-in) thành công.", null);
                    return;
                }
                case "/frontdesk/checkout": {
                    if (!hasModuleAccess(user, "frontdesk") && !hasModuleAccess(user, "billing")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền trả phòng / lập hóa đơn.");
                        return;
                    }
                    Map<String, Object> inv = dao.processCheckOut(
                            JsonUtil.numInt(body, "reservationId", 0),
                            JsonUtil.str(body, "paymentMethod", "BANK_TRANSFER"),
                            JsonUtil.numDouble(body, "discount", 0),
                            JsonUtil.str(body, "vatCompany", ""),
                            JsonUtil.str(body, "vatTaxCode", ""),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Trả phòng & lập hóa đơn " + inv.get("invoiceCode") + " thành công.", inv);
                    return;
                }
                case "/frontdesk/change-room": {
                    if (!hasModuleAccess(user, "frontdesk")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền đổi phòng.");
                        return;
                    }
                    dao.changeRoom(
                            JsonUtil.numInt(body, "reservationId", 0),
                            JsonUtil.numInt(body, "newRoomId", 0),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đổi phòng thành công.", null);
                    return;
                }
                case "/frontdesk/extend": {
                    if (!hasModuleAccess(user, "frontdesk")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền gia hạn lưu trú.");
                        return;
                    }
                    dao.extendStay(
                            JsonUtil.numInt(body, "reservationId", 0),
                            JsonUtil.str(body, "newCheckOut", ""),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Gia hạn ngày trả phòng thành công.", null);
                    return;
                }
                case "/frontdesk/stay-guests/add": {
                    if (!hasModuleAccess(user, "frontdesk")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền thêm khách ở cùng.");
                        return;
                    }
                    dao.addStayGuest(
                            JsonUtil.numInt(body, "reservationId", 0),
                            JsonUtil.str(body, "fullName", ""),
                            JsonUtil.str(body, "idCard", ""),
                            JsonUtil.str(body, "nationality", "Việt Nam"),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã ghi nhận khách lưu trú đi cùng.", null);
                    return;
                }
                case "/rooms/status": {
                    if (!hasModuleAccess(user, "rooms") && !hasModuleAccess(user, "housekeeping")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền cập nhật trạng thái phòng.");
                        return;
                    }
                    dao.updateRoomStatus(
                            JsonUtil.numInt(body, "roomId", 0),
                            JsonUtil.str(body, "roomStatus", "AVAILABLE"),
                            JsonUtil.str(body, "cleanStatus", "INSPECTED"),
                            JsonUtil.str(body, "notes", ""),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã cập nhật trạng thái phòng.", null);
                    return;
                }
                case "/housekeeping/create": {
                    if (!hasModuleAccess(user, "housekeeping")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền giao việc buồng phòng.");
                        return;
                    }
                    dao.createHousekeepingTask(
                            JsonUtil.numInt(body, "roomId", 0),
                            JsonUtil.numInt(body, "assignedTo", 5),
                            JsonUtil.str(body, "taskType", "CHECKOUT_CLEAN"),
                            JsonUtil.str(body, "priority", "NORMAL"),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã tạo phiếu phân công buồng phòng.", null);
                    return;
                }
                case "/housekeeping/update": {
                    if (!hasModuleAccess(user, "housekeeping")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền cập nhật buồng phòng.");
                        return;
                    }
                    dao.updateHousekeepingTask(
                            JsonUtil.numInt(body, "taskId", 0),
                            JsonUtil.str(body, "taskStatus", "COMPLETED"),
                            JsonUtil.str(body, "minibarConsumed", "Không sử dụng"),
                            JsonUtil.numDouble(body, "minibarCharge", 0),
                            JsonUtil.str(body, "lostAndFound", "Không có"),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã cập nhật tiến độ buồng phòng.", null);
                    return;
                }
                case "/customers/create": {
                    if (!hasModuleAccess(user, "crm") && !hasModuleAccess(user, "reservation")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền thêm khách hàng.");
                        return;
                    }
                    dao.createCustomer(
                            JsonUtil.str(body, "fullName", ""),
                            JsonUtil.str(body, "idCard", ""),
                            JsonUtil.str(body, "nationality", "Việt Nam"),
                            JsonUtil.str(body, "phone", ""),
                            JsonUtil.str(body, "email", ""),
                            JsonUtil.str(body, "tier", "STANDARD"),
                            JsonUtil.str(body, "preferences", ""),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã thêm hồ sơ khách hàng mới.", null);
                    return;
                }
                case "/services/add": {
                    if (!hasModuleAccess(user, "services") && !hasModuleAccess(user, "frontdesk")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền ghi nhận dịch vụ.");
                        return;
                    }
                    dao.addReservationService(
                            JsonUtil.numInt(body, "reservationId", 0),
                            JsonUtil.numInt(body, "serviceId", 0),
                            JsonUtil.numInt(body, "quantity", 1),
                            JsonUtil.str(body, "note", ""),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã ghi nhận dịch vụ vào hóa đơn phòng.", null);
                    return;
                }
                case "/invoices/pay": {
                    if (!hasModuleAccess(user, "billing")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền xác nhận thanh toán hóa đơn.");
                        return;
                    }
                    dao.markInvoicePaid(
                            JsonUtil.numInt(body, "invoiceId", 0),
                            JsonUtil.str(body, "paymentMethod", "BANK_TRANSFER"),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã xác nhận thanh toán đủ hóa đơn.", null);
                    return;
                }
                case "/pricing/seasonal/create": {
                    if (!hasModuleAccess(user, "pricing")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền cấu hình giá theo mùa.");
                        return;
                    }
                    dao.createSeasonalPricing(
                            JsonUtil.str(body, "seasonName", ""),
                            JsonUtil.str(body, "seasonType", "SEASONAL"),
                            JsonUtil.str(body, "startDate", ""),
                            JsonUtil.str(body, "endDate", ""),
                            JsonUtil.numDouble(body, "multiplier", 1.2),
                            JsonUtil.numDouble(body, "surcharge", 0),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã lưu chính sách giá theo mùa.", null);
                    return;
                }
                case "/pricing/promotions/create": {
                    if (!hasModuleAccess(user, "pricing")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền tạo mã khuyến mãi.");
                        return;
                    }
                    dao.createPromotion(
                            JsonUtil.str(body, "promoCode", ""),
                            JsonUtil.str(body, "promoName", ""),
                            JsonUtil.str(body, "promoType", "PERCENT"),
                            JsonUtil.numDouble(body, "discountValue", 10),
                            JsonUtil.numDouble(body, "minOrderValue", 0),
                            JsonUtil.str(body, "validFrom", ""),
                            JsonUtil.str(body, "validTo", ""),
                            JsonUtil.numInt(body, "usageLimit", 50),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã tạo mã khuyến mãi mới.", null);
                    return;
                }
                case "/hr/clockin": {
                    if (!hasModuleAccess(user, "hr") && !hasModuleAccess(user, "admin")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền chấm công nhân sự.");
                        return;
                    }
                    dao.clockInEmployee(JsonUtil.numInt(body, "employeeId", 0), actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã ghi nhận chấm công ca trực.", null);
                    return;
                }
                case "/inventory/adjust": {
                    if (!hasModuleAccess(user, "inventory")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Không có quyền xuất/nhập kho.");
                        return;
                    }
                    dao.adjustInventoryStock(
                            JsonUtil.numInt(body, "itemId", 0),
                            JsonUtil.str(body, "txType", "IMPORT"),
                            JsonUtil.numInt(body, "quantity", 10),
                            JsonUtil.str(body, "note", ""),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã cập nhật tồn kho vật tư.", null);
                    return;
                }
                case "/admin/config": {
                    if (!hasModuleAccess(user, "admin")) {
                        JsonUtil.sendError(resp, HttpServletResponse.SC_FORBIDDEN, "Chỉ Quản trị viên được sửa cấu hình hệ thống.");
                        return;
                    }
                    dao.updateSystemConfig(
                            JsonUtil.str(body, "configKey", ""),
                            JsonUtil.str(body, "configValue", ""),
                            actorId, actor, ip);
                    JsonUtil.sendMessage(resp, "Đã cập nhật cấu hình hệ thống.", null);
                    return;
                }
                default:
                    JsonUtil.sendError(resp, HttpServletResponse.SC_NOT_FOUND, "API không tồn tại: " + path);
            }
        } catch (IllegalArgumentException | IllegalStateException e) {
            JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            JsonUtil.sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Lỗi hệ thống: " + e.getMessage());
        }
    }

    private String resolveMysqlDumpExecutable() {
        String configured = DBConnection.getMysqlDumpPath();
        String[] candidates = {
                configured,
                "C:/Program Files/MySQL/MySQL Server 8.0/bin/mysqldump.exe",
                "C:/Program Files/MySQL/MySQL Server 8.4/bin/mysqldump.exe",
                "D:/Program Files/MySQL/MySQL Server 8.0/bin/mysqldump.exe",
                "D:/Program Files/MySQL/MySQL Server 8.4/bin/mysqldump.exe",
                "C:/xampp/mysql/bin/mysqldump.exe",
                "/opt/homebrew/bin/mysqldump",
                "/usr/local/mysql/bin/mysqldump",
                "/usr/bin/mysqldump"
        };
        for (String c : candidates) {
            if (c != null && !c.isBlank() && new File(c).isFile()) {
                return new File(c).getAbsolutePath();
            }
        }
        return "mysqldump";
    }

    private void streamRealSqlBackup(HttpServletRequest req, HttpServletResponse resp, Map<String, Object> user) throws IOException {
        String dumpCmd = resolveMysqlDumpExecutable();
        String fileName = "hotel_pms_db_backup_" + LocalDate.now() + ".sql";
        ProcessBuilder pb = new ProcessBuilder(
                dumpCmd,
                "-u" + DBConnection.getJdbcUser(),
                "-p" + DBConnection.getJdbcPass(),
                "--default-character-set=utf8mb4",
                "--routines",
                "--triggers",
                DBConnection.getDatabaseName()
        );
        Process proc;
        try {
            proc = pb.start();
        } catch (IOException e) {
            JsonUtil.sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Không tìm thấy mysqldump. Hãy cập nhật db.mysqldump trong src/main/resources/db.properties.");
            return;
        }
        resp.setContentType("application/sql;charset=UTF-8");
        resp.setHeader("Content-Disposition", "attachment; filename=\"" + fileName + "\"");
        try (InputStream in = proc.getInputStream(); OutputStream out = resp.getOutputStream()) {
            byte[] buf = new byte[8192];
            int len;
            while ((len = in.read(buf)) != -1) {
                out.write(buf, 0, len);
            }
            out.flush();
        }
        dao.recordAuditStandalone((Integer) user.get("employeeId"), actorLabel(user),
                "Quản trị hệ thống", "BACKUP_SQL", "Tải bản sao lưu thật " + fileName + " từ MySQL 8.0", req.getRemoteAddr());
    }
}
