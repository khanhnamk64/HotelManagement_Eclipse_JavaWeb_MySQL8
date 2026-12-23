package dal;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

/**
 * Quan ly ket noi MySQL 8.0 CE (doc cau hinh tu src/main/java/dal/db.properties).
 */
public class DBConnection {
    private static final String DEFAULT_URL = "jdbc:mysql://localhost:3306/hotel_pms_db"
            + "?useSSL=false&allowPublicKeyRetrieval=true&useUnicode=true"
            + "&characterEncoding=UTF-8&serverTimezone=Asia/Ho_Chi_Minh";
    private static final String DEFAULT_USER = "root";
    private static final String DEFAULT_PASS = "123456";
    private static final String DEFAULT_DB_NAME = "hotel_pms_db";
    private static final String DEFAULT_MYSQLDUMP = "C:/Program Files/MySQL/MySQL Server 8.0/bin/mysqldump.exe";

    private static final Properties PROPS = new Properties();

    static {
        try (InputStream is = openConfigStream()) {
            if (is != null) {
                PROPS.load(new InputStreamReader(is, StandardCharsets.UTF_8));
            }
        } catch (IOException ignored) {
            // Su dung gia tri mac dinh khi khong doc duoc db.properties
        }
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
        } catch (ClassNotFoundException e) {
            throw new RuntimeException("Khong tim thay MySQL 8.0 JDBC Driver (mysql-connector-j-8.0.33.jar)!", e);
        }
    }

    private static InputStream openConfigStream() {
        InputStream is = DBConnection.class.getResourceAsStream("db.properties");
        return is != null ? is : DBConnection.class.getClassLoader().getResourceAsStream("db.properties");
    }

    public static String getJdbcUrl() {
        return PROPS.getProperty("db.url", DEFAULT_URL);
    }

    public static String getJdbcUser() {
        return PROPS.getProperty("db.user", DEFAULT_USER);
    }

    public static String getJdbcPass() {
        return PROPS.getProperty("db.password", DEFAULT_PASS);
    }

    public static String getDatabaseName() {
        return PROPS.getProperty("db.name", DEFAULT_DB_NAME);
    }

    public static String getMysqlDumpPath() {
        return PROPS.getProperty("db.mysqldump", DEFAULT_MYSQLDUMP);
    }

    public static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(getJdbcUrl(), getJdbcUser(), getJdbcPass());
    }
}
