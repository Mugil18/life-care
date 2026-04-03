// scripts/generate_production_sql.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function generateSQL() {
    const dataPath = path.resolve(__dirname, 'export.json');
    if (!fs.existsSync(dataPath)) {
        console.error('Error: scripts/export.json not found.');
        process.exit(1);
    }

    const allData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    let sql = '-- LifeCare Production Data Migration\n';
    sql += 'SET NAMES utf8mb4;\n';
    sql += 'SET FOREIGN_KEY_CHECKS = 0;\n\n';

    // --- COMPANIES ---
    if (allData.companies) {
        sql += '-- Companies\n';
        for (const company of allData.companies) {
            const createdAt = company.createdAt?.seconds ? new Date(company.createdAt.seconds * 1000).toISOString().slice(0, 19).replace('T', ' ') : new Date().toISOString().slice(0, 19).replace('T', ' ');
            sql += `INSERT IGNORE INTO companies (id, name, created_by, created_at) VALUES ('${company.id}', '${company.name.replace(/'/g, "''")}', '${company.createdBy || 'migrated'}', '${createdAt}');\n`;
        }
        sql += '\n';
    }

    // --- RECORDS ---
    if (allData.records) {
        sql += '-- Records\n';
        for (const record of allData.records) {
            const createdAt = record.createdAt?.seconds ? new Date(record.createdAt.seconds * 1000).toISOString().slice(0, 19).replace('T', ' ') : new Date().toISOString().slice(0, 19).replace('T', ' ');
            const results = JSON.stringify(record.results || {}).replace(/'/g, "''");
            const comments = (record.comments || '').replace(/'/g, "''");
            const name = (record.name || '').replace(/'/g, "''");
            const job = (record.jobDescription || '').replace(/'/g, "''");
            const nationality = (record.nationality || '').replace(/'/g, "''");
            
            sql += `INSERT IGNORE INTO records (id, name, badge, date, company, age, job_description, nationality, certificate_number, results, comments, created_by, created_at) 
VALUES ('${record.id}', '${name}', '${record.badge || ''}', '${record.date}', '${record.company.replace(/'/g, "''")}', ${record.age || 0}, '${job}', '${nationality}', '${record.certificateNumber || ''}', '${results}', '${comments}', '${record.createdBy || 'migrated'}', '${createdAt}');\n`;
        }
        sql += '\n';
    }

    // --- USERS ---
    if (allData.users) {
        sql += '-- Users\n';
        const defaultHash = await bcrypt.hash('LifeCare@2026', 10);
        for (const user of allData.users) {
            const name = (user.displayName || '').replace(/'/g, "''");
            sql += `INSERT IGNORE INTO users (id, email, password_hash, display_name, role) VALUES ('${user.id}', '${user.email}', '${defaultHash}', '${name}', '${user.role || 'staff'}');\n`;
        }
    }

    sql += '\nSET FOREIGN_KEY_CHECKS = 1;';

    fs.writeFileSync(path.resolve(__dirname, 'production_data.sql'), sql);
    console.log('Successfully generated scripts/production_data.sql');
}

generateSQL();
