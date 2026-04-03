-- Database Schema for LifeCare Medical (MySQL)

-- 1. Users table (for Auth)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(128) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'staff',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Companies table
CREATE TABLE IF NOT EXISTS companies (
    id VARCHAR(128) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    created_by VARCHAR(128),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Records table
CREATE TABLE IF NOT EXISTS records (
    id VARCHAR(128) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    badge VARCHAR(100),
    date DATE,
    company VARCHAR(255),
    age INT,
    job_description TEXT,
    nationality VARCHAR(100),
    certificate_number VARCHAR(100),
    results JSON, -- Store test results as JSON object
    comments TEXT,
    created_by VARCHAR(128),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 4. Audit Logs table
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    action VARCHAR(50),
    record_id VARCHAR(128),
    user_id VARCHAR(128),
    user_email VARCHAR(255),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
