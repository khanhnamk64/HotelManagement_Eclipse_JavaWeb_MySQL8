package model;

import java.util.List;
import java.util.Map;

/**
 * Mo hinh hien thi ho so thanh vien va lich su dat phong cua khach hang (/api/customer/bookings).
 */
public final class CustomerBookingsView {
    private final Map<String, Object> customer;
    private final List<Map<String, Object>> bookings;

    public CustomerBookingsView(Map<String, Object> customer, List<Map<String, Object>> bookings) {
        this.customer = customer;
        this.bookings = bookings;
    }

    public Map<String, Object> getCustomer() {
        return customer;
    }

    public List<Map<String, Object>> getBookings() {
        return bookings;
    }
}
