package model;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Mo hinh phan hoi JSON chuan tra ve giao dien hien thi (status, message, data).
 */
public final class ApiResponse {
    private final String status;
    private final String message;
    private final Object data;
    private final boolean includeData;

    private ApiResponse(String status, String message, Object data, boolean includeData) {
        this.status = status;
        this.message = message;
        this.data = data;
        this.includeData = includeData;
    }

    public static ApiResponse ok(Object data) {
        return new ApiResponse("success", null, data, true);
    }

    public static ApiResponse message(String message, Object data) {
        return new ApiResponse("success", message, data, data != null);
    }

    public static ApiResponse error(String message) {
        return new ApiResponse("error", message, null, false);
    }

    public Map<String, Object> toMap() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", status);
        if (message != null) {
            body.put("message", message);
        }
        if (includeData) {
            body.put("data", data);
        }
        return body;
    }
}
