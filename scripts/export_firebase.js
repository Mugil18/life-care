// scripts/export_firebase.js
import { initializeApp } from 'firebase/app';
import { 
    getFirestore, 
    collection, 
    getDocs 
} from 'firebase/firestore';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// 1. Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 2. Load environment variables
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const env = process.env;

// 3. Firebase Configuration
const firebaseConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const collections = ['users', 'companies', 'records', 'audit_logs'];

async function exportData() {
    const allData = {};

    for (const colName of collections) {
        console.log(`Exporting ${colName}...`);
        try {
            const colRef = collection(db, colName);
            const snapshot = await getDocs(colRef);
            allData[colName] = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            console.log(`Successfully exported ${allData[colName].length} documents from ${colName}.`);
        } catch (error) {
            console.error(`Error exporting ${colName}:`, error.message);
        }
    }

    const outputPath = path.resolve(__dirname, 'export.json');
    fs.writeFileSync(outputPath, JSON.stringify(allData, null, 2));
    console.log(`\nExport complete! Data saved to: ${outputPath}`);
    process.exit(0);
}

exportData();
