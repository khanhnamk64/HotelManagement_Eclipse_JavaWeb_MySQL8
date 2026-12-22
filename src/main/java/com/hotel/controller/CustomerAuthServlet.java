package com.hotel.controller;

import com.google.gson.JsonObject;
import com.hotel.dao.HotelPMSDao;
import com.hotel.util.JsonUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Cong xac thuc & dang ky tai khoan Khach hang (dong thoi ho tro dang nhap chung voi Nhan vien).
 * Endpoints:
 *  - GET  /api/customer/me        : Tra ve phien dang nhap hien tai (CUSTOMER / STAFF / chua dang nhap)
 *  - GET  /api/customer/bookings  : Tra ve ho so thanh vien & lich su don dat phong cua khach dang dang nhap
 *  - POST /api/customer/register  : Dang ky tai khoan khach hang moi (gan ket truc tiep bang customers)
 *  - POST /api/customer/login     : Dang nhap chung (tu nhan dien tai khoan Nhan vien hoac Khach hang)
 *  - POST /api/customer/logout    : Dang xuat phien hien tai
 */
@WebServlet(urlPatterns = {"/api/customer/*"})
public class CustomerAuthServlet extends HttpServlet {
    private final HotelPMSDao dao = new HotelPMSDao();

    @Override
    @SuppressWarnings("unchecked")
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();
        try {
            if ("/me".equals(path) || path.isEmpty() || "/".equals(path)) {
                HttpSession session = req.getSession(false);
                Map<String, Object> data = new LinkedHashMap<>();
                if (session != null) {
                    Map<String, Object> cust = (Map<String, Object>) session.getAttribute("customerUser");
                    if (cust != null && cust.get("customerId") != null) {
                        Map<String, Object> fresh = dao.getCustomerAccountProfile((Integer) cust.get("customerId"));
                        if (fresh != null) {
                            session.setAttribute("customerUser", fresh);
                            data.put("loggedIn", true);
                            data.put("accountType", "CUSTOMER");
                            data.put("user", fresh);
                            JsonUtil.sendOk(resp, data);
                            return;
                        }
                    }
                    Map<String, Object> staff = (Map<String, Object>) session.getAttribute("pmsUser");
                    if (staff != null) {
                        data.put("loggedIn", true);
                        data.put("accountType", "STAFF");
                        data.put("user", staff);
                        JsonUtil.sendOk(resp, data);
                        return;
                    }
                }
                data.put("loggedIn", false);
                data.put("accountType", null);
                data.put("user", null);
                JsonUtil.sendOk(resp, data);
                return;
            }

            if ("/bookings".equals(path)) {
                HttpSession session = req.getSession(false);
                Map<String, Object> cust = session == null ? null : (Map<String, Object>) session.getAttribute("customerUser");
                if (cust == null || cust.get("customerId") == null) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Vui lòng đăng nhập tài khoản khách hàng để xem lịch sử đặt phòng.");
                    return;
                }
                int custId = (Integer) cust.get("customerId");
                Map<String, Object> fresh = dao.getCustomerAccountProfile(custId);
                if (fresh != null) {
                    session.setAttribute("customerUser", fresh);
                }
                List<Map<String, Object>> bookings = dao.listCustomerBookings(custId);
                Map<String, Object> data = new LinkedHashMap<>();
                data.put("customer", fresh != null ? fresh : cust);
                data.put("bookings", bookings);
                JsonUtil.sendOk(resp, data);
                return;
            }

