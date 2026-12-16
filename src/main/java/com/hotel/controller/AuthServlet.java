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
import java.util.Map;

@WebServlet(urlPatterns = {"/api/pms/auth/*"})
public class AuthServlet extends HttpServlet {
    private final HotelPMSDao dao = new HotelPMSDao();

    @Override
    @SuppressWarnings("unchecked")
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getPathInfo();
        if ("/me".equals(path) || path == null || "/".equals(path)) {
            HttpSession session = req.getSession(false);
            Map<String, Object> user = session == null ? null : (Map<String, Object>) session.getAttribute("pmsUser");
            if (user == null) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Chưa đăng nhập.");
                return;
            }
            JsonUtil.sendOk(resp, user);
            return;
        }
        JsonUtil.sendError(resp, HttpServletResponse.SC_NOT_FOUND, "Endpoint không tồn tại.");
    }

    @Override
    @SuppressWarnings("unchecked")
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getPathInfo();
        if ("/login".equals(path)) {
            try {
                JsonObject body = JsonUtil.readBody(req);
                String username = JsonUtil.str(body, "username", "");
                String password = JsonUtil.str(body, "password", "");
                if (username.isEmpty() || password.isEmpty()) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.");
                    return;
                }
                Map<String, Object> user = dao.authenticate(username, password);
                if (user == null) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Tên đăng nhập hoặc mật khẩu không đúng.");
                    return;
                }
                HttpSession session = req.getSession(true);
                session.setAttribute("pmsUser", user);
                dao.recordAuditStandalone((Integer) user.get("employeeId"),
                        user.get("username") + " (" + user.get("fullName") + ")",
                        "Đăng nhập", "LOGIN", "Đăng nhập hệ thống PMS thành công", req.getRemoteAddr());
                JsonUtil.sendMessage(resp, "Đăng nhập thành công.", user);
            } catch (Exception e) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Lỗi xác thực: " + e.getMessage());
            }
            return;
        }

        if ("/logout".equals(path)) {
            HttpSession session = req.getSession(false);
            if (session != null) {
                Map<String, Object> user = (Map<String, Object>) session.getAttribute("pmsUser");
                if (user != null) {
                    dao.recordAuditStandalone((Integer) user.get("employeeId"),
                            user.get("username") + " (" + user.get("fullName") + ")",
                            "Đăng nhập", "LOGOUT", "Đăng xuất hệ thống PMS", req.getRemoteAddr());
                }
                session.invalidate();
            }
            JsonUtil.sendMessage(resp, "Đã đăng xuất.", null);
            return;
        }

        JsonUtil.sendError(resp, HttpServletResponse.SC_NOT_FOUND, "Endpoint không tồn tại.");
    }
}
