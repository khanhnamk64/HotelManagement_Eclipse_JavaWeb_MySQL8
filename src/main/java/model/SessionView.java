package model;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Mo hinh hien thi trang thai phien dang nhap va dieu huong sau dang nhap/dang ky.
 */
public final class SessionView {
    private final Boolean loggedIn;
    private final String accountType;
    private final String redirect;
    private final Map<String, Object> user;

    private SessionView(Boolean loggedIn, String accountType, String redirect, Map<String, Object> user) {
        this.loggedIn = loggedIn;
        this.accountType = accountType;
        this.redirect = redirect;
        this.user = user;
    }

    public static SessionView status(boolean loggedIn, String accountType, Map<String, Object> user) {
        return new SessionView(loggedIn, accountType, null, user);
    }

    public static SessionView authRedirect(String accountType, String redirect, Map<String, Object> user) {
        return new SessionView(null, accountType, redirect, user);
    }

    public Map<String, Object> toMap() {
        Map<String, Object> map = new LinkedHashMap<>();
        if (loggedIn != null) {
            map.put("loggedIn", loggedIn);
            map.put("accountType", accountType);
            map.put("user", user);
        } else {
            map.put("accountType", accountType);
            map.put("redirect", redirect);
            map.put("user", user);
        }
        return map;
    }
}
