package model;

import java.util.List;
import java.util.Map;

/**
 * Mo hinh du lieu hien thi trang chu cong khach hang (/api/public/overview).
 */
public final class HotelOverview {
    private final Map<String, String> configs;
    private final List<Map<String, Object>> roomTypes;
    private final List<Map<String, Object>> rooms;
    private final List<Map<String, Object>> services;

    public HotelOverview(Map<String, String> configs,
                         List<Map<String, Object>> roomTypes,
                         List<Map<String, Object>> rooms,
                         List<Map<String, Object>> services) {
        this.configs = configs;
        this.roomTypes = roomTypes;
        this.rooms = rooms;
        this.services = services;
    }

    public Map<String, String> getConfigs() {
        return configs;
    }

    public List<Map<String, Object>> getRoomTypes() {
        return roomTypes;
    }

    public List<Map<String, Object>> getRooms() {
        return rooms;
    }

    public List<Map<String, Object>> getServices() {
        return services;
    }
}
