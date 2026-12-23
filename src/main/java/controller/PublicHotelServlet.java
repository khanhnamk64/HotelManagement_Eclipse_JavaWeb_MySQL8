package controller;

import com.google.gson.JsonObject;
import dal.HotelPMSDao;
import model.HotelOverview;
import model.JsonUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.MultipartConfig;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

@WebServlet(urlPatterns = {"/api/public/*"})
@MultipartConfig
public class PublicHotelServlet extends HttpServlet {
    private final HotelPMSDao dao = new HotelPMSDao();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();
        try {
            if ("/overview".equals(path) || path.isEmpty() || "/".equals(path)) {
                HotelOverview overview = new HotelOverview(
                        dao.getSystemConfigs(),
                        dao.listRoomTypes(),
                        dao.listRooms(),
                        dao.listServiceCatalog(),
                        dao.listFeedbacks(),
                        dao.getFeedbackSummary());
                JsonUtil.sendOk(resp, overview);
                return;
            }
            if ("/feedbacks".equals(path)) {
                Map<String, Object> payload = new LinkedHashMap<>();
                payload.put("summary", dao.getFeedbackSummary());
                payload.put("items", dao.listFeedbacks());
                JsonUtil.sendOk(resp, payload);
                return;
            }
            if ("/search-rooms".equals(path)) {
                String checkIn = req.getParameter("checkIn");
                String checkOut = req.getParameter("checkOut");
                String rt = req.getParameter("roomTypeId");
                String g = req.getParameter("guests");
                if (checkIn == null || checkOut == null || checkIn.isBlank() || checkOut.isBlank()) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Vui lòng chọn ngày nhận phòng và ngày trả phòng.");
                    return;
                }
                LocalDate today = LocalDate.now();
                if (LocalDate.parse(checkIn).isBefore(today)) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Ngày nhận phòng không được nhỏ hơn ngày hôm nay (" + today + ").");
                    return;
                }
                Integer roomTypeId = (rt != null && !rt.isBlank()) ? Integer.valueOf(rt) : null;
                int guests = (g != null && !g.isBlank()) ? Integer.parseInt(g) : 2;
                JsonUtil.sendOk(resp, dao.searchAvailableRooms(checkIn, checkOut, roomTypeId, guests));
                return;
            }
            if ("/booking-lookup".equals(path)) {
                String code = req.getParameter("code");
                String phone = req.getParameter("phone");
                if (code == null || code.isBlank() || phone == null || phone.isBlank()) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Nhập mã đặt phòng và số điện thoại để tra cứu.");
                    return;
                }
                Map<String, Object> found = dao.lookupBooking(code, phone);
                if (found == null) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_NOT_FOUND, "Không tìm thấy đơn đặt phòng khớp với mã và số điện thoại này.");
                    return;
                }
                JsonUtil.sendOk(resp, found);
                return;
            }
            JsonUtil.sendError(resp, HttpServletResponse.SC_NOT_FOUND, "Endpoint không tồn tại.");
        } catch (IllegalArgumentException | IllegalStateException e) {
            JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            JsonUtil.sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Lỗi máy chủ: " + e.getMessage());
        }
    }

    private String param(HttpServletRequest req, JsonObject body, String key, String fallback) {
        String p = req.getParameter(key);
        if (p != null && !p.isBlank()) {
            return p.trim();
        }
        return JsonUtil.str(body, key, fallback);
    }

    private int paramInt(HttpServletRequest req, JsonObject body, String key, int fallback) {
        String p = req.getParameter(key);
        if (p != null && !p.isBlank()) {
            return Integer.parseInt(p.trim());
        }
        return JsonUtil.numInt(body, key, fallback);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();
        if ("/book".equals(path)) {
            try {
                String ct = req.getContentType() == null ? "" : req.getContentType().toLowerCase();
                JsonObject body = ct.contains("application/json") ? JsonUtil.readBody(req) : new JsonObject();

                String fullName = param(req, body, "fullName", "");
                String phone = param(req, body, "phone", "");
                String email = param(req, body, "email", "");
                String idCard = param(req, body, "idCard", "");
                int roomTypeId = paramInt(req, body, "roomTypeId", 0);
                int roomIdRaw = paramInt(req, body, "roomId", 0);
                Integer requestedRoomId = roomIdRaw > 0 ? roomIdRaw : null;
                String checkIn = param(req, body, "checkIn", "");
                String checkOut = param(req, body, "checkOut", "");
                int adults = paramInt(req, body, "adults", 2);
                int children = paramInt(req, body, "children", 0);
                String notes = param(req, body, "specialRequests", "");

                if (fullName.isEmpty()) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Vui lòng nhập họ tên người đặt phòng.");
                    return;
                }
                if (phone.isEmpty()) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Vui lòng nhập số điện thoại liên hệ.");
                    return;
                }
                if ((requestedRoomId == null && roomTypeId <= 0) || checkIn.isEmpty() || checkOut.isEmpty()) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Vui lòng chọn phòng và ngày lưu trú hợp lệ.");
                    return;
                }

                Map<String, Object> result = dao.createPublicBooking(
                        fullName, phone, email, idCard, roomTypeId, requestedRoomId, checkIn, checkOut,
                        adults, children, notes, req.getRemoteAddr());
                JsonUtil.sendMessage(resp, "Yêu cầu đặt phòng đã được ghi nhận vào hệ thống.", result);
            } catch (IllegalArgumentException | IllegalStateException e) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
            } catch (Exception e) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Không thể tạo đơn đặt phòng: " + e.getMessage());
            }
            return;
        }
        if ("/booking-cancel".equals(path)) {
            try {
                String ct = req.getContentType() == null ? "" : req.getContentType().toLowerCase();
                JsonObject body = ct.contains("application/json") ? JsonUtil.readBody(req) : new JsonObject();
                String code = param(req, body, "code", "");
                String phone = param(req, body, "phone", "");
                String reason = param(req, body, "reason", "");
                if (code.isEmpty() || phone.isEmpty()) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Vui lòng cung cấp mã đặt phòng và số điện thoại.");
                    return;
                }
                Map<String, Object> updated = dao.cancelPublicBooking(code, phone, reason, req.getRemoteAddr());
                JsonUtil.sendMessage(resp, "Đã hủy đơn đặt phòng " + code.toUpperCase() + " miễn phí theo chính sách 48 giờ.", updated);
            } catch (IllegalArgumentException | IllegalStateException e) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
            } catch (Exception e) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Không thể hủy đơn đặt phòng: " + e.getMessage());
            }
            return;
        }
        if ("/feedback".equals(path)) {
            try {
                String ct = req.getContentType() == null ? "" : req.getContentType().toLowerCase();
                JsonObject body = ct.contains("application/json") ? JsonUtil.readBody(req) : new JsonObject();
                String fullName = param(req, body, "fullName", "");
                String phone = param(req, body, "phone", "");
                int rating = paramInt(req, body, "rating", 5);
                String comment = param(req, body, "comment", "");
                String specialRequest = param(req, body, "specialRequest", "");

                Map<String, Object> created = dao.createPublicFeedback(
                        fullName, phone, rating, comment, specialRequest, req.getRemoteAddr());
                JsonUtil.sendMessage(resp, "Cảm ơn bạn đã gửi đánh giá & phản hồi cho Khách sạn An Tràm!", created);
            } catch (IllegalArgumentException | IllegalStateException e) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
            } catch (Exception e) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Không thể lưu đánh giá: " + e.getMessage());
            }
            return;
        }
        JsonUtil.sendError(resp, HttpServletResponse.SC_NOT_FOUND, "Endpoint không tồn tại.");
    }
}
