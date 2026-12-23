package controller;

import model.JsonUtil;
import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.util.Map;

@WebFilter(urlPatterns = {"/api/pms/*", "/pms.html", "/admin.html", "/reception.html"})
public class AuthFilter implements Filter {

    @Override
    @SuppressWarnings("unchecked")
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse resp = (HttpServletResponse) response;

        String uri = req.getRequestURI();
        String ctx = req.getContextPath();
        String rel = uri.substring(ctx.length());

        // Cho phep cac endpoint dang nhap/dang xuat/kiem tra phien
        if (rel.startsWith("/api/pms/auth")) {
            chain.doFilter(request, response);
            return;
        }

        HttpSession session = req.getSession(false);
        Map<String, Object> user = session == null ? null : (Map<String, Object>) session.getAttribute("pmsUser");

        if (user == null) {
            if (rel.startsWith("/api/")) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
            } else {
                resp.sendRedirect(ctx + "/login.html");
            }
            return;
        }

        boolean isAdmin = "ADMIN".equalsIgnoreCase(String.valueOf(user.get("roleCode")));
        if ("/pms.html".equals(rel)) {
            resp.sendRedirect(ctx + (isAdmin ? "/admin.html" : "/reception.html"));
            return;
        }
        if ("/admin.html".equals(rel) && !isAdmin) {
            resp.sendRedirect(ctx + "/reception.html");
            return;
        }
        if ("/reception.html".equals(rel) && isAdmin) {
            resp.sendRedirect(ctx + "/admin.html");
            return;
        }

        chain.doFilter(request, response);
    }
}
