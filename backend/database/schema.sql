CREATE DATABASE IF NOT EXISTS jv_analytics_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE jv_analytics_db;

-- 1. AdminUsers
CREATE TABLE IF NOT EXISTS AdminUsers (
  AdminID INT AUTO_INCREMENT PRIMARY KEY,
  Username VARCHAR(80) NOT NULL UNIQUE,
  Email VARCHAR(150) NOT NULL UNIQUE,
  PasswordHash VARCHAR(255) NOT NULL,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. ClientReviews
CREATE TABLE IF NOT EXISTS ClientReviews (
  ReviewID INT AUTO_INCREMENT PRIMARY KEY,
  ClientName VARCHAR(100) NOT NULL,
  Rating TINYINT NOT NULL,
  ReviewComment TEXT NOT NULL,
  ReviewDate TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ApprovalStatus ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
  CONSTRAINT chk_review_rating CHECK (Rating BETWEEN 1 AND 5),
  INDEX idx_reviews_status_date (ApprovalStatus, ReviewDate),
  INDEX idx_reviews_rating (Rating)
) ENGINE=InnoDB;

-- 3. ClientInquiries
CREATE TABLE IF NOT EXISTS ClientInquiries (
  InquiryID INT AUTO_INCREMENT PRIMARY KEY,
  ReferenceCode VARCHAR(24) NOT NULL UNIQUE,
  FullName VARCHAR(120) NOT NULL,
  BusinessName VARCHAR(150) NULL,
  Email VARCHAR(150) NOT NULL,
  Phone VARCHAR(30) NOT NULL,
  ServiceRequired ENUM(
    'Excel Analytics',
    'SQL Analytics',
    'Power BI',
    'Python Analytics',
    'Statistical Analysis',
    'Data Analytics Consultancy',
    'Other'
  ) NOT NULL,
  ProjectBudget VARCHAR(80) NULL,
  ProjectDescription TEXT NOT NULL,
  PreferredContactMethod ENUM('WhatsApp', 'Email', 'Phone Call') NOT NULL DEFAULT 'WhatsApp',
  InquiryDate TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  InquiryStatus ENUM('Pending', 'Contacted', 'Completed', 'Spam') NOT NULL DEFAULT 'Pending',
  INDEX idx_inquiries_status_date (InquiryStatus, InquiryDate),
  INDEX idx_inquiries_service (ServiceRequired)
) ENGINE=InnoDB;

-- 4. Projects
CREATE TABLE IF NOT EXISTS Projects (
  ProjectID INT AUTO_INCREMENT PRIMARY KEY,
  ProjectTitle VARCHAR(150) NOT NULL,
  ProjectType ENUM('Demonstration Project', 'Client Engagement') NOT NULL DEFAULT 'Demonstration Project',
  ProjectDescription TEXT NOT NULL,
  BusinessProblem TEXT NOT NULL,
  ToolsUsed VARCHAR(255) NOT NULL,
  AnalyticalApproach TEXT NULL,
  KeyFindings TEXT NOT NULL,
  ImagePath VARCHAR(255) NULL,
  GitHubURL VARCHAR(255) NULL,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_projects_created (CreatedAt)
) ENGINE=InnoDB;

-- 5. ContactMessages
CREATE TABLE IF NOT EXISTS ContactMessages (
  MessageID INT AUTO_INCREMENT PRIMARY KEY,
  FullName VARCHAR(120) NOT NULL,
  Email VARCHAR(150) NOT NULL,
  Subject VARCHAR(180) NOT NULL,
  Message TEXT NOT NULL,
  SubmissionDate TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MessageStatus ENUM('Unread', 'Read', 'Archived') NOT NULL DEFAULT 'Unread',
  INDEX idx_messages_status_date (MessageStatus, SubmissionDate)
) ENGINE=InnoDB;