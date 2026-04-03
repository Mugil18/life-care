// index.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import db from './db.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const uploadDir = 'public/uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir)
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        cb(null, uniqueSuffix + '-' + file.originalname)
    }
});
const upload = multer({ storage: storage });
app.use('/uploads', express.static(uploadDir));

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'secret';

// --- AUTH ENDPOINTS ---

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const [users] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

        const user = users[0];
        if (user.is_active === 0) return res.status(401).json({ error: 'Account disabled' });
        
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '1d' });
        res.json({ token, user: { id: user.id, email: user.email, name: user.display_name, role: user.role, module_access: user.module_access, is_active: user.is_active } });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/users/:id/role', async (req, res) => {
    const { role } = req.body;
    try {
        await db.execute('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- UPLOAD ENDPOINT ---
app.post('/api/upload', upload.array('files', 6), (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded.' });
        }
        const fileUrls = req.files.map(f => `/uploads/${f.filename}`);
        res.json({ urls: fileUrls });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- ADMIN ENDPOINTS ---
app.post('/api/users', async (req, res) => {
    const { email, password, display_name, role, module_access, is_active } = req.body;
    try {
        const password_hash = await bcrypt.hash(password, 10);
        await db.execute('INSERT INTO users (id, email, password_hash, display_name, role, module_access, is_active) VALUES (UUID(), ?, ?, ?, ?, ?, ?)', 
            [email, password_hash, display_name, role || 'user', module_access ? JSON.stringify(module_access) : null, is_active !== false]);
        res.status(201).json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/users', async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT id, email, display_name, role, module_access, is_active, created_at FROM users ORDER BY created_at DESC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/users/:id', async (req, res) => {
    const { role, is_active, module_access } = req.body;
    try {
        await db.execute('UPDATE users SET role = ?, is_active = ?, module_access = ? WHERE id = ?', 
            [role, is_active, module_access ? JSON.stringify(module_access) : null, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- RECORDS ENDPOINTS ---

app.get('/api/records', async (req, res) => {
    try {
        const moduleType = req.query.module_type;
        let query = 'SELECT * FROM records ORDER BY created_at DESC';
        let params = [];
        if (moduleType) {
            query = 'SELECT * FROM records WHERE module_type = ? ORDER BY created_at DESC';
            params = [moduleType];
        }
        const [rows] = await db.execute(query, params);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/records/next-certificate-number', async (req, res) => {
    try {
        // Look for LC-CERT-, LC-, and CERT- to find the highest number
        // Extract the numerical part from the end of the string
        const [rows] = await db.execute('SELECT certificate_number FROM records WHERE certificate_number REGEXP "[0-9]+$" ORDER BY CAST(REGEXP_REPLACE(certificate_number, "^[^0-9]+", "") AS UNSIGNED) DESC LIMIT 1');
        
        if (rows.length === 0) {
            return res.json({ nextNumber: 'LC-CERT-472261' });
        }

        const lastNumStr = rows[0].certificate_number;
        const match = lastNumStr.match(/(\d+)$/);
        if (match) {
            const nextVal = parseInt(match[1], 10) + 1;
            const formatted = 'LC-CERT-' + nextVal.toString();
            return res.json({ nextNumber: formatted });
        }
        
        res.json({ nextNumber: 'LC-CERT-472261' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/records/next-employee-id', async (req, res) => {
    try {
        // Look for purely numeric badge IDs
        const [rows] = await db.execute('SELECT badge FROM records WHERE badge REGEXP "^[0-9]+$" ORDER BY CAST(badge AS UNSIGNED) DESC LIMIT 1');
        
        if (rows.length === 0) {
            // Default starting point based on user's example
            return res.json({ nextId: '2614374384' });
        }

        const lastId = rows[0].badge;
        const nextVal = (BigInt(lastId) + 1n).toString();
        res.json({ nextId: nextVal });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/records', async (req, res) => {
    const data = req.body;
    const id = crypto.randomUUID();
    
    try {
        // Uniqueness check
        let queryStr = 'SELECT id FROM records WHERE certificate_number = ?';
        let queryParams = [data.certificateNumber || ''];
        
        if (data.badge && data.badge.trim() !== '') {
            queryStr += ' OR badge = ?';
            queryParams.push(data.badge);
        }

        const [existing] = await db.execute(queryStr, queryParams);

        if (existing.length > 0) {
            return res.status(409).json({ error: 'Duplicate Certificate Number or Employee ID detected.' });
        }

        const [result] = await db.execute(
            'INSERT INTO records (id, name, badge, date, company, age, job_description, nationality, certificate_number, results, comments, created_by, category, photo_url, supporting_docs, module_type, form_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                id,
                data.name,
                data.badge || '',
                data.date,
                data.company || '', // Store name string
                data.age || null,
                data.jobDescription || '',
                data.nationality || '',
                data.certificateNumber || '',
                JSON.stringify({
                    ...data.results,
                    fitnessStatus: data.fitnessStatus,
                    doctorSelection: data.doctorSelection,
                    logoSelection: data.logoSelection
                }),
                data.comments || '',
                data.createdBy || 'anonymous',
                data.category || 'Corporate Employee',
                data.photoUrl || null,
                data.supportingDocs && data.supportingDocs.length > 0 ? JSON.stringify(data.supportingDocs) : null,
                data.module_type || 'company',
                data.form_data ? JSON.stringify(data.form_data) : null
            ]
        );
        res.status(201).json({ id, ...data });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/records/:id', async (req, res) => {
    const data = req.body;
    try {
        await db.execute(
            `UPDATE records SET name=?, badge=?, date=?, company=?, age=?, job_description=?, nationality=?, certificate_number=?, results=?, comments=?, category=?, photo_url=?, supporting_docs=?, module_type=?, form_data=? 
             WHERE id=?`,
            [
                data.name || 'Unknown', data.badge || '', data.date || null, data.company || '', data.age || null, 
                data.jobDescription || '', data.nationality || '', data.certificateNumber || '', 
                JSON.stringify({
                    ...data.results,
                    fitnessStatus: data.fitnessStatus,
                    doctorSelection: data.doctorSelection,
                    logoSelection: data.logoSelection
                }), 
                data.comments || '', 
                data.category || 'Corporate Employee',
                data.photoUrl || null,
                data.supportingDocs && data.supportingDocs.length > 0 ? JSON.stringify(data.supportingDocs) : null,
                data.module_type || 'company',
                data.form_data ? JSON.stringify(data.form_data) : null,
                req.params.id
            ]
        );
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/records/:id', async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM records WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/records/:id', async (req, res) => {
    try {
        await db.execute('DELETE FROM records WHERE id = ?', [req.params.id]);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- COMPANIES ENDPOINTS ---

app.get('/api/companies', async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM companies ORDER BY name ASC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/companies', async (req, res) => {
    const { name, createdBy } = req.body;
    const id = crypto.randomUUID();
    try {
        await db.execute('INSERT INTO companies (id, name, created_by) VALUES (?, ?, ?)', [id, name, createdBy]);
        res.status(201).json({ id, name });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/companies/:id', async (req, res) => {
    try {
        await db.execute('DELETE FROM companies WHERE id = ?', [req.params.id]);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
