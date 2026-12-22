-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: hotel_pms_db
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `hotel_pms_db`
--

/*!40000 DROP DATABASE IF EXISTS `hotel_pms_db`*/;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `hotel_pms_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `hotel_pms_db`;

--
-- Table structure for table `attendance_logs`
--

DROP TABLE IF EXISTS `attendance_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attendance_logs` (
  `attendance_id` int NOT NULL AUTO_INCREMENT,
  `employee_id` int NOT NULL,
  `work_date` date NOT NULL,
  `shift_name` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `check_in_time` datetime DEFAULT NULL,
  `check_out_time` datetime DEFAULT NULL,
  `attendance_status` enum('ON_TIME','LATE','ABSENT','OVERTIME') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'ON_TIME',
  `note` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`attendance_id`),
  KEY `idx_attendance_emp_date` (`employee_id`,`work_date`),
  CONSTRAINT `attendance_logs_ibfk_1` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`employee_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendance_logs`
--

LOCK TABLES `attendance_logs` WRITE;
/*!40000 ALTER TABLE `attendance_logs` DISABLE KEYS */;
INSERT INTO `attendance_logs` VALUES (1,1,'2026-12-11','Hành chính','2026-12-11 07:54:00',NULL,'ON_TIME','Trực điều hành sáng'),(2,2,'2026-12-11','Hành chính','2026-12-11 07:58:00',NULL,'ON_TIME','Kiểm tra công suất phòng'),(3,3,'2026-12-11','Ca Sáng (06:00-14:00)','2026-12-11 05:55:00','2026-12-11 14:05:00','ON_TIME','Bàn giao ca đầy đủ'),(4,4,'2026-12-11','Ca Chiều (14:00-22:00)','2026-12-11 13:56:00',NULL,'ON_TIME','Đang trực quầy lễ tân'),(5,5,'2026-12-11','Ca Sáng (06:00-14:00)','2026-12-11 06:02:00','2026-12-11 14:10:00','ON_TIME','Kiểm phòng tầng 1-4'),(6,6,'2026-12-11','Hành chính','2026-12-11 07:57:00',NULL,'ON_TIME','Đối soát hóa đơn tháng 12');
/*!40000 ALTER TABLE `attendance_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customer_accounts`
--

DROP TABLE IF EXISTS `customer_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customer_accounts` (
  `account_id` int NOT NULL AUTO_INCREMENT,
  `customer_id` int NOT NULL,
  `username` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('ACTIVE','LOCKED') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'ACTIVE',
  `last_login_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`account_id`),
  UNIQUE KEY `customer_id` (`customer_id`),
  UNIQUE KEY `username` (`username`),
  CONSTRAINT `customer_accounts_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customer_accounts`
--

