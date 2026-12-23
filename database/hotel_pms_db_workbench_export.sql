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
-- Table structure for table `customer_accounts`
--

DROP TABLE IF EXISTS `customer_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customer_accounts` (
  `account_id` int NOT NULL AUTO_INCREMENT,
  `customer_id` int NOT NULL,
  `username` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('ACTIVE','LOCKED') COLLATE utf8mb4_unicode_ci DEFAULT 'ACTIVE',
  `last_login_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`account_id`),
  UNIQUE KEY `customer_id` (`customer_id`),
  UNIQUE KEY `username` (`username`),
  CONSTRAINT `customer_accounts_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customer_accounts`
--

LOCK TABLES `customer_accounts` WRITE;
/*!40000 ALTER TABLE `customer_accounts` DISABLE KEYS */;
INSERT INTO `customer_accounts` VALUES (1,1,'khach01','8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92','ACTIVE','2026-12-23 10:36:24','2026-12-23 09:41:23'),(2,2,'khach02','8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92','ACTIVE','2026-12-23 10:35:14','2026-12-23 09:41:23'),(3,6,'khach03','8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92','ACTIVE','2026-12-23 10:35:14','2026-12-23 10:33:43');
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
  `channel` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'Trực tiếp',
  `comment` text COLLATE utf8mb4_unicode_ci,
  `special_request` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('PENDING','RESOLVED') COLLATE utf8mb4_unicode_ci DEFAULT 'RESOLVED',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`feedback_id`),
  KEY `customer_id` (`customer_id`),
  CONSTRAINT `customer_feedbacks_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`),
  CONSTRAINT `customer_feedbacks_chk_1` CHECK ((`rating` between 1 and 5))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customer_feedbacks`
--

LOCK TABLES `customer_feedbacks` WRITE;
/*!40000 ALTER TABLE `customer_feedbacks` DISABLE KEYS */;
INSERT INTO `customer_feedbacks` VALUES (5,9,1,'Website','ko có đào 1 sao ko nói nhiều','bổ sung vào cho tôi','PENDING','2026-12-23 10:38:37');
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
  `cust_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_card_passport` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nationality` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT 'Việt Nam',
  `phone` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `membership_tier` enum('STANDARD','SILVER','GOLD','VIP_DIAMOND') COLLATE utf8mb4_unicode_ci DEFAULT 'STANDARD',
  `loyalty_points` int DEFAULT '0',
  `total_stays` int DEFAULT '0',
  `total_spent` decimal(15,2) DEFAULT '0.00',
  `special_preferences` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`customer_id`),
  UNIQUE KEY `cust_code` (`cust_code`),
  UNIQUE KEY `id_card_passport` (`id_card_passport`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES (1,'KH001','Phạm Nhật Minh','001089012345','Việt Nam','0909123456','minh.pn@techcorp.example','STANDARD',0,0,0.00,'Phòng tầng cao, gối mềm, nhận phòng sau 14:00','2026-12-23 09:41:23'),(2,'KH002','Lê Hoàng Lan Anh','079194005678','Việt Nam','0918234567','lananh.le@mail.example','STANDARD',0,0,0.00,'Phòng không hút thuốc, gần thang máy','2026-12-23 09:41:23'),(6,'KH006','Trần Đức Thắng','048091003344','Việt Nam','0935118822','thang.td@mail.example','STANDARD',0,0,0.00,'Hóa đơn VAT về công ty xây dựng','2026-12-23 09:41:23'),(7,'KH007','nam hoàng','WEB-84984421071','Việt Nam','+84984421071',NULL,'STANDARD',0,0,0.00,NULL,'2026-12-23 09:45:39'),(9,'KH008','trí','WEB-0993344556','Việt Nam','0993344556',NULL,'STANDARD',0,0,0.00,NULL,'2026-12-23 10:38:37');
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
  `emp_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `department` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `position_title` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role_id` int NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `shift_name` enum('Ca Sáng (06:00-14:00)','Ca Chiều (14:00-22:00)','Ca Đêm (22:00-06:00)','Hành chính') COLLATE utf8mb4_unicode_ci DEFAULT 'Ca Sáng (06:00-14:00)',
  `base_salary` decimal(15,2) DEFAULT '9000000.00',
  `status` enum('ACTIVE','ON_LEAVE','INACTIVE') COLLATE utf8mb4_unicode_ci DEFAULT 'ACTIVE',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`employee_id`),
  UNIQUE KEY `emp_code` (`emp_code`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `email` (`email`),
  KEY `role_id` (`role_id`),
  CONSTRAINT `employees_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employees`
--

LOCK TABLES `employees` WRITE;
/*!40000 ALTER TABLE `employees` DISABLE KEYS */;
INSERT INTO `employees` VALUES (1,'NV001','Nguyễn Minh Hoàng','hoang.nm@antramhotel.example','0905112233','Quản trị hệ thống','Quản trị viên hệ thống',1,'admin','240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9','Hành chính',26000000.00,'ACTIVE','2026-12-23 09:41:23'),(2,'NV002','Trần Thị Mai Hương','huong.ttm@antramhotel.example','0912334455','Bộ phận Lễ tân','Trưởng ca Lễ tân',2,'letan01','c5983678539c3f4fadcbd93f59570758f18698a4807b78ed63708f12f199b465','Ca Sáng (06:00-14:00)',11500000.00,'ACTIVE','2026-12-23 09:41:23'),(3,'NV003','Lê Quốc Bảo','bao.lq@antramhotel.example','0988776655','Bộ phận Lễ tân','Nhân viên Lễ tân',2,'letan02','c5983678539c3f4fadcbd93f59570758f18698a4807b78ed63708f12f199b465','Ca Chiều (14:00-22:00)',9500000.00,'ACTIVE','2026-12-23 09:41:23');
/*!40000 ALTER TABLE `employees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invoices`
--

DROP TABLE IF EXISTS `invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoices` (
  `invoice_id` int NOT NULL AUTO_INCREMENT,
  `invoice_code` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reservation_id` int NOT NULL,
  `room_charge_total` decimal(15,2) NOT NULL,
  `service_charge_total` decimal(15,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `deposit_deducted` decimal(15,2) NOT NULL DEFAULT '0.00',
  `vat_percent` decimal(5,2) NOT NULL DEFAULT '8.00',
  `vat_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `final_payable` decimal(15,2) NOT NULL,
  `payment_method` enum('CASH','CREDIT_CARD','BANK_TRANSFER','MIXED','OTA_PREPAID') COLLATE utf8mb4_unicode_ci DEFAULT 'BANK_TRANSFER',
  `payment_status` enum('UNPAID','PARTIALLY_PAID','PAID','REFUNDED') COLLATE utf8mb4_unicode_ci DEFAULT 'PAID',
  `vat_company_name` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `vat_tax_code` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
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
/*!40000 ALTER TABLE `invoices` ENABLE KEYS */;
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
  `note` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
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
  `booking_code` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_id` int NOT NULL,
  `room_type_id` int NOT NULL,
  `room_id` int DEFAULT NULL,
  `booking_channel` enum('DIRECT','PHONE','WEBSITE','BOOKING_COM','AGODA','TRAVELOKA','EXPEDIA') COLLATE utf8mb4_unicode_ci DEFAULT 'DIRECT',
  `is_group_booking` tinyint(1) DEFAULT '0',
  `group_name` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `check_in_date` date NOT NULL,
  `check_out_date` date NOT NULL,
  `actual_check_in` datetime DEFAULT NULL,
  `actual_check_out` datetime DEFAULT NULL,
  `num_adults` int DEFAULT '2',
  `num_children` int DEFAULT '0',
  `room_rate_per_night` decimal(15,2) NOT NULL,
  `deposit_amount` decimal(15,2) DEFAULT '0.00',
  `cancellation_policy` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT 'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',
  `booking_status` enum('CONFIRMED','CHECKED_IN','CHECKED_OUT','CANCELLED','NO_SHOW') COLLATE utf8mb4_unicode_ci DEFAULT 'CONFIRMED',
  `special_requests` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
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
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reservations`
--

LOCK TABLES `reservations` WRITE;
/*!40000 ALTER TABLE `reservations` DISABLE KEYS */;
INSERT INTO `reservations` VALUES (12,'BK-202612-012',7,1,1,'WEBSITE',0,NULL,'2026-12-25','2026-12-27',NULL,NULL,2,0,850000.00,0.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc','CONFIRMED','',NULL,'2026-12-23 09:45:39'),(13,'BK-202612-013',7,1,1,'WEBSITE',0,NULL,'2026-12-23','2026-12-25',NULL,NULL,2,0,850000.00,0.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc','CONFIRMED','',NULL,'2026-12-23 10:27:23'),(14,'BK-202612-014',7,4,12,'WEBSITE',0,NULL,'2026-12-23','2026-12-25',NULL,NULL,2,0,3200000.00,0.00,'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc','CONFIRMED','',NULL,'2026-12-23 10:27:45');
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
  `role_code` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `permissions_json` json NOT NULL,
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `role_code` (`role_code`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'ADMIN','Quản trị hệ thống','{\"admin\": true}'),(2,'RECEPTIONIST','Lễ tân (Front Desk)','{\"crm\": true, \"rooms\": true, \"billing\": true, \"services\": true, \"frontdesk\": true, \"reservation\": true}');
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
  `type_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `bed_config` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '1 giường đôi',
  `base_price` decimal(15,2) NOT NULL,
  `weekend_price` decimal(15,2) NOT NULL,
  `max_adults` int NOT NULL DEFAULT '2',
  `max_children` int NOT NULL DEFAULT '1',
  `area_m2` int DEFAULT '28',
  `amenities` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cancellation_policy` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT 'Miễn phí hủy trước 48 giờ; sau 48 giờ tính phí 50% tiền cọc',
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
  `room_number` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `floor_number` int NOT NULL,
  `room_type_id` int NOT NULL,
  `room_status` enum('AVAILABLE','OCCUPIED','CLEANING','MAINTENANCE','RESERVED') COLLATE utf8mb4_unicode_ci DEFAULT 'AVAILABLE',
  `clean_status` enum('CLEAN','DIRTY','INSPECTED') COLLATE utf8mb4_unicode_ci DEFAULT 'CLEAN',
  `notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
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
INSERT INTO `rooms` VALUES (1,'101',1,1,'RESERVED','INSPECTED',NULL),(2,'102',1,1,'AVAILABLE','INSPECTED',NULL),(3,'103',1,2,'AVAILABLE','INSPECTED',NULL),(4,'104',1,2,'AVAILABLE','INSPECTED',NULL),(5,'201',2,2,'AVAILABLE','INSPECTED',NULL),(6,'202',2,3,'AVAILABLE','INSPECTED',NULL),(7,'203',2,3,'AVAILABLE','INSPECTED',NULL),(8,'204',2,3,'AVAILABLE','INSPECTED',NULL),(9,'301',3,4,'AVAILABLE','INSPECTED',NULL),(10,'302',3,4,'AVAILABLE','INSPECTED',NULL),(11,'401',4,5,'AVAILABLE','INSPECTED',NULL),(12,'402',4,4,'RESERVED','INSPECTED',NULL);
/*!40000 ALTER TABLE `rooms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_catalog`
--

DROP TABLE IF EXISTS `service_catalog`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_catalog` (
  `service_id` int NOT NULL AUTO_INCREMENT,
  `service_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` enum('RESTAURANT','LAUNDRY','SPA','AIRPORT_TRANSFER','TOUR','MINIBAR') COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit_name` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT 'Lần',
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
  `full_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_card_passport` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `birth_year` int DEFAULT NULL,
  `nationality` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT 'Việt Nam',
  `room_number` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_primary_guest` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`stay_guest_id`),
  KEY `reservation_id` (`reservation_id`),
  CONSTRAINT `stay_guests_ibfk_1` FOREIGN KEY (`reservation_id`) REFERENCES `reservations` (`reservation_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stay_guests`
--

LOCK TABLES `stay_guests` WRITE;
/*!40000 ALTER TABLE `stay_guests` DISABLE KEYS */;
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
  `actor_label` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `module_name` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `action_type` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT '127.0.0.1',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`log_id`),
  KEY `employee_id` (`employee_id`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `system_audit_logs_ibfk_1` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`employee_id`)
) ENGINE=InnoDB AUTO_INCREMENT=55 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `system_audit_logs`
--

