import db from './db.js';

async function updateDb() {
    try {
        console.log('Updating users table...');
        try { await db.execute('ALTER TABLE users ADD COLUMN module_access JSON DEFAULT NULL AFTER role'); } catch(e) { console.log('Column module_access might already exist', e.message); }
        try { await db.execute('ALTER TABLE users ADD COLUMN is_active BOOLEAN DEFAULT TRUE AFTER module_access'); } catch(e) { console.log('Column is_active might already exist', e.message); }
        
        console.log('Updating records table...');
        try { await db.execute('ALTER TABLE records ADD COLUMN module_type VARCHAR(50) DEFAULT "company" AFTER category'); } catch(e) { console.log('Column module_type might already exist', e.message); }
        try { await db.execute('ALTER TABLE records ADD COLUMN form_data JSON AFTER module_type'); } catch(e) { console.log('Column form_data might already exist', e.message); }

        console.log('Database updated successfully for modular architecture!');
        process.exit(0);
    } catch (error) {
        console.error('Error updating DB:', error);
        process.exit(1);
    }
}

updateDb();