            JsonUtil.sendError(resp, HttpServletResponse.SC_NOT_FOUND, "Endpoint không tồn tại.");
        } catch (Exception e) {
            JsonUtil.sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Lỗi máy chủ: " + e.getMessage());
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();

        if ("/register".equals(path)) {
            try {
                JsonObject body = JsonUtil.readBody(req);
                String fullName = JsonUtil.str(body, "fullName", "");
                String phone = JsonUtil.str(body, "phone", "");
                String email = JsonUtil.str(body, "email", "");
                String username = JsonUtil.str(body, "username", "");
                String password = JsonUtil.str(body, "password", "");
                String confirmPassword = JsonUtil.str(body, "confirmPassword", "");

                if (!confirmPassword.isEmpty() && !password.equals(confirmPassword)) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Mật khẩu nhập lại không khớp.");
                    return;
                }

                Map<String, Object> customer = dao.registerCustomerAccount(
                        fullName, phone, email, username, password, req.getRemoteAddr());
                HttpSession session = req.getSession(true);
                session.removeAttribute("pmsUser");
                session.setAttribute("customerUser", customer);

                Map<String, Object> payload = new LinkedHashMap<>();
                payload.put("accountType", "CUSTOMER");
                payload.put("redirect", "index.html");
                payload.put("user", customer);
                JsonUtil.sendMessage(resp, "Đăng ký tài khoản khách hàng thành công.", payload);
            } catch (IllegalArgumentException | IllegalStateException e) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
            } catch (Exception e) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Không thể đăng ký tài khoản: " + e.getMessage());
            }
            return;
        }

        if ("/login".equals(path)) {
            try {
                JsonObject body = JsonUtil.readBody(req);
                String identifier = JsonUtil.str(body, "username", "");
                if (identifier.isEmpty()) {
                    identifier = JsonUtil.str(body, "identifier", "");
                }
                String password = JsonUtil.str(body, "password", "");
                if (identifier.isEmpty() || password.isEmpty()) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.");
                    return;
                }

                // 1. Kiem tra tai khoan Nhan vien PMS
                Map<String, Object> staff = dao.authenticate(identifier, password);
                if (staff != null) {
                    HttpSession session = req.getSession(true);
                    session.removeAttribute("customerUser");
                    session.setAttribute("pmsUser", staff);
                    dao.recordAuditStandalone((Integer) staff.get("employeeId"),
                            staff.get("username") + " (" + staff.get("fullName") + ")",
                            "Đăng nhập", "LOGIN", "Đăng nhập hệ thống quản lý khách sạn thành công", req.getRemoteAddr());

                    Map<String, Object> payload = new LinkedHashMap<>();
                    payload.put("accountType", "STAFF");
                    payload.put("redirect", "pms.html");
                    payload.put("user", staff);
                    JsonUtil.sendMessage(resp, "Đăng nhập tài khoản nhân viên thành công.", payload);
                    return;
                }

                // 2. Kiem tra tai khoan Khach hang
                Map<String, Object> customer = dao.authenticateCustomer(identifier, password);
                if (customer != null) {
                    HttpSession session = req.getSession(true);
                    session.removeAttribute("pmsUser");
                    session.setAttribute("customerUser", customer);
                    dao.recordAuditStandalone(null,
                            "Khách hàng " + customer.get("username") + " (" + customer.get("fullName") + ")",
                            "Tài khoản khách hàng", "CUSTOMER_LOGIN", "Khách hàng đăng nhập cổng đặt phòng", req.getRemoteAddr());

                    Map<String, Object> payload = new LinkedHashMap<>();
                    payload.put("accountType", "CUSTOMER");
                    payload.put("redirect", "index.html");
                    payload.put("user", customer);
                    JsonUtil.sendMessage(resp, "Đăng nhập tài khoản khách hàng thành công.", payload);
                    return;
                }

                JsonUtil.sendError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Tên đăng nhập / số điện thoại hoặc mật khẩu không đúng.");
            } catch (Exception e) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Lỗi xác thực: " + e.getMessage());
            }
            return;
        }

        if ("/logout".equals(path)) {
            HttpSession session = req.getSession(false);
            if (session != null) {
                Map<String, Object> staff = (Map<String, Object>) session.getAttribute("pmsUser");
                if (staff != null) {
                    dao.recordAuditStandalone((Integer) staff.get("employeeId"),
                            staff.get("username") + " (" + staff.get("fullName") + ")",
                            "Đăng nhập", "LOGOUT", "Đăng xuất hệ thống quản lý", req.getRemoteAddr());
                }
                Map<String, Object> cust = (Map<String, Object>) session.getAttribute("customerUser");
                if (cust != null) {
                    dao.recordAuditStandalone(null,
                            "Khách hàng " + cust.get("username") + " (" + cust.get("fullName") + ")",
                            "Tài khoản khách hàng", "CUSTOMER_LOGOUT", "Khách hàng đăng xuất tài khoản", req.getRemoteAddr());
                }
                session.invalidate();
            }
            JsonUtil.sendMessage(resp, "Đã đăng xuất thành công.", null);
            return;
        }

        JsonUtil.sendError(resp, HttpServletResponse.SC_NOT_FOUND, "Endpoint không tồn tại.");
    }
}