LOCK TABLES `system_audit_logs` WRITE;
/*!40000 ALTER TABLE `system_audit_logs` DISABLE KEYS */;
INSERT INTO `system_audit_logs` VALUES (4,NULL,'Khách đặt qua Website (nam hoàng)','Đặt phòng trực tuyến','WEB_BOOKING','Đơn BK-202612-012 — Standard Phố (phòng 101), 2026-12-25 đến 2026-12-27','0:0:0:0:0:0:0:1','2026-12-23 09:45:39'),(5,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 09:46:19'),(6,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-23 09:47:40'),(7,2,'letan01 (Trần Thị Mai Hương)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 09:47:48'),(8,2,'letan01 (Trần Thị Mai Hương)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-23 09:47:58'),(9,NULL,'Khách hàng khach01 (Phạm Nhật Minh)','Tài khoản khách hàng','CUSTOMER_LOGIN','Khách hàng đăng nhập cổng đặt phòng','0:0:0:0:0:0:0:1','2026-12-23 09:48:47'),(12,NULL,'Khách đặt qua Website (nam hoàng)','Đặt phòng trực tuyến','WEB_BOOKING','Đơn BK-202612-013 — Standard Phố (phòng 101), 2026-12-23 đến 2026-12-25','0:0:0:0:0:0:0:1','2026-12-23 10:27:23'),(13,NULL,'Khách đặt qua Website (nam hoàng)','Đặt phòng trực tuyến','WEB_BOOKING','Đơn BK-202612-014 — Suite Gia Đình (phòng 402), 2026-12-23 đến 2026-12-25','0:0:0:0:0:0:0:1','2026-12-23 10:27:45'),(14,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 10:31:20'),(27,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 10:36:04'),(28,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-23 10:36:10'),(29,NULL,'Khách hàng khach01 (Phạm Nhật Minh)','Tài khoản khách hàng','CUSTOMER_LOGIN','Khách hàng đăng nhập cổng đặt phòng','0:0:0:0:0:0:0:1','2026-12-23 10:36:24'),(30,NULL,'Khách hàng khach01 (Phạm Nhật Minh)','Tài khoản khách hàng','CUSTOMER_LOGOUT','Khách hàng đăng xuất tài khoản','0:0:0:0:0:0:0:1','2026-12-23 10:36:30'),(31,2,'letan01 (Trần Thị Mai Hương)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 10:36:39'),(32,2,'letan01 (Trần Thị Mai Hương)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-23 10:36:51'),(33,NULL,'Khách đánh giá (trí)','Đánh giá & Phản hồi','PUBLIC_FEEDBACK','1 sao — ko có đào 1 sao ko nói nhiều','0:0:0:0:0:0:0:1','2026-12-23 10:38:37'),(36,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 10:39:34'),(37,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-23 10:40:15'),(38,3,'letan02 (Lê Quốc Bảo)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 10:40:30'),(39,3,'letan02 (Lê Quốc Bảo)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-23 10:40:53'),(40,2,'letan01 (Trần Thị Mai Hương)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 22:40:37'),(41,2,'letan01 (Trần Thị Mai Hương)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-23 22:40:40'),(42,3,'letan02 (Lê Quốc Bảo)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 22:40:44'),(43,3,'letan02 (Lê Quốc Bảo)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-23 22:40:46'),(44,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 22:40:50'),(45,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-23 22:40:53'),(50,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 22:50:32'),(51,1,'admin (Nguyễn Minh Hoàng)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-23 22:50:46'),(52,2,'letan01 (Trần Thị Mai Hương)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 22:50:49'),(53,3,'letan02 (Lê Quốc Bảo)','Đăng nhập','LOGIN','Đăng nhập hệ thống quản lý khách sạn thành công','0:0:0:0:0:0:0:1','2026-12-23 22:51:02'),(54,3,'letan02 (Lê Quốc Bảo)','Đăng nhập','LOGOUT','Đăng xuất hệ thống PMS','0:0:0:0:0:0:0:1','2026-12-23 22:51:05');
/*!40000 ALTER TABLE `system_audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `system_configs`
--

DROP TABLE IF EXISTS `system_configs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `system_configs` (
  `config_key` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `config_value` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `system_configs`
--

LOCK TABLES `system_configs` WRITE;
/*!40000 ALTER TABLE `system_configs` DISABLE KEYS */;
INSERT INTO `system_configs` VALUES ('breakfast_hours','06:30 – 09:30','Giờ phục vụ bữa sáng tại tầng 1','2026-12-23 09:41:23'),('cancellation_policy','Miễn phí hủy trước 48 giờ; sau 48 giờ tính 50% tiền cọc','Chính sách hủy phòng mặc định','2026-12-23 09:41:23'),('checkin_time','14:00','Giờ nhận phòng tiêu chuẩn','2026-12-23 09:41:23'),('checkout_time','12:00','Giờ trả phòng tiêu chuẩn','2026-12-23 09:41:23'),('default_vat_percent','8','Thuế suất GTGT mặc định (%)','2026-12-23 09:41:23'),('hotel_address','Đường Võ Nguyên Giáp, quận Sơn Trà, Đà Nẵng','Địa chỉ hiển thị trên website và hóa đơn','2026-12-23 09:41:23'),('hotel_name','Khách sạn An Tràm','Tên chính thức khách sạn','2026-12-23 09:41:23');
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

-- Dump completed on 2026-12-23 22:52:29
