// scripts/import_mysql.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

// 1. Setup paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 2. Load env from lifecare-backend/.env
dotenv.config({ path: path.resolve(__dirname, '../lifecare-backend/.env') });

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
});

async function importData() {
    const dataPath = path.resolve(__dirname, 'export.json');
    if (!fs.existsSync(dataPath)) {
        console.error('Error: scripts/export.json not found. Run export_firebase.js first.');
        process.exit(1);
    }

    const allData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

    // --- IMPORT COMPANIES ---
    if (allData.companies) {
        console.log('Importing companies...');
        for (const company of allData.companies) {
            await pool.execute(
                'INSERT IGNORE INTO companies (id, name, created_by, created_at) VALUES (?, ?, ?, ?)',
                [company.id, company.name, company.createdBy || 'migrated', company.createdAt?.seconds ? new Date(company.createdAt.seconds * 1000) : new Date()]
            );
        }
    }

    // --- IMPORT RECORDS ---
    if (allData.records) {
        console.log('Importing records...');
        for (const record of allData.records) {
            await pool.execute(
                `INSERT IGNORE INTO records (id, name, badge, date, company, age, job_description, nationality, certificate_number, results, comments, created_by, created_at) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    record.id, record.name, record.badge, record.date, record.company, record.age,
                    record.jobDescription, record.nationality, record.certificateNumber,
                    JSON.stringify(record.results || {}), record.comments, record.createdBy || 'migrated',
                    record.createdAt?.seconds ? new Date(record.createdAt.seconds * 1000) : new Date()
                ]
            );
        }
    }

    // --- IMPORT USERS ---
    // Note: Since Firebase passwords aren't exported, we set a default password 'LifeCare@2026' for all users.
    // They should change it after first login.
    if (allData.users) {
        console.log('Importing users...');
        const defaultHash = await bcrypt.hash('LifeCare@2026', 10);
        for (const user of allData.users) {
            await pool.execute(
                'INSERT IGNORE INTO users (id, email, password_hash, display_name, role) VALUES (?, ?, ?, ?, ?)',
                [user.id, user.email, defaultHash, user.displayName, user.role || 'staff']
            );
        }
    }

    console.log('\nImport complete!');
    process.exit(0);
}

importData();
