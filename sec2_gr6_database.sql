-- CHINPROD fresh-install schema and product catalog.
-- Intended for an empty MySQL database; do not run against an existing application database.
CREATE DATABASE IF NOT EXISTS `chinprod` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `chinprod`;

-- Authentication and persistent sessions.
-- Auth-only schema for an isolated local development database.
-- Do not apply this file to an existing or production database.

CREATE TABLE `Admin_Account` (
  `Admin_Account_ID` SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `Username` VARCHAR(50) NOT NULL,
  `Password` BINARY(60) NOT NULL,
  `Status` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `Created_Date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`Admin_Account_ID`),
  UNIQUE KEY `uq_admin_account_username` (`Username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Member_Account` (
  `Member_Account_ID` MEDIUMINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `Email` VARCHAR(100) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
  `Created_Date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `Status` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `Username` VARCHAR(50) NOT NULL,
  `Firstname` VARCHAR(50) NOT NULL,
  `LastName` VARCHAR(50) NOT NULL,
  `Password` BINARY(60) NOT NULL,
  `Phone` VARCHAR(15) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
  `Admin_Account_ID` SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (`Member_Account_ID`),
  UNIQUE KEY `uq_member_account_email` (`Email`),
  UNIQUE KEY `uq_member_account_username` (`Username`),
  CONSTRAINT `fk_member_account_admin`
    FOREIGN KEY (`Admin_Account_ID`)
    REFERENCES `Admin_Account` (`Admin_Account_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `app_sessions` (
  `session_id` VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `session_data` MEDIUMTEXT NOT NULL,
  PRIMARY KEY (`session_id`),
  KEY `idx_app_sessions_expires_at` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- BEGIN BUSINESS SCHEMA
-- Business tables, foreign keys, indexes, and category records.
-- Add the business tables from web241-products.xlsx to the isolated local database.
-- Image columns are URL/path strings because MySQL has no IMAGE column type.
-- Product size is nullable because the supplied jewelry catalog contains dimensions,
-- not the S/M/L/XL size values described by the draft schema.

CREATE TABLE IF NOT EXISTS `Category` (
  `Category_ID` TINYINT UNSIGNED NOT NULL,
  `Category_Name` VARCHAR(50) NOT NULL,
  PRIMARY KEY (`Category_ID`),
  UNIQUE KEY `uq_category_name` (`Category_Name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Product` (
  `Product_ID` MEDIUMINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `Material` VARCHAR(255) NOT NULL,
  `Product_name` VARCHAR(100) NOT NULL,
  `Price` DECIMAL(10,2) NOT NULL,
  `Product_Code` VARCHAR(20) NOT NULL,
  `Size_Value` TINYINT UNSIGNED NULL,
  `Weight` DECIMAL(5,2) NOT NULL,
  `Description` TEXT NOT NULL,
  `Dimension` VARCHAR(255) NOT NULL,
  `Product_Image` VARCHAR(1024) NOT NULL DEFAULT '/assets/product-placeholder.svg',
  `Additional_Image` VARCHAR(1024) NOT NULL DEFAULT '/assets/product-placeholder.svg',
  `Category_ID` TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (`Product_ID`),
  KEY `idx_product_code` (`Product_Code`),
  KEY `idx_product_category` (`Category_ID`),
  KEY `idx_product_name` (`Product_name`),
  CONSTRAINT `fk_product_category`
    FOREIGN KEY (`Category_ID`) REFERENCES `Category` (`Category_ID`),
  CONSTRAINT `chk_product_price` CHECK (`Price` >= 0),
  CONSTRAINT `chk_product_weight` CHECK (`Weight` >= 0),
  CONSTRAINT `chk_product_size` CHECK (`Size_Value` IS NULL OR `Size_Value` BETWEEN 1 AND 4)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Order` (
  `Order_ID` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `Order_Date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `Status` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `Shipping_Address` TEXT NOT NULL,
  `Member_Account_ID` MEDIUMINT UNSIGNED NOT NULL,
  `Shipping_Fee` DECIMAL(10,2) NOT NULL DEFAULT 100.00,
  PRIMARY KEY (`Order_ID`),
  KEY `idx_order_member_date` (`Member_Account_ID`, `Order_Date`),
  CONSTRAINT `fk_order_member`
    FOREIGN KEY (`Member_Account_ID`) REFERENCES `Member_Account` (`Member_Account_ID`),
  CONSTRAINT `chk_order_status` CHECK (`Status` BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Order_Detail` (
  `Order_Detail_ID` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `Unit_Price` DECIMAL(10,2) NOT NULL,
  `Quantity` INT NOT NULL,
  `Product_ID` MEDIUMINT UNSIGNED NOT NULL,
  `Order_ID` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`Order_Detail_ID`),
  KEY `idx_order_detail_order` (`Order_ID`),
  KEY `idx_order_detail_product` (`Product_ID`),
  CONSTRAINT `fk_order_detail_product`
    FOREIGN KEY (`Product_ID`) REFERENCES `Product` (`Product_ID`),
  CONSTRAINT `fk_order_detail_order`
    FOREIGN KEY (`Order_ID`) REFERENCES `Order` (`Order_ID`),
  CONSTRAINT `chk_order_detail_price` CHECK (`Unit_Price` >= 0),
  CONSTRAINT `chk_order_detail_quantity` CHECK (`Quantity` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Payment` (
  `Transaction_Ref` VARCHAR(50) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
  `Status` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `Payment_Date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `Payment_Type` TINYINT UNSIGNED NOT NULL,
  `Order_ID` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`Transaction_Ref`),
  UNIQUE KEY `uq_payment_order` (`Order_ID`),
  CONSTRAINT `fk_payment_order`
    FOREIGN KEY (`Order_ID`) REFERENCES `Order` (`Order_ID`),
  CONSTRAINT `chk_payment_status` CHECK (`Status` BETWEEN 1 AND 4),
  CONSTRAINT `chk_payment_type` CHECK (`Payment_Type` IN (1, 2))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Admin` (
  `Admin_ID` SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `Firstname` VARCHAR(50) NOT NULL,
  `Lastname` VARCHAR(50) NOT NULL,
  `Email` VARCHAR(100) NOT NULL,
  `Phone` VARCHAR(15) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
  `Admin_Account_ID` SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (`Admin_ID`),
  UNIQUE KEY `uq_admin_account_profile` (`Admin_Account_ID`),
  CONSTRAINT `fk_admin_account_profile`
    FOREIGN KEY (`Admin_Account_ID`) REFERENCES `Admin_Account` (`Admin_Account_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Admin_Log` (
  `Admin_Log_ID` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `Timestamp` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `Action` TINYINT UNSIGNED NOT NULL,
  `Admin_Account_ID` SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (`Admin_Log_ID`),
  KEY `idx_admin_log_account_timestamp` (`Admin_Account_ID`, `Timestamp`),
  CONSTRAINT `fk_admin_log_account`
    FOREIGN KEY (`Admin_Account_ID`) REFERENCES `Admin_Account` (`Admin_Account_ID`),
  CONSTRAINT `chk_admin_log_action` CHECK (`Action` BETWEEN 1 AND 3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Admin_Account_Manage_Product` (
  `Admin_Account_ID` SMALLINT UNSIGNED NOT NULL,
  `Product_ID` MEDIUMINT UNSIGNED NOT NULL,
  PRIMARY KEY (`Admin_Account_ID`, `Product_ID`),
  CONSTRAINT `fk_manage_product_admin`
    FOREIGN KEY (`Admin_Account_ID`) REFERENCES `Admin_Account` (`Admin_Account_ID`),
  CONSTRAINT `fk_manage_product_product`
    FOREIGN KEY (`Product_ID`) REFERENCES `Product` (`Product_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `Address` (
  `Member_Account_ID` MEDIUMINT UNSIGNED NOT NULL,
  `Address` VARCHAR(500) NOT NULL,
  `House_Num` VARCHAR(20) NOT NULL,
  `Street` VARCHAR(100) NOT NULL,
  `Postcode` CHAR(5) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
  `Province` VARCHAR(100) NOT NULL,
  `District` VARCHAR(100) NOT NULL,
  `Subdistrict` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`Member_Account_ID`),
  CONSTRAINT `fk_address_member`
    FOREIGN KEY (`Member_Account_ID`) REFERENCES `Member_Account` (`Member_Account_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `catalog_import_rows` (
  `Source_Name` VARCHAR(100) NOT NULL,
  `Source_Row` INT UNSIGNED NOT NULL,
  `Product_ID` MEDIUMINT UNSIGNED NOT NULL,
  PRIMARY KEY (`Source_Name`, `Source_Row`),
  UNIQUE KEY `uq_catalog_import_product` (`Product_ID`),
  CONSTRAINT `fk_catalog_import_product`
    FOREIGN KEY (`Product_ID`) REFERENCES `Product` (`Product_ID`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `Category` (`Category_ID`, `Category_Name`) VALUES
  (1, 'Earrings'),
  (2, 'Necklaces'),
  (3, 'Bracelets')
ON DUPLICATE KEY UPDATE `Category_Name` = VALUES(`Category_Name`);

-- END BUSINESS SCHEMA


-- Initial public catalog exported from the existing 34-product catalog.
INSERT INTO `Product` (`Product_ID`, `Material`, `Product_name`, `Price`, `Product_Code`, `Size_Value`, `Weight`, `Description`, `Dimension`, `Product_Image`, `Additional_Image`, `Category_ID`)
VALUES
  (34, 'Silver Plated on Recycled Sterling Silver', 'Engravable Bar Chain Bracelet', 3924.00, 'ENG-S-B2-NS', NULL, 3.70, '', 'M/L\nTotal Length 21.5cm adjustable from 19cm\nDimensions: 5mm\nPlease note: engraved items take 2 working days to be delivered.', '/product-images/bracelets/engravable-bar-chain-bracelet-sliver/01.webp', '/product-images/bracelets/engravable-bar-chain-bracelet-sliver/02.webp', 3),
  (33, 'Silver Plated on Recycled Sterling Silver', 'Engravable Bar Chain Bracelet', 3924.00, 'ENG-S-B2-NS', NULL, 3.70, '', 'S/M\nTotal Length 18.5cm adjustable from 16.5cm\nDimensions: 5mm\nPlease note: engraved items take 2 working days to be delivered.', '/product-images/bracelets/engravable-bar-chain-bracelet-sliver/01.webp', '/product-images/bracelets/engravable-bar-chain-bracelet-sliver/02.webp', 3),
  (32, '18ct Recycled Gold Plated Vermeil on Recycled Sterling Silver', 'Engravable Bar Chain Bracelet', 4386.00, 'ENG-G-B2-NS', NULL, 3.70, '', 'M/L\nTotal Length 21.5cm adjustable from 19cm\nDimensions: 5mm\nChain Length: 18.5cm\nPlease note: engraved items take 2 working days to be delivered.', '/product-images/bracelets/engravable-bar-chain-bracelet-gold/01.webp', '/product-images/bracelets/engravable-bar-chain-bracelet-gold/02.webp', 3),
  (31, '18ct Recycled Gold Plated Vermeil on Recycled Sterling Silver', 'Engravable Bar Chain Bracelet', 4386.00, 'ENG-G-B2-NS', NULL, 3.70, '', 'S/M\nTotal Length 18.5cm adjustable from 16.5cm\nDimensions: 5mm\nChain Length: 18.5cm\nPlease note: engraved items take 2 working days to be delivered.', '/product-images/bracelets/engravable-bar-chain-bracelet-gold/01.webp', '/product-images/bracelets/engravable-bar-chain-bracelet-gold/02.webp', 3),
  (30, 'Sterling Silver', 'Double Chain Bracelet', 5309.00, 'YN-S-B1-DL', NULL, 1.90, '', 'M/L Total Length: 21.5cm adjustable from 19cm to 21.5cm', '/product-images/bracelets/double-chain-bracelet-sliver/01.webp', '/product-images/bracelets/double-chain-bracelet-sliver/02.webp', 3),
  (29, 'Sterling Silver', 'Double Chain Bracelet', 5309.00, 'YN-S-B1-DL', NULL, 1.90, '', 'S/M Total Length: 18.5cm, adjustable from 16.5cm to 18.5cm', '/product-images/bracelets/double-chain-bracelet-sliver/01.webp', '/product-images/bracelets/double-chain-bracelet-sliver/02.webp', 3),
  (28, '18ct Gold Plated Vermeil on Sterling Silver', 'Double Chain Bracelet', 5771.00, 'YN-G-B1-DL', NULL, 1.90, '', 'M/L Total Length: 21.5cm adjustable from 19cm to 21.5cm\nWeight: 1.9g', '/product-images/bracelets/double-chain-bracelet-gold/01.webp', '/product-images/bracelets/double-chain-bracelet-gold/02.webp', 3),
  (27, '18ct Gold Plated Vermeil on Sterling Silver', 'Double Chain Bracelet', 5771.00, 'YN-G-B1-DL', NULL, 1.90, '', 'S/M Total Length: 18.5cm, adjustable from 16.5cm to 18.5cm', '/product-images/bracelets/double-chain-bracelet-gold/01.webp', '/product-images/bracelets/double-chain-bracelet-gold/02.webp', 3),
  (26, 'Silver Plating on Brass', 'Molten Cuff Bracelet', 4524.00, 'GM-S-B7-NS', NULL, 9.60, '', 'M:\nOuter Dimension: 47mm (H), 3.2mm (W)\nInternal Diameter: 60mm\nOpening Gap: 31mm\nFits wrist up to 17.5cm', '/product-images/bracelets/molten-cuff-bracelet-sliver/01.webp', '/product-images/bracelets/molten-cuff-bracelet-sliver/02.webp', 3),
  (25, 'Silver Plating on Brass', 'Molten Cuff Bracelet', 4524.00, 'GM-S-B7-NS', NULL, 8.90, '', 'S:\nOuter Dimension: 42mm (H), 3.2mm (W)\nInternal Diameter: 55mm\nOpening Gap: 27mm\nFits wrist up to 15.5cm', '/product-images/bracelets/molten-cuff-bracelet-sliver/01.webp', '/product-images/bracelets/molten-cuff-bracelet-sliver/02.webp', 3),
  (24, '18ct Gold Plated', 'Molten Cuff Bracelet', 5032.00, 'GM-G-B7-NS', NULL, 9.60, '', 'M:\nOuter Dimension: 47mm (H), 3.2mm (W)\nInternal Diameter: 60mm\nOpening Gap: 31mm\nFits wrist up to 17.5cm\nThis bracelet is a fixed length and can''t be adjusted. If you prefer a looser fit, we recommend sizing up.', '/product-images/bracelets/molten-cuff-bracelet-gold/01.webp', '/product-images/bracelets/molten-cuff-bracelet-gold/02.webp', 3),
  (23, '18ct Gold Plated', 'Molten Cuff Bracelet', 5032.00, 'GM-G-B7-NS', NULL, 8.90, '', 'S:\nOuter Dimension: 42mm (H), 3.2mm (W)\nInternal Diameter: 55mm\nOpening Gap: 27mm\nFits wrist up to 15.5cm', '/product-images/bracelets/molten-cuff-bracelet-gold/01.webp', '/product-images/bracelets/molten-cuff-bracelet-gold/02.webp', 3),
  (22, 'Recycled Sterling Silver Plating on Sterling Silver', 'Molten Heart Mini Charm Bracelet', 3463.00, 'VAL-S-B2-NS', NULL, 2.55, '', 'M/L\nTotal Length: 21.5cm, adjustable from 19cm to 21.5cm\nHeart Dimensions: 5mm x 5.5mm', '/product-images/bracelets/molten-heart-mini-charm-bracelet-sliver/01.webp', '/product-images/bracelets/molten-heart-mini-charm-bracelet-sliver/02.webp', 3),
  (21, 'Recycled Sterling Silver Plating on Sterling Silver', 'Molten Heart Mini Charm Bracelet', 3463.00, 'VAL-S-B2-NS', NULL, 2.35, '', 'S/M\nTotal Length: 18.5cm, adjustable from 16cm to 18.5cm\nHeart Dimensions: 5mm x 5.5mm', '/product-images/bracelets/molten-heart-mini-charm-bracelet-sliver/01.webp', '/product-images/bracelets/molten-heart-mini-charm-bracelet-sliver/02.webp', 3),
  (20, '18ct Recycled Gold Vermeil on Recycled Sterling Silver', 'Molten Heart Mini Charm Bracelet', 3924.00, 'VAL-G-B2-NS', NULL, 2.66, '', 'M/L\nTotal Length: 21.5cm, adjustable from 19cm to 21.5cm\nHeart Dimensions: 5mm x 5.5mm', '/product-images/bracelets/molten-heart-mini-charm-bracelet-gold/01.webp', '/product-images/bracelets/molten-heart-mini-charm-bracelet-gold/02.webp', 3),
  (19, '18ct Recycled Gold Vermeil on Recycled Sterling Silver', 'Molten Heart Mini Charm Bracelet', 3924.00, 'VAL-G-B2-NS', NULL, 2.35, '', 'S/M\nTotal Length: 18.5cm, adjustable from 16cm to 18.5cm\nHeart Dimensions: 5mm x 5.5mm\nWeight: 2.35g', '/product-images/bracelets/molten-heart-mini-charm-bracelet-gold/01.webp', '/product-images/bracelets/molten-heart-mini-charm-bracelet-gold/02.webp', 3),
  (18, '18ct Recycled Gold Plated & Silver Plated on Brass\nThis bracelet is a fixed size and can''t be adjustedt with the clasp facing towards your body.', 'Lucy Williams Knot Hinged Bangle', 6694.00, 'LW25-GS-B2-NS', NULL, 18.80, 'This bracelet is a fixed size and can''t be adjusted. If you prefer a looser fit, we recommend sizing up. We also recommend wearing the bracelet with the clasp facing towards your body.', 'M/L\nBangle Width: 65mm\nBangle Height: 52mm\nFits wrist up to 18.4cm\nWeight: 18.8g', '/product-images/bracelets/lucy-williams-knot-hinged-bangle-gold-and-sliver/01.webp', '/product-images/bracelets/lucy-williams-knot-hinged-bangle-gold-and-sliver/02.webp', 3),
  (17, '18ct Recycled Gold Plated & Silver Plated on Brass\nThis bracelet is a fixed size and can''t be adjustedt with the clasp facing towards your body.', 'Lucy Williams Knot Hinged Bangle', 6694.00, 'LW25-GS-B2-NS', NULL, 16.80, 'This bracelet is a fixed size and can''t be adjusted. If you prefer a looser fit, we recommend sizing up. We also recommend wearing the bracelet with the clasp facing towards your body.', 'S/M\nBangle Width: 60 mm\nBangle Height: 47mm\nFits wrist up to 16.8cm\nWeight: 16.8g', '/product-images/bracelets/lucy-williams-knot-hinged-bangle-gold-and-sliver/01.webp', '/product-images/bracelets/lucy-williams-knot-hinged-bangle-gold-and-sliver/02.webp', 3),
  (16, '18ct Recycled Gold Plated & Silver Plated on Brass\nThis bracelet is a fixed size and can''t be adjustedt with the clasp facing towards your body.', 'Lucy Williams Knot Hinged Bangle', 6694.00, 'LW25-GS-B2-NS', NULL, 16.10, 'This bracelet is a fixed size and can''t be adjusted. If you prefer a looser fit, we recommend sizing up. We also recommend wearing the bracelet with the clasp facing towards your body.', 'XS/S\nBangle Width: 55mm\nBangle Height: 42mm\nFits wrist up to 15.3cm\nWeight: 16.1g', '/product-images/bracelets/lucy-williams-knot-hinged-bangle-gold-and-sliver/01.webp', '/product-images/bracelets/lucy-williams-knot-hinged-bangle-gold-and-sliver/02.webp', 3),
  (15, '14ct Solid Gold', 'Solid Gold Vervelle Chain Choker', 41315.00, 'FJ-G-N3-NS', NULL, 3.97, 'Lend your everyday look some luxury with this faceted Italian chain choker. Crafted in 14ct solid yellow gold with a delicate finish, it features asymmetric tube beads that create contrast and texture. Every piece in our Fine collection is hallmarked for authenticity.', 'Dimensions:\nChain Width: 1mm\nChain Length: 42cm with extension links at 38cm, 40cm and 42cm', '/product-images/necklaces/solid-gold-vervelle-chain-choker-solid-gold/01.webp', '/product-images/necklaces/solid-gold-vervelle-chain-choker-solid-gold/02.webp', 2),
  (14, '18ct Recycled Gold Plating on Brass', 'The Friendship Talisman Necklace', 5955.00, 'RM-G-N9-NS', NULL, 22.40, '', 'Length Guide: Mid-Length\nChain Length: 50cm, adjustable from 46cm to 50cm\n\nPendant Dimensions\nHeight: 20mm\nWidth: 17.2mm\nThickness: 2.1mm', '/product-images/necklaces/the-friendship-talisman-necklace-gold/01.webp', '/product-images/necklaces/the-friendship-talisman-necklace-gold/02.webp', 2),
  (13, '18ct Gold Plated Vermeil on Sterling Silver', 'Lucy Williams Malachite Choker', 4524.00, 'RC-G-NC1-ML', NULL, 13.60, 'Ace your base. Paired with a delicate bobble chain, this best selling Lucy Williams x Missoma choker features a hand-cut malachite gemstone known for transformation. Layer with your favourite coin necklaces for added length.', 'Gemstone: Malachite\nStone Dimensions: 5mm x 5mm\nChain Length: Total Length 38cm, adjustable from 31cm to 38cm', '/product-images/necklaces/lucy-williams-malachite-choker-gold/01.webp', '/product-images/necklaces/lucy-williams-malachite-choker-gold/02.webp', 2),
  (12, 'Recycled Sterling Silver', 'Molten Heart Mini Charm Choker', 4109.00, 'VAL-S-N11-NS', NULL, 2.89, '', 'Dimensions:\nHeart Charms: 5mm x 5.5mm\nTotal Chain Length 42cm, adjustable from 38cm to 42cm', '/product-images/necklaces/molten-heart-mini-charm-choker-sliver/01.webp', '/product-images/necklaces/molten-heart-mini-charm-choker-sliver/02.webp', 2),
  (11, '18ct Recycled Gold Vermeil on Recycled Sterling Silver', 'Molten Heart Mini Charm Choker', 4524.00, 'VAL-G-N11-NS', NULL, 2.99, '', 'Dimensions:\nHeart Charms: 5mm x 5.5mm\nTotal Chain Length: 42cm, adjustable from 38cm to 42cm', '/product-images/necklaces/molten-heart-mini-charm-choker-gold/01.webp', '/product-images/necklaces/molten-heart-mini-charm-choker-gold/02.webp', 2),
  (10, 'Silver Plated on Sterling Silver', 'Mini Ridge Heart Charm Pendant Necklace', 5728.00, 'VLT-S-N6-NS', NULL, 4.00, '', 'Charm Dimensions: 17.5mm x 10mm\nTotal length: 45cm with continuous extension from 41cm to 45cm', '/product-images/necklaces/mini-ridge-heart-charm-pendant-necklace-sliver/01.webp', '/product-images/necklaces/mini-ridge-heart-charm-pendant-necklace-sliver/02.webp', 2),
  (9, 'Pendant Metal: 18ct Gold Plated on Brass\nChain Metal: 18ct Gold Plated Vermeil on Sterling Silver', 'Mini Ridge Heart Charm Pendant Necklace', 6185.00, 'VLT-G-N6-NS', NULL, 4.00, '', 'Charm Dimensions: 15.5mm x 10mm\nTotal length: 45cm with continuous extension from 41cm to 45cm', '/product-images/necklaces/mini-ridge-heart-charm-pendant-necklace-gold/01.webp', '/product-images/necklaces/mini-ridge-heart-charm-pendant-necklace-gold/02.webp', 2),
  (8, 'Silver Plated on Brass', 'Claw Lacuna Ear Cuff', 2262.00, 'CW-S-EC1-NS', NULL, 1.70, '', 'Dimensions: 13mm', '/product-images/earrings/claw-lacuna-ear-cuff-sliver/01.webp', '/product-images/earrings/claw-lacuna-ear-cuff-sliver/02.webp', 1),
  (7, '18ct Recycled Gold Plated on Brass', 'Claw Lacuna Ear Cuff', 2724.00, 'CW-G-EC1-NS', NULL, 1.70, '', 'Dimensions: 13mm', '/product-images/earrings/claw-lacuna-ear-cuff-gold/01.webp', '/product-images/earrings/claw-lacuna-ear-cuff-gold/02.webp', 1),
  (6, '18ct Gold Plated Vermeil on Sterling Silver', 'Trinal Stud Earrings', 3001.00, 'MS-G-E15-CZ', NULL, 0.60, '', 'Stone: White Cubic Zirconia\nDimensions: 4.5mm Stud', '/product-images/earrings/trinal-stud-earrings-gold/01.webp', '/product-images/earrings/trinal-stud-earrings-gold/02.webp', 1),
  (5, '18ct Recycled Gold Plated on Brass', 'Pearl Wave Small Hoop Earrings', 6230.00, 'PE-G-E23-PL', NULL, 4.30, 'A twist on timeless pearls for your everyday stacking, these ovate hoops are formed in a subtle wave shape featuring mini pearls. Pair with your favourite [huggies](https://www.missoma.com/collections/mini-hoops-huggie-earrings) or match with the [Pearl Baya Stacking Ring Set](https://www.missoma.com/products/pearl-baya-stacking-ring-set-18ct-gold-plated).\nCultured freshwater pearls are sourced by our Responsible Jewellery Council certified suppliers. Every pearl is naturally unique in its irregularity; imperfections are here to be celebrated.', 'Gemstone: Button Pearls\nHoop Height: 18mm\nHoop Diameter: 11.6mm\nButton Pearls: 3mm + 3.5mm', '/product-images/earrings/pearl-wave-small-hoop-earrings-gold/01.webp', '/product-images/earrings/pearl-wave-small-hoop-earrings-gold/02.webp', 1),
  (4, 'Recycled Sterling Silver Plating on Brass', 'Pearl Baya Charm Hoop Earrings', 6417.00, 'PE-S-E10-PL', NULL, 11.80, 'Cultured freshwater pearls are sourced by our Responsible Jewellery Council certified suppliers. Every pearl is naturally unique in its irregularity; imperfections are here to be celebrated.', 'Gemstone: Baroque Pearls\nHoop Diameter: 16mm\nHoop Width: 6.6mm\nPearl Dimensions: 9mm x 11mm', '/product-images/earrings/pearl-baya-charm-hoop-earrings-silver/01.webp', '/product-images/earrings/pearl-baya-charm-hoop-earrings-silver/02.webp', 1),
  (3, '18ct Recycled Gold Plated on Brass', 'Pearl Baya Charm Hoop Earrings', 6878.00, 'PE-G-E10-PL', NULL, 10.70, 'Cultured freshwater pearls are sourced by our Responsible Jewellery Council certified suppliers. Every pearl is naturally unique in its irregularity; imperfections are here to be celebrated.', 'Gemstone: Baroque Pearls\nHoop Diameter: 16mm\nHoop Width: 6.6mm\nPearl Dimensions: 9mm x 11mm', '/product-images/earrings/pearl-baya-charm-hoop-earrings-gold/01.webp', '/product-images/earrings/pearl-baya-charm-hoop-earrings-gold/02.webp', 1),
  (2, 'Silver Plated on Brass, Pearl', 'Square Pearl Statement Earrings', 7617.00, 'PE-S-E2-PL', NULL, 17.90, 'Pearls, reimagined. Make a statement with these large standout silver pearl drop studs, featuring large button and square pearls. Let them take centre stage or style with studs for an instant ear stack.\nMissoma pearls are naturally unique in their irregularity; imperfections are here to be celebrated.', 'Earring Dimensions: 33mm (h) x 18mm (w)\nPearl Dimensions: Button Pearl: 10mm, Square Pearl: 18mm', '/product-images/earrings/square-pearl-statement-earrings-silver/01.webp', '/product-images/earrings/square-pearl-statement-earrings-silver/02.webp', 1),
  (1, '18ct Gold Plated, Pearl', 'Square Pearl Statement Earrings', 8079.00, 'PE-G-E2-PL', NULL, 15.90, 'Pearls, reimagined. Make a statement with these large standout gold pearl drop studs, featuring large button and square pearls. Let them take centre stage or style with studs for an instant ear stack.\nMissoma pearls are naturally unique in their irregularity; imperfections are here to be celebrated.', 'Earring: 33mm (h) x 18mm (w)\nPearl: Button Pearl: 10mm\nSquare Pearl: 18mm', '/product-images/earrings/square-pearl-statement-earrings-gold/01.webp', '/product-images/earrings/square-pearl-statement-earrings-gold/02.webp', 1)
;
