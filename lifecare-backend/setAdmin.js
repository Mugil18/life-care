import mysql from 'mysql2/promise';

async function updateAdmin() {
    try {
        const db = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'lifecare_medical'
        });
        
        await db.query(`UPDATE users SET role = 'master_admin' WHERE email = 'ask4coders@gmail.com'`);
        const [rows] = await db.query('SELECT id, email, role, module_access FROM users');
        console.log(rows);
        
        db.end();
    } catch(e) {
        console.error(e);
    }
}
updateAdmin();
