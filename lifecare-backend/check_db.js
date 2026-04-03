import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: 'c:/Users/mugi1/Desktop/life care -health checker/lifecare-medical/.env' });

async function checkDb() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASS,
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    });

    try {
        const [databases] = await pool.query('SHOW DATABASES');
        console.log('Databases:', databases);

        const [tables] = await pool.query('SHOW TABLES');
        console.log('Tables:', tables);

        const [users] = await pool.query('SELECT * FROM users');
        console.log('Users:', users);

        const [structure] = await pool.query('DESCRIBE users');
        console.log('Structure:', structure);
    } catch (error) {
        console.error('Error connecting to DB:', error.message);
    } finally {
        await pool.end();
    }
}

checkDb();
