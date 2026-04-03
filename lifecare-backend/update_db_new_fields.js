import db from './db.js';

async function updateDb() {
    try {
        console.log('Adding columns to records table...');
        try { await db.execute('ALTER TABLE records ADD COLUMN category VARCHAR(50) DEFAULT "Corporate Employee" AFTER date'); } catch(e) { console.log('Column category might already exist'); }
        try { await db.execute('ALTER TABLE records ADD COLUMN photo_url VARCHAR(255) AFTER category'); } catch(e) { console.log('Column photo_url might already exist'); }
        try { await db.execute('ALTER TABLE records ADD COLUMN supporting_docs JSON AFTER photo_url'); } catch(e) { console.log('Column supporting_docs might already exist'); }
        console.log('Database updated successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error updating DB:', error);
        process.exit(1);
    }
}

updateDb();
