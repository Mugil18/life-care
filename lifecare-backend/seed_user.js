import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config({ path: 'c:/Users/mugi1/Desktop/life care -health checker/lifecare-medical/.env' });

async function seedUser() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASS,
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    });

    const email = 'ask4coders@gmail.com';
    const password = 'password123';
    const displayName = 'Admin User';
    const role = 'admin';
    const id = crypto.randomUUID();

    try {
        console.log(`Hashing password for ${email}...`);
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        console.log('Checking if user already exists...');
        const [existing] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        
        if (existing.length > 0) {
            console.log('User already exists. Updating password...');
            await pool.query('UPDATE users SET password_hash = ?, display_name = ?, role = ? WHERE email = ?', 
                [passwordHash, displayName, role, email]);
        } else {
            console.log('Inserting new user...');
            await pool.query('INSERT INTO users (id, email, password_hash, display_name, role) VALUES (?, ?, ?, ?, ?)', 
                [id, email, passwordHash, displayName, role]);
        }
        
        console.log('User seeded successfully!');
    } catch (error) {
        console.error('Error seeding user:', error.message);
    } finally {
        await pool.end();
    }
}

seedUser();