LOCK TABLES `customer_accounts` WRITE;
/*!40000 ALTER TABLE `customer_accounts` DISABLE KEYS */;
INSERT INTO `customer_accounts` VALUES (1,1,'khach01','8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92','ACTIVE',NULL,'2026-12-22 22:25:39'),(2,2,'khach02','8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92','ACTIVE',NULL,'2026-12-22 22:25:39');
/*!40000 ALTER TABLE `customer_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customer_feedbacks`
--

DROP TABLE IF EXISTS `customer_feedbacks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customer_feedbacks` (
  `feedback_id` int NOT NULL AUTO_INCREMENT,
  `customer_id` int NOT NULL,
  `rating` int DEFAULT NULL,
  `channel` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Trực tiếp',
  `comment` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `special_request` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('PENDING','RESOLVED') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'RESOLVED',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`feedback_id`),
  KEY `customer_id` (`customer_id`),
  CONSTRAINT `customer_feedbacks_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`),
  CONSTRAINT `customer_feedbacks_chk_1` CHECK ((`rating` between 1 and 5))
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customer_feedbacks`
--

LOCK TABLES `customer_feedbacks` WRITE;
/*!40000 ALTER TABLE `customer_feedbacks` DISABLE KEYS */;
INSERT INTO `customer_feedbacks` VALUES (1,1,5,'Trực tiếp','Phòng 301 thoáng, hai phòng ngủ tách biệt rất tiện cho gia đình có trẻ nhỏ.','Giữ lại 2 gối mềm cho lần lưu trú sau','RESOLVED','2026-12-16 09:55:30'),(2,2,5,'Website','Bữa sáng tầng 1 có mỳ Quảng và cà phê phin ngon, lễ tân hỗ trợ nhận phòng nhanh.','Phòng yên tĩnh','RESOLVED','2026-12-16 09:55:30'),(3,3,4,'Booking.com','Clean sea-view room, airport transfer arrived on time.','Late checkout 13:00 if available','PENDING','2026-12-16 09:55:30');
/*!40000 ALTER TABLE `customer_feedbacks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customers` (
  `customer_id` int NOT NULL AUTO_INCREMENT,
  `cust_code` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_card_passport` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `nationality` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Việt Nam',
  `phone` varchar(25) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `membership_tier` enum('STANDARD','SILVER','GOLD','VIP_DIAMOND') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'STANDARD',
  `loyalty_points` int DEFAULT '0',
  `total_stays` int DEFAULT '0',
  `total_spent` decimal(15,2) DEFAULT '0.00',
  `special_preferences` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`customer_id`),
  UNIQUE KEY `cust_code` (`cust_code`),
  UNIQUE KEY `id_card_passport` (`id_card_passport`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES (1,'KH001','Phạm Nhật Minh','001089012345','Việt Nam','0909123456','minh.pn@techcorp.example','VIP_DIAMOND',4850,9,68500000.00,'Phòng tầng cao, gối mềm, nhận phòng sau 14:00','2026-12-16 09:55:30'),(2,'KH002','Lê Hoàng Lan Anh','079194005678','Việt Nam','0918234567','lananh.le@mail.example','GOLD',2150,5,29400000.00,'Phòng không hút thuốc, gần thang máy','2026-12-16 09:55:30'),(3,'KH003','David Alexander Miller','P98234112','United Kingdom','0901982341','david.miller@mail.example','SILVER',980,2,14800000.00,'Bữa sáng kiểu Âu, cà phê đen không đường','2026-12-16 09:55:30'),(4,'KH004','Công ty Du lịch Sông Thu (Đoàn MICE)','0401234567','Việt Nam','02363822898','booking@songthu.example','VIP_DIAMOND',6200,14,142000000.00,'Check-in nhanh theo danh sách đoàn, xuất hóa đơn VAT 8%','2026-12-16 09:55:30'),(5,'KH005','Nguyễn Trương Bảo Ngọc','040198009876','Việt Nam','0983456789','baongoc.nt@mail.example','STANDARD',320,1,4500000.00,'Cần thêm nôi trẻ em','2026-12-16 09:55:30'),(6,'KH006','Trần Đức Thắng','048091003344','Việt Nam','0935118822','thang.td@mail.example','SILVER',1120,3,18900000.00,'Hóa đơn VAT về công ty xây dựng','2026-12-16 09:55:30'),(7,'KH007','nn','WEB-086555','Việt Nam','086555',NULL,'STANDARD',0,0,0.00,NULL,'2026-12-16 10:23:36'),(8,'KH008','nam hoàng','WEB-0984421071','Việt Nam','0984421071',NULL,'STANDARD',0,0,0.00,NULL,'2026-12-16 10:23:56'),(9,'KH009','dnwifd','WEB-00888888','Việt Nam','00888888',NULL,'STANDARD',0,0,0.00,NULL,'2026-12-16 10:24:46'),(10,'KH010','ưfw','WEB-1111111','Việt Nam','1111111',NULL,'STANDARD',0,0,0.00,NULL,'2026-12-16 10:25:15');
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `employees`
--

DROP TABLE IF EXISTS `employees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `employees` (
  `employee_id` int NOT NULL AUTO_INCREMENT,
  `emp_code` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `department` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `position_title` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role_id` int NOT NULL,
  `username` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `shift_name` enum('Ca Sáng (06:00-14:00)','Ca Chiều (14:00-22:00)','Ca Đêm (22:00-06:00)','Hành chính') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Ca Sáng (06:00-14:00)',
  `base_salary` decimal(15,2) DEFAULT '9000000.00',
  `status` enum('ACTIVE','ON_LEAVE','INACTIVE') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'ACTIVE',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`employee_id`),
  UNIQUE KEY `emp_code` (`emp_code`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `email` (`email`),
  KEY `role_id` (`role_id`),
  CONSTRAINT `employees_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employees`
--

LOCK TABLES `employees` WRITE;
/*!40000 ALTER TABLE `employees` DISABLE KEYS */;
INSERT INTO `employees` VALUES (1,'NV001','Nguyễn Minh Hoàng','hoang.nm@antramhotel.example','0905112233','Ban Giám đốc','Giám đốc vận hành',1,'admin','240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9','Hành chính',26000000.00,'ACTIVE','2026-12-16 09:55:30'),(2,'NV002','Võ Thanh Lâm','lam.vt@antramhotel.example','0905223344','Quản lý khách sạn','Quản lý khối lưu trú',2,'quanly01','2d16797d627b8acdb0ecdd3028102f52b87a73edaed769070fbdc6019f6c8710','Hành chính',19500000.00,'ACTIVE','2026-12-16 09:55:30'),(3,'NV003','Trần Thị Mai Hương','huong.ttm@antramhotel.example','0912334455','Bộ phận Lễ tân','Trưởng ca Lễ tân',3,'letan01','c5983678539c3f4fadcbd93f59570758f18698a4807b78ed63708f12f199b465','Ca Sáng (06:00-14:00)',11500000.00,'ACTIVE','2026-12-16 09:55:30'),(4,'NV004','Lê Quốc Bảo','bao.lq@antramhotel.example','0988776655','Bộ phận Lễ tân','Nhân viên Lễ tân',3,'letan02','c5983678539c3f4fadcbd93f59570758f18698a4807b78ed63708f12f199b465','Ca Chiều (14:00-22:00)',9500000.00,'ACTIVE','2026-12-16 09:55:30'),(5,'NV005','Phạm Thị Thu Thủy','thuy.ptt@antramhotel.example','0933445566','Bộ phận Buồng phòng','Giám sát Buồng phòng',4,'buongphong01','de7d0aaf7de26ce1c9016cffabdf374603d97695cc3d0af302b6be549dcb9de8','Ca Sáng (06:00-14:00)',10000000.00,'ACTIVE','2026-12-16 09:55:30'),(6,'NV006','Đặng Văn Khoa','khoa.dv@antramhotel.example','0977665544','Bộ phận Kế toán','Kế toán trưởng',5,'ketoan01','a4025e53e9f32be7e23c58269074981f6f05766ef933c8ee642d0e1706ee5ac0','Hành chính',16500000.00,'ACTIVE','2026-12-16 09:55:30');
/*!40000 ALTER TABLE `employees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `housekeeping_tasks`
--

DROP TABLE IF EXISTS `housekeeping_tasks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `housekeeping_tasks` (
  `task_id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `assigned_to` int NOT NULL,
  `task_type` enum('DAILY_CLEAN','CHECKOUT_CLEAN','DEEP_CLEAN','MAINTENANCE_CHECK') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'CHECKOUT_CLEAN',
  `priority` enum('NORMAL','HIGH','URGENT') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'NORMAL',
  `task_status` enum('PENDING','IN_PROGRESS','COMPLETED','INSPECTED') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'PENDING',
  `minibar_consumed` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Không sử dụng',
  `minibar_charge` decimal(15,2) DEFAULT '0.00',
  `lost_and_found_item` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `scheduled_time` datetime DEFAULT CURRENT_TIMESTAMP,
  `completed_at` datetime DEFAULT NULL,
  PRIMARY KEY (`task_id`),
  KEY `room_id` (`room_id`),
  KEY `assigned_to` (`assigned_to`),
  CONSTRAINT `housekeeping_tasks_ibfk_1` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`room_id`),
  CONSTRAINT `housekeeping_tasks_ibfk_2` FOREIGN KEY (`assigned_to`) REFERENCES `employees` (`employee_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `housekeeping_tasks`
--

LOCK TABLES `housekeeping_tasks` WRITE;
/*!40000 ALTER TABLE `housekeeping_tasks` DISABLE KEYS */;
INSERT INTO `housekeeping_tasks` VALUES (1,3,5,'CHECKOUT_CLEAN','URGENT','IN_PROGRESS','2 nước khoáng, 1 hạt điều rang',85000.00,'Không có','2026-12-16 09:55:30',NULL),(2,9,5,'DAILY_CLEAN','HIGH','COMPLETED','1 nước suối, 2 lon nước ngọt',65000.00,'Không có','2026-12-16 09:55:30',NULL),(3,8,5,'MAINTENANCE_CHECK','NORMAL','PENDING','Không sử dụng',0.00,'Sạc dự phòng màu đen đã bàn giao quầy lễ tân','2026-12-16 09:55:30',NULL);
/*!40000 ALTER TABLE `housekeeping_tasks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_items`
--

DROP TABLE IF EXISTS `inventory_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_items` (
  `item_id` int NOT NULL AUTO_INCREMENT,
  `item_code` varchar(25) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `item_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` enum('AMENITIES','FOOD_BEVERAGE','LINEN','CLEANING_SUPPLY','MINIBAR') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `stock_qty` int NOT NULL DEFAULT '0',
  `min_threshold` int NOT NULL DEFAULT '20',
  `unit_cost` decimal(15,2) NOT NULL DEFAULT '0.00',
  `supplier_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`item_id`),
  UNIQUE KEY `item_code` (`item_code`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_items`
--

LOCK TABLES `inventory_items` WRITE;
/*!40000 ALTER TABLE `inventory_items` DISABLE KEYS */;
INSERT INTO `inventory_items` VALUES (1,'VT-001','Bộ đồ dùng cá nhân tre (bàn chải, lược, dao cạo)','AMENITIES','Bộ',380,100,18500.00,'Vật tư Khách sạn Miền Trung','2026-12-16 09:55:30'),(2,'VT-002','Khăn tắm cotton trắng 70x140cm','LINEN','Chiếc',145,50,145000.00,'Dệt may Hòa Thọ','2026-12-16 09:55:30'),(3,'VT-003','Nước khoáng đóng chai 500ml (Minibar)','MINIBAR','Chai',32,80,6500.00,'Nhà phân phối Hải Châu','2026-12-16 09:55:30'),(4,'VT-004','Cà phê rang mộc Arabica & Robusta','FOOD_BEVERAGE','Kg',11,20,320000.00,'Rang xay Sơn Trà','2026-12-16 09:55:30'),(5,'VT-005','Dung dịch khử khuẩn buồng phòng','CLEANING_SUPPLY','Can 5L',7,15,285000.00,'Hóa chất Vệ sinh ĐN','2026-12-16 09:55:30');
/*!40000 ALTER TABLE `inventory_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_transactions`
--

DROP TABLE IF EXISTS `inventory_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_transactions` (
  `tx_id` int NOT NULL AUTO_INCREMENT,
  `item_id` int NOT NULL,
  `tx_type` enum('IMPORT','EXPORT','ADJUSTMENT') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int NOT NULL,
  `unit_cost` decimal(15,2) DEFAULT '0.00',
  `reference_note` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `performed_by` int DEFAULT NULL,
  `tx_date` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`tx_id`),
  KEY `item_id` (`item_id`),
  KEY `performed_by` (`performed_by`),
  CONSTRAINT `inventory_transactions_ibfk_1` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`item_id`),
  CONSTRAINT `inventory_transactions_ibfk_2` FOREIGN KEY (`performed_by`) REFERENCES `employees` (`employee_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_transactions`
--

LOCK TABLES `inventory_transactions` WRITE;
/*!40000 ALTER TABLE `inventory_transactions` DISABLE KEYS */;
INSERT INTO `inventory_transactions` VALUES (1,1,'IMPORT',200,18500.00,'Nhập kho định kỳ đầu tháng 12',5,'2026-12-16 09:55:30'),(2,3,'EXPORT',48,6500.00,'Bổ sung minibar tầng 1-4',5,'2026-12-16 09:55:30'),(3,4,'EXPORT',6,320000.00,'Xuất cho quầy ăn sáng tầng 1',5,'2026-12-16 09:55:30');
/*!40000 ALTER TABLE `inventory_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invoices`
--

DROP TABLE IF EXISTS `invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoices` (
  `invoice_id` int NOT NULL AUTO_INCREMENT,
  `invoice_code` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `reservation_id` int NOT NULL,
  `room_charge_total` decimal(15,2) NOT NULL,
  `service_charge_total` decimal(15,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `deposit_deducted` decimal(15,2) NOT NULL DEFAULT '0.00',
  `vat_percent` decimal(5,2) NOT NULL DEFAULT '8.00',
  `vat_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `final_payable` decimal(15,2) NOT NULL,
  `payment_method` enum('CASH','CREDIT_CARD','BANK_TRANSFER','MIXED','OTA_PREPAID') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'BANK_TRANSFER',
  `payment_status` enum('UNPAID','PARTIALLY_PAID','PAID','REFUNDED') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'PAID',
  `vat_company_name` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `vat_tax_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `issued_by` int DEFAULT NULL,
  `issued_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`invoice_id`),
  UNIQUE KEY `invoice_code` (`invoice_code`),
  KEY `reservation_id` (`reservation_id`),
  KEY `issued_by` (`issued_by`),
  KEY `idx_invoices_issued` (`issued_at`,`payment_status`),
  CONSTRAINT `invoices_ibfk_1` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`reservation_id`),
  CONSTRAINT `invoices_ibfk_2` FOREIGN KEY (`issued_by`) REFERENCES `employees` (`employee_id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invoices`
--

LOCK TABLES `invoices` WRITE;
/*!40000 ALTER TABLE `invoices` DISABLE KEYS */;
INSERT INTO `invoices` VALUES (1,'HD-VAT-202608-001',1,13800000.00,700000.00,2760000.00,4000000.00,8.00,939200.00,12679200.00,'BANK_TRANSFER','PAID',NULL,NULL,6,'2026-08-15 11:35:00'),(2,'HD-VAT-202609-001',2,7400000.00,1320000.00,740000.00,3000000.00,8.00,638400.00,8618400.00,'BANK_TRANSFER','PAID','Công ty TNHH Du lịch Sông Thu','0401234567',6,'2026-09-12 11:45:00'),(3,'HD-VAT-202610-001',3,12800000.00,1360000.00,300000.00,3200000.00,8.00,1108800.00,14968800.00,'CREDIT_CARD','PAID','Công ty Xây dựng Bách Khoa ĐN','0400988776',6,'2026-10-20 11:25:00'),(4,'HD-VAT-202611-001',4,7400000.00,1100000.00,0.00,1850000.00,8.00,680000.00,9180000.00,'CREDIT_CARD','PAID',NULL,NULL,6,'2026-11-14 11:20:00'),(5,'HD-VAT-202611-002',5,12800000.00,2640000.00,1280000.00,5000000.00,8.00,1132800.00,15292800.00,'BANK_TRANSFER','PAID','Công ty TNHH Du lịch Sông Thu','0401234567',6,'2026-11-24 11:55:00'),(6,'HD-VAT-202612-001',10,2550000.00,220000.00,0.00,850000.00,8.00,221600.00,2991600.00,'CREDIT_CARD','PAID',NULL,NULL,6,'2026-12-11 10:15:00'),(7,'HD-VAT-202612-002',6,12800000.00,1780000.00,2560000.00,3000000.00,8.00,961600.00,12981600.00,'BANK_TRANSFER','PARTIALLY_PAID','Công ty CP Công nghệ TechCorp','0108992233',6,'2026-12-11 11:00:00');
/*!40000 ALTER TABLE `invoices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `promotions`
--

DROP TABLE IF EXISTS `promotions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `promotions` (
  `promo_id` int NOT NULL AUTO_INCREMENT,
  `promo_code` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `promo_name` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `promo_type` enum('PERCENT','FIXED_AMOUNT','COMBO_PACKAGE') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'PERCENT',
  `discount_value` decimal(15,2) NOT NULL,
  `min_order_value` decimal(15,2) DEFAULT '0.00',
  `valid_from` date NOT NULL,
  `valid_to` date NOT NULL,
  `usage_limit` int DEFAULT '100',
  `used_count` int DEFAULT '0',
  `status` enum('ACTIVE','EXPIRED','PAUSED') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'ACTIVE',
  PRIMARY KEY (`promo_id`),
  UNIQUE KEY `promo_code` (`promo_code`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `promotions`
--

LOCK TABLES `promotions` WRITE;
/*!40000 ALTER TABLE `promotions` DISABLE KEYS */;
INSERT INTO `promotions` VALUES (1,'VIP20','Ưu đãi khách thân thiết hạng VIP (-20%)','PERCENT',20.00,3000000.00,'2026-01-01','2026-12-31',100,18,'ACTIVE'),(2,'MICE10','Chiết khấu đoàn công tác & hội thảo (-10%)','PERCENT',10.00,4000000.00,'2026-01-01','2026-12-31',60,11,'ACTIVE'),(3,'BIENHE300','Giảm trực tiếp 300.000 ₫ cho đơn đặt trên website','FIXED_AMOUNT',300000.00,2000000.00,'2026-05-01','2026-12-31',80,24,'ACTIVE');
/*!40000 ALTER TABLE `promotions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reservation_services`
--

DROP TABLE IF EXISTS `reservation_services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reservation_services` (
  `res_service_id` int NOT NULL AUTO_INCREMENT,
  `reservation_id` int NOT NULL,
  `service_id` int NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `unit_price` decimal(15,2) NOT NULL,
  `total_amount` decimal(15,2) GENERATED ALWAYS AS ((`quantity` * `unit_price`)) STORED,
  `used_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `note` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`res_service_id`),
  KEY `reservation_id` (`reservation_id`),
  KEY `service_id` (`service_id`),
  CONSTRAINT `reservation_services_ibfk_1` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`reservation_id`) ON DELETE CASCADE,
  CONSTRAINT `reservation_services_ibfk_2` FOREIGN KEY (`service_id`) REFERENCES `service_catalog` (`service_id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reservation_services`
--

LOCK TABLES `reservation_services` WRITE;
/*!40000 ALTER TABLE `reservation_services` DISABLE KEYS */;
INSERT INTO `reservation_services` (`res_service_id`, `reservation_id`, `service_id`, `quantity`, `unit_price`, `used_at`, `note`) VALUES (1,1,5,2,350000.00,'2026-12-16 09:55:30','Đưa đón 2 chiều sân bay Đà Nẵng'),(2,2,1,6,220000.00,'2026-12-16 09:55:30','Bữa sáng đoàn tháng 9'),(3,3,2,2,680000.00,'2026-12-16 09:55:30','Set hải sản tối tại phòng 302'),(4,4,4,2,550000.00,'2026-12-16 09:55:30','Spa thảo dược 90 phút'),(5,5,1,12,220000.00,'2026-12-16 09:55:30','Bữa sáng đoàn hội thảo'),(6,6,4,2,550000.00,'2026-12-16 09:55:30','2 suất massage thảo dược phòng 301'),(7,6,2,1,680000.00,'2026-12-16 09:55:30','Ăn tối tại phòng 301'),(8,7,5,1,350000.00,'2026-12-16 09:55:30','Đón sân bay chuyến VN164'),(9,8,1,6,220000.00,'2026-12-16 09:55:30','Bữa sáng đoàn Sông Thu'),(10,10,3,2,110000.00,'2026-12-16 09:55:30','Giặt ủi 2kg quần áo phòng 101');
/*!40000 ALTER TABLE `reservation_services` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reservations`
--

DROP TABLE IF EXISTS `reservations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reservations` (
  `reservation_id` int NOT NULL AUTO_INCREMENT,
  `booking_code` varchar(25) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_id` int NOT NULL,
  `room_type_id` int NOT NULL,
  `room_id` int DEFAULT NULL,
  `booking_channel` enum('DIRECT','PHONE','WEBSITE','BOOKING_COM','AGODA','TRAVELOKA','EXPEDIA') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'DIRECT',
  `is_group_booking` tinyint(1) DEFAULT '0',
  `group_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `check_in_date` date NOT NULL,
  `check_out_date` date NOT NULL,
  `actual_check_in` datetime DEFAULT NULL,
  `actual_check_out` datetime DEFAULT NULL,
  `num_adults` int DEFAULT '2',
  `num_children` int DEFAULT '0',
  `room_rate_per_night` decimal(15,2) NOT NULL,
  `deposit_amount` decimal(15,2) DEFAULT '0.00',
  `cancellation_policy` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',
  `promo_code` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `booking_status` enum('CONFIRMED','CHECKED_IN','CHECKED_OUT','CANCELLED','NO_SHOW') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'CONFIRMED',
  `special_requests` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_by` int DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`reservation_id`),
  UNIQUE KEY `booking_code` (`booking_code`),
  KEY `customer_id` (`customer_id`),
  KEY `room_type_id` (`room_type_id`),
  KEY `created_by` (`created_by`),
  KEY `idx_res_dates_status` (`booking_status`,`check_in_date`,`check_out_date`),
  KEY `idx_res_room` (`room_id`,`booking_status`),
  CONSTRAINT `reservations_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`),
  CONSTRAINT `reservations_ibfk_2` FOREIGN KEY (`room_type_id`) REFERENCES `room_types` (`room_type_id`),
  CONSTRAINT `reservations_ibfk_3` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`room_id`),
  CONSTRAINT `reservations_ibfk_4` FOREIGN KEY (`created_by`) REFERENCES `employees` (`employee_id`),
  CONSTRAINT `reservations_chk_1` CHECK ((`check_out_date` > `check_in_date`))
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reservations`
--

LOCK TABLES `reservations` WRITE;
/*!40000 ALTER TABLE `reservations` DISABLE KEYS */;
INSERT INTO `reservations` VALUES (1,'BK-202608-001',1,5,11,'DIRECT',0,NULL,'2026-08-12','2026-08-15','2026-08-12 14:05:00','2026-08-15 11:30:00',3,1,4600000.00,4000000.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc','VIP20','CHECKED_OUT','Đón sân bay chiều đến',3,'2026-12-16 09:55:30'),(2,'BK-202609-001',4,3,6,'PHONE',1,'Đoàn khảo sát Sông Thu T9','2026-09-08','2026-09-12','2026-09-08 14:15:00','2026-09-12 11:40:00',3,0,1850000.00,3000000.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc','MICE10','CHECKED_OUT','Xuất hóa đơn VAT công ty',3,'2026-12-16 09:55:30'),(3,'BK-202610-001',6,4,10,'WEBSITE',0,NULL,'2026-10-16','2026-10-20','2026-10-16 14:00:00','2026-10-20 11:20:00',4,1,3200000.00,3200000.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc','BIENHE300','CHECKED_OUT','Cần hóa đơn VAT',4,'2026-12-16 09:55:30'),(4,'BK-202611-001',2,3,7,'BOOKING_COM',0,NULL,'2026-11-10','2026-11-14','2026-11-10 14:30:00','2026-11-14 11:15:00',2,1,1850000.00,1850000.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',NULL,'CHECKED_OUT','Phòng hướng biển tầng 2',3,'2026-12-16 09:55:30'),(5,'BK-202611-002',4,4,9,'DIRECT',1,'Hội thảo Y khoa Miền Trung','2026-11-20','2026-11-24','2026-11-20 13:50:00','2026-11-24 11:50:00',4,0,3200000.00,5000000.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc','MICE10','CHECKED_OUT','Phục vụ bữa sáng sớm 06:30',3,'2026-12-16 09:55:30'),(6,'BK-202612-001',1,4,9,'DIRECT',0,NULL,'2026-12-09','2026-12-13','2026-12-09 14:10:00',NULL,2,2,3200000.00,3000000.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc','VIP20','CHECKED_IN','Chuẩn bị thêm 2 gối mềm',3,'2026-12-16 09:55:30'),(7,'BK-202612-002',3,3,6,'BOOKING_COM',0,NULL,'2026-12-10','2026-12-12','2026-12-10 15:00:00',NULL,2,0,1850000.00,1850000.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',NULL,'CHECKED_IN','Xe đón sân bay chuyến VN164',3,'2026-12-16 09:55:30'),(8,'BK-202612-003',4,2,5,'PHONE',1,'Đoàn Hội thảo Sông Thu T12','2026-12-10','2026-12-13','2026-12-10 13:45:00',NULL,3,0,1250000.00,2000000.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc','MICE10','CHECKED_IN','Xuất hóa đơn GTGT 8%',3,'2026-12-16 09:55:30'),(9,'BK-202612-004',2,3,7,'AGODA',0,NULL,'2026-12-12','2026-12-15',NULL,NULL,2,1,1850000.00,1500000.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',NULL,'CONFIRMED','Nhận phòng muộn lúc 18:00',4,'2026-12-16 09:55:30'),(10,'BK-202612-005',5,1,1,'TRAVELOKA',0,NULL,'2026-12-09','2026-12-12','2026-12-09 14:00:00',NULL,2,1,850000.00,850000.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',NULL,'CHECKED_IN','Phòng yên tĩnh',4,'2026-12-16 09:55:30'),(11,'BK-202612-006',6,4,12,'WEBSITE',0,NULL,'2026-12-12','2026-12-16',NULL,NULL,4,0,3200000.00,3200000.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc','BIENHE300','CONFIRMED','Cần xuất hóa đơn VAT công ty',4,'2026-12-16 09:55:30'),(12,'BK-202612-012',7,1,1,'WEBSITE',0,NULL,'2026-12-15','2026-12-17',NULL,NULL,2,0,850000.00,0.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',NULL,'CONFIRMED','',NULL,'2026-12-16 10:23:36'),(13,'BK-202612-013',8,1,2,'WEBSITE',0,NULL,'2026-12-15','2026-12-17',NULL,NULL,2,0,850000.00,0.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',NULL,'CONFIRMED','',NULL,'2026-12-16 10:23:56'),(14,'BK-202612-014',9,2,3,'WEBSITE',0,NULL,'2026-12-15','2026-12-17',NULL,NULL,2,0,1250000.00,0.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',NULL,'CONFIRMED','',NULL,'2026-12-16 10:24:46'),(15,'BK-202612-015',10,4,2,'WEBSITE',0,NULL,'2026-12-15','2026-12-17','2026-12-16 10:26:39',NULL,2,0,3200000.00,0.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',NULL,'CHECKED_IN','',NULL,'2026-12-16 10:25:15');
/*!40000 ALTER TABLE `reservations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `role_id` int NOT NULL AUTO_INCREMENT,
  `role_code` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `role_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `permissions_json` json NOT NULL,
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `role_code` (`role_code`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'ADMIN','Quản trị hệ thống','{\"all\": true}'),(2,'MANAGER','Quản lý khách sạn','{\"hr\": true, \"crm\": true, \"rooms\": true, \"billing\": true, \"pricing\": true, \"reports\": true, \"services\": true, \"frontdesk\": true, \"inventory\": true, \"reservation\": true, \"housekeeping\": true}'),(3,'RECEPTIONIST','Lễ tân (Front Desk)','{\"crm\": true, \"rooms\": true, \"billing\": true, \"services\": true, \"frontdesk\": true, \"reservation\": true}'),(4,'HOUSEKEEPING','Buồng phòng','{\"rooms\": true, \"inventory\": true, \"housekeeping\": true}'),(5,'ACCOUNTANT','Kế toán','{\"billing\": true, \"pricing\": true, \"reports\": true, \"inventory\": true}');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `room_types`
--

DROP TABLE IF EXISTS `room_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `room_types` (
  `room_type_id` int NOT NULL AUTO_INCREMENT,
  `type_code` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `type_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `bed_config` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '1 giường đôi',
  `base_price` decimal(15,2) NOT NULL,
  `weekend_price` decimal(15,2) NOT NULL,
  `max_adults` int NOT NULL DEFAULT '2',
  `max_children` int NOT NULL DEFAULT '1',
  `area_m2` int DEFAULT '28',
  `amenities` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `image_url` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cancellation_policy` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',
  PRIMARY KEY (`room_type_id`),
  UNIQUE KEY `type_code` (`type_code`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `room_types`
--

LOCK TABLES `room_types` WRITE;
/*!40000 ALTER TABLE `room_types` DISABLE KEYS */;
INSERT INTO `room_types` VALUES (1,'STD','Standard Phố','1 giường đôi hoặc 2 giường đơn',850000.00,1050000.00,2,1,26,'Wifi tốc độ cao, TV 43 inch, điều hòa, ấm đun nước, tủ lạnh mini','Phòng gọn gàng ở tầng 1, cửa sổ thoáng nhìn ra đường nội bộ yên tĩnh, phù hợp khách công tác ngắn ngày.','assets/img/photo-m61856012-960.jpg','Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc'),(2,'SUP','Superior Ban Công','1 giường lớn Queen',1250000.00,1450000.00,2,2,32,'Ban công hướng phố Sơn Trà, TV 50 inch, vòi sen đứng, két sắt, bàn làm việc','Có ban công mở đón gió biển buổi sớm, ánh sáng tự nhiên và bàn làm việc rộng cạnh cửa sổ.','assets/img/photo-m61880133-960.jpg','Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc'),(3,'DLX','Deluxe Hướng Biển','1 giường King và ghế sofa',1850000.00,2150000.00,3,2,42,'Cửa kính nhìn ra biển Mỹ Khê, bồn tắm nằm, máy pha cà phê phin & espresso, minibar','Không gian mở tầng 2 hướng thẳng bãi biển Mỹ Khê, bồn tắm riêng và góc ngồi đọc sách.','assets/img/photo-f187101691-960.jpg','Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc'),(4,'SUT','Suite Gia Đình','2 phòng ngủ tách biệt',3200000.00,3750000.00,4,2,64,'2 phòng ngủ riêng, phòng khách nhỏ, bàn ăn 4 chỗ, 2 phòng tắm, minibar đầy đủ','Thiết kế cho gia đình hoặc nhóm công tác 4 người, tách riêng khu sinh hoạt chung và phòng ngủ.','assets/img/photo-m61847874-960.jpg','Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc'),(5,'TER','Suite Sân Hiên Tầng 4','1 giường King và 1 giường phụ',4600000.00,5400000.00,4,2,78,'Sân hiên riêng tầng 4 nhìn ra bán đảo Sơn Trà, bồn tắm nằm, bàn ăn ngoài trời, ăn sáng miễn phí','Căn phòng rộng nhất tầng 4 với khoảng sân hiên riêng nhiều nắng gió và tầm nhìn thoáng ra biển.','assets/img/photo-f201703820-1280.jpg','Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc');
/*!40000 ALTER TABLE `room_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rooms`
--

DROP TABLE IF EXISTS `rooms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rooms` (
  `room_id` int NOT NULL AUTO_INCREMENT,
  `room_number` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `floor_number` int NOT NULL,
  `room_type_id` int NOT NULL,
  `room_status` enum('AVAILABLE','OCCUPIED','CLEANING','MAINTENANCE','RESERVED') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'AVAILABLE',
  `clean_status` enum('CLEAN','DIRTY','INSPECTED') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'CLEAN',
  `notes` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`room_id`),
  UNIQUE KEY `room_number` (`room_number`),
  KEY `room_type_id` (`room_type_id`),
  KEY `idx_rooms_status` (`room_status`,`room_type_id`),
  CONSTRAINT `rooms_ibfk_1` FOREIGN KEY (`room_type_id`) REFERENCES `room_types` (`room_type_id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rooms`
--

LOCK TABLES `rooms` WRITE;
/*!40000 ALTER TABLE `rooms` DISABLE KEYS */;
INSERT INTO `rooms` VALUES (1,'101',1,1,'OCCUPIED','CLEAN','Khách lưu trú từ 09/12'),(2,'102',1,1,'OCCUPIED','CLEAN','Đã kiểm phòng sáng nay'),(3,'103',1,2,'CLEANING','DIRTY','Khách vừa trả phòng lúc 11:15'),(4,'104',1,2,'AVAILABLE','INSPECTED','Sẵn sàng đón khách'),(5,'201',2,2,'OCCUPIED','CLEAN','Đoàn công tác Hội thảo Đà Nẵng'),(6,'202',2,3,'OCCUPIED','CLEAN','Khách đặt qua Booking.com'),(7,'203',2,3,'RESERVED','INSPECTED','Giữ phòng nhận chiều 12/12'),(8,'204',2,3,'MAINTENANCE','DIRTY','Bảo dưỡng điều hòa định kỳ'),(9,'301',3,4,'OCCUPIED','CLEAN','Gia đình khách lưu trú 4 đêm'),(10,'302',3,4,'AVAILABLE','INSPECTED','Phòng tầng 3 sẵn sàng'),(11,'401',4,5,'AVAILABLE','INSPECTED','Suite sân hiên tầng 4'),(12,'402',4,4,'RESERVED','INSPECTED','Đặt qua Agoda - Check-in 12/12');
/*!40000 ALTER TABLE `rooms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `seasonal_pricing`
--

DROP TABLE IF EXISTS `seasonal_pricing`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `seasonal_pricing` (
  `season_id` int NOT NULL AUTO_INCREMENT,
  `season_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `season_type` enum('SEASONAL','HOLIDAY','WEEKEND') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'SEASONAL',
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `multiplier` decimal(5,2) NOT NULL DEFAULT '1.20',
  `surcharge_amount` decimal(15,2) DEFAULT '0.00',
  `is_active` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`season_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `seasonal_pricing`
--

LOCK TABLES `seasonal_pricing` WRITE;
/*!40000 ALTER TABLE `seasonal_pricing` DISABLE KEYS */;
INSERT INTO `seasonal_pricing` VALUES (1,'Mùa cao điểm biển Đà Nẵng (Tháng 6 - Tháng 8)','SEASONAL','2026-06-01','2026-08-31',1.25,0.00,1),(2,'Phụ thu Cuối tuần (Thứ 6 - Thứ 7)','WEEKEND','2026-01-01','2026-12-31',1.15,150000.00,1),(3,'Lễ Giáng Sinh & Năm Mới','HOLIDAY','2026-12-23','2027-01-03',1.30,250000.00,1);
/*!40000 ALTER TABLE `seasonal_pricing` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_catalog`
--

DROP TABLE IF EXISTS `service_catalog`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_catalog` (
  `service_id` int NOT NULL AUTO_INCREMENT,
  `service_code` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` enum('RESTAURANT','LAUNDRY','SPA','AIRPORT_TRANSFER','TOUR','MINIBAR') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit_name` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Lần',
  `unit_price` decimal(15,2) NOT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`service_id`),
  UNIQUE KEY `service_code` (`service_code`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_catalog`
--

LOCK TABLES `service_catalog` WRITE;
/*!40000 ALTER TABLE `service_catalog` DISABLE KEYS */;
INSERT INTO `service_catalog` VALUES (1,'DV-RES01','Bữa sáng tự chọn tại tầng 1','RESTAURANT','Suất',220000.00,1),(2,'DV-RES02','Set hải sản phục vụ tại phòng','RESTAURANT','Set',680000.00,1),(3,'DV-LAU01','Giặt ủi nhanh lấy trong 4 giờ','LAUNDRY','Kg',110000.00,1),(4,'DV-SPA01','Trị liệu massage thảo dược 90 phút','SPA','Suất',550000.00,1),(5,'DV-AIR01','Xe 7 chỗ đưa đón sân bay Đà Nẵng','AIRPORT_TRANSFER','Chuyến',350000.00,1),(6,'DV-TOUR01','Tour bán đảo Sơn Trà nửa ngày','TOUR','Khách',650000.00,1);
/*!40000 ALTER TABLE `service_catalog` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stay_guests`
--

DROP TABLE IF EXISTS `stay_guests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stay_guests` (
  `stay_guest_id` int NOT NULL AUTO_INCREMENT,
  `reservation_id` int NOT NULL,
  `full_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_card_passport` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `birth_year` int DEFAULT NULL,
  `nationality` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Việt Nam',
  `room_number` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_primary_guest` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`stay_guest_id`),
  KEY `reservation_id` (`reservation_id`),
  CONSTRAINT `stay_guests_ibfk_1` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`reservation_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stay_guests`
--

LOCK TABLES `stay_guests` WRITE;
/*!40000 ALTER TABLE `stay_guests` DISABLE KEYS */;
INSERT INTO `stay_guests` VALUES (1,6,'Phạm Nhật Minh','001089012345',1989,'Việt Nam','301',1),(2,6,'Vũ Ngọc Minh Châu','001192004567',1992,'Việt Nam','301',0),(3,7,'David Alexander Miller','P98234112',1984,'United Kingdom','202',1),(4,8,'Trần Quốc Tuấn','048085001122',1985,'Việt Nam','201',1),(5,10,'Nguyễn Trương Bảo Ngọc','040198009876',1998,'Việt Nam','101',1),(6,15,'ưfw','WEB-1111111',NULL,'Việt Nam','102',1);
/*!40000 ALTER TABLE `stay_guests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `system_audit_logs`
--

DROP TABLE IF EXISTS `system_audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `system_audit_logs` (
  `log_id` bigint NOT NULL AUTO_INCREMENT,
  `employee_id` int DEFAULT NULL,
  `actor_label` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `module_name` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `action_type` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `ip_address` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT '127.0.0.1',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`log_id`),
  KEY `employee_id` (`employee_id`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `system_audit_logs_ibfk_1` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`employee_id`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `system_audit_logs`
--

LOCK TABLES `system_audit_logs` WRITE;
/*!40000 ALTER TABLE `system_audit_logs` DISABLE KEYS */;
INSERT INTO `system_audit_logs` VALUES (1,3,'letan01 (Trần Thị Mai Hương)','Quản lý lễ tân','CHECK_IN','Nhận phòng đoàn BK-202612-003 vào phòng 201','127.0.0.1','2026-12-16 09:55:30'),(2,6,'ketoan01 (Đặng Văn Khoa)','Thanh toán & VAT','ISSUE_INVOICE','Lập hóa đơn GTGT HD-VAT-202612-001 (2.991.600 ₫)','127.0.0.1','2026-12-16 09:55:30'),(3,5,'buongphong01 (Phạm Thị Thu Thủy)','Buồng phòng','ASSIGN_CLEANING','Phân công dọn trả phòng 103 sau khi khách check-out','127.0.0.1','2026-12-16 09:55:30'),(4,1,'admin (Nguyễn Minh Hoàng)','Quản trị hệ thống','INIT_DB','Khởi tạo dữ liệu vận hành Khách sạn An Tràm trên MySQL 8.0 CE','127.0.0.1','2026-12-16 09:55:30'),(5,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGIN','Đăng nhập hệ thống PMS thành công','0:0:0:0:0:0:0:1','2026-12-16 10:20:36'),(6,2,'quanly01 (Võ Thanh Lâm)','Đăng nhập','LOGIN','Đăng nhập hệ thống PMS thành công','0:0:0:0:0:0:0:1','2026-12-16 10:20:43'),(7,3,'letan01 (Trần Thị Mai Hương)','Đăng nhập','LOGIN','Đăng nhập hệ thống PMS thành công','0:0:0:0:0:0:0:1','2026-12-16 10:20:49'),(8,3,'letan01 (Trần Thị Mai Hương)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-16 10:21:15'),(9,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGIN','Đăng nhập hệ thống PMS thành công','0:0:0:0:0:0:0:1','2026-12-16 10:22:20'),(10,NULL,'Khách đặt qua Website (nn)','Đặt phòng trực tuyến','WEB_BOOKING','Đơn BK-202612-012 — Standard Phố (phòng 101), 2026-12-15 đến 2026-12-17','0:0:0:0:0:0:0:1','2026-12-16 10:23:36'),(11,NULL,'Khách đặt qua Website (nam hoàng)','Đặt phòng trực tuyến','WEB_BOOKING','Đơn BK-202612-013 — Standard Phố (phòng 102), 2026-12-15 đến 2026-12-17','0:0:0:0:0:0:0:1','2026-12-16 10:23:56'),(12,NULL,'Khách đặt qua Website (dnwifd)','Đặt phòng trực tuyến','WEB_BOOKING','Đơn BK-202612-014 — Superior Ban Công (phòng 103), 2026-12-15 đến 2026-12-17','0:0:0:0:0:0:0:1','2026-12-16 10:24:46'),(13,NULL,'Khách đặt qua Website (ưfw)','Đặt phòng trực tuyến','WEB_BOOKING','Đơn BK-202612-015 — Suite Gia Đình (phòng 301), 2026-12-15 đến 2026-12-17','0:0:0:0:0:0:0:1','2026-12-16 10:25:15'),(14,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-16 10:25:46'),(15,3,'letan01 (Trần Thị Mai Hương)','Đăng nhập','LOGIN','Đăng nhập hệ thống PMS thành công','0:0:0:0:0:0:0:1','2026-12-16 10:25:57'),(16,3,'letan01 (Trần Thị Mai Hương)','Quản lý lễ tân','CHECK_IN','Nhận phòng 102 cho đơn BK-202612-015','0:0:0:0:0:0:0:1','2026-12-16 10:26:39'),(17,2,'quanly01 (Võ Thanh Lâm)','Đăng nhập','LOGIN','Đăng nhập hệ thống PMS thành công','0:0:0:0:0:0:0:1','2026-12-22 20:49:29'),(18,2,'quanly01 (Võ Thanh Lâm)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-22 20:49:31'),(19,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGIN','Đăng nhập hệ thống PMS thành công','0:0:0:0:0:0:0:1','2026-12-22 21:48:14'),(20,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-22 21:48:17'),(21,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGIN','Đăng nhập hệ thống PMS thành công','0:0:0:0:0:0:0:1','2026-12-22 22:10:47'),(22,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGIN','Đăng nhập hệ thống PMS thành công','0:0:0:0:0:0:0:1','2026-12-22 22:21:30'),(23,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-22 22:21:35');
/*!40000 ALTER TABLE `system_audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `system_configs`
--

DROP TABLE IF EXISTS `system_configs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `system_configs` (
  `config_key` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `config_value` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `system_configs`
--

LOCK TABLES `system_configs` WRITE;
/*!40000 ALTER TABLE `system_configs` DISABLE KEYS */;
INSERT INTO `system_configs` VALUES ('breakfast_hours','06:30 – 09:30','Giờ phục vụ bữa sáng tại tầng 1','2026-12-16 09:55:30'),('cancellation_policy','Miễn phí hủy trước 48 giờ; sau 48 giờ tính 50% tiền cọc','Chính sách hủy phòng mặc định','2026-12-16 09:55:30'),('checkin_time','14:00','Giờ nhận phòng tiêu chuẩn','2026-12-16 09:55:30'),('checkout_time','12:00','Giờ trả phòng tiêu chuẩn','2026-12-16 09:55:30'),('default_vat_percent','8','Thuế suất GTGT mặc định (%)','2026-12-16 09:55:30'),('hotel_address','Đường Võ Nguyên Giáp, quận Sơn Trà, Đà Nẵng','Địa chỉ hiển thị trên website và hóa đơn','2026-12-16 09:55:30'),('hotel_name','Khách sạn An Tràm','Tên chính thức khách sạn','2026-12-16 09:55:30');
/*!40000 ALTER TABLE `system_configs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `vw_hotel_kpi_summary`
--

DROP TABLE IF EXISTS `vw_hotel_kpi_summary`;
/*!50001 DROP VIEW IF EXISTS `vw_hotel_kpi_summary`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_hotel_kpi_summary` AS SELECT 
 1 AS `total_rooms`,
 1 AS `occupied_rooms`,
 1 AS `available_rooms`,
 1 AS `cleaning_rooms`,
 1 AS `maintenance_rooms`,
 1 AS `active_stays`,
 1 AS `upcoming_bookings`,
 1 AS `occupancy_rate_pct`,
 1 AS `adr_vnd`,
 1 AS `revpar_vnd`,
 1 AS `total_revenue_vnd`*/;
SET character_set_client = @saved_cs_client;

--
-- Dumping routines for database 'hotel_pms_db'
--

--
-- Current Database: `hotel_pms_db`
--

USE `hotel_pms_db`;

--
-- Final view structure for view `vw_hotel_kpi_summary`
--

/*!50001 DROP VIEW IF EXISTS `vw_hotel_kpi_summary`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 SQL SECURITY DEFINER */
/*!50001 VIEW `vw_hotel_kpi_summary` AS select (select count(0) from `rooms`) AS `total_rooms`,(select count(0) from `rooms` where (`rooms`.`room_status` = 'OCCUPIED')) AS `occupied_rooms`,(select count(0) from `rooms` where (`rooms`.`room_status` = 'AVAILABLE')) AS `available_rooms`,(select count(0) from `rooms` where (`rooms`.`room_status` = 'CLEANING')) AS `cleaning_rooms`,(select count(0) from `rooms` where (`rooms`.`room_status` = 'MAINTENANCE')) AS `maintenance_rooms`,(select count(0) from `reservations` where (`reservations`.`booking_status` = 'CHECKED_IN')) AS `active_stays`,(select count(0) from `reservations` where (`reservations`.`booking_status` = 'CONFIRMED')) AS `upcoming_bookings`,round((((select count(0) from `rooms` where (`rooms`.`room_status` = 'OCCUPIED')) * 100.0) / nullif((select count(0) from `rooms`),0)),1) AS `occupancy_rate_pct`,round((select coalesce(avg(`reservations`.`room_rate_per_night`),0) from `reservations` where (`reservations`.`booking_status` in ('CHECKED_IN','CHECKED_OUT'))),0) AS `adr_vnd`,round(((select coalesce(avg(`reservations`.`room_rate_per_night`),0) from `reservations` where (`reservations`.`booking_status` in ('CHECKED_IN','CHECKED_OUT'))) * (((select count(0) from `rooms` where (`rooms`.`room_status` = 'OCCUPIED')) * 1.0) / nullif((select count(0) from `rooms`),0))),0) AS `revpar_vnd`,(select coalesce(sum(`invoices`.`final_payable`),0) from `invoices` where (`invoices`.`payment_status` = 'PAID')) AS `total_revenue_vnd` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-22 22:30:13
