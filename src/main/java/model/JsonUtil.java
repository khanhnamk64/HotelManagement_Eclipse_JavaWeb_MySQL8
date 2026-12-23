package model;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.BufferedReader;
import java.io.IOException;

public final class JsonUtil {
    private static final Gson GSON = new GsonBuilder().serializeNulls().create();

    private JsonUtil() {}

    public static Gson gson() {
        return GSON;
    }

    public static JsonObject readBody(HttpServletRequest req) throws IOException {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = req.getReader()) {
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
        }
        String raw = sb.toString().trim();
        if (raw.isEmpty()) {
            return new JsonObject();
        }
        return JsonParser.parseString(raw).getAsJsonObject();
    }

    public static String str(JsonObject obj, String key, String fallback) {
        if (obj == null || !obj.has(key) || obj.get(key).isJsonNull()) {
            return fallback;
        }
        return obj.get(key).getAsString().trim();
    }

    public static int numInt(JsonObject obj, String key, int fallback) {
        if (obj == null || !obj.has(key) || obj.get(key).isJsonNull()) {
            return fallback;
        }
        String v = obj.get(key).getAsString().trim();
        if (v.isEmpty()) {
            return fallback;
        }
        return Integer.parseInt(v);
    }

    public static Integer numIntNullable(JsonObject obj, String key) {
        if (obj == null || !obj.has(key) || obj.get(key).isJsonNull()) {
            return null;
        }
        String v = obj.get(key).getAsString().trim();
        if (v.isEmpty()) {
            return null;
        }
        return Integer.valueOf(v);
    }

    public static double numDouble(JsonObject obj, String key, double fallback) {
        if (obj == null || !obj.has(key) || obj.get(key).isJsonNull()) {
            return fallback;
        }
        String v = obj.get(key).getAsString().trim();
        if (v.isEmpty()) {
            return fallback;
        }
        return Double.parseDouble(v);
    }

    public static boolean bool(JsonObject obj, String key, boolean fallback) {
        if (obj == null || !obj.has(key) || obj.get(key).isJsonNull()) {
            return fallback;
        }
        return obj.get(key).getAsBoolean();
    }

    public static void sendOk(HttpServletResponse resp, Object data) throws IOException {
        writeResponse(resp, HttpServletResponse.SC_OK, ApiResponse.ok(data));
    }

    public static void sendMessage(HttpServletResponse resp, String message, Object data) throws IOException {
        writeResponse(resp, HttpServletResponse.SC_OK, ApiResponse.message(message, data));
    }

    public static void sendError(HttpServletResponse resp, int status, String message) throws IOException {
        writeResponse(resp, status, ApiResponse.error(message));
    }

    private static void writeResponse(HttpServletResponse resp, int status, ApiResponse payload) throws IOException {
        resp.setStatus(status);
        resp.setContentType("application/json;charset=UTF-8");
        resp.getWriter().write(GSON.toJson(payload.toMap()));
    }
}
