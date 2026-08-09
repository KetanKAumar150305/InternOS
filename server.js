const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// ============================================
// POSTGRESQL CONNECTION
// ============================================
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

// Test database connection
pool.connect((err, client, release) => {
    if (err) {
        console.error('❌ Database connection error:', err.stack);
    } else {
        console.log('✅ PostgreSQL Connected');
        release();
    }
});

// ============================================
// MIDDLEWARE
// ============================================
app.use(cors());
app.use(express.json());
app.use(express.static('frontend'));

console.log('✅ Middleware loaded');

// ============================================
// JWT SECRET
// ============================================
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// ============================================
// AUTH ROUTES
// ============================================

// REGISTER
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        const checkUser = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (checkUser.rows.length > 0) {
            return res.status(400).json({ success: false, message: 'User already exists' });
        }
        
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        const result = await pool.query(
            'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email',
            [name, email, hashedPassword]
        );
        
        const user = result.rows[0];
        
        await pool.query(
            'INSERT INTO dashboard_data ("userId", applications, oas, problems_solved, average_score) VALUES ($1, 0, 0, 0, 0)',
            [user.id]
        );
        
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                dashboardData: { applications: 0, OAs: 0, problemsSolved: 0, averageScore: 0 }
            }
        });
    } catch (error) {
        console.error('❌ Register error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// LOGIN
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }
        
        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }
        
        const dashboardResult = await pool.query('SELECT * FROM dashboard_data WHERE "userId" = $1', [user.id]);
        const dashboardData = dashboardResult.rows[0] || { applications: 0, oas: 0, problems_solved: 0, average_score: 0 };
        
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                dashboardData: {
                    applications: dashboardData.applications || 0,
                    OAs: dashboardData.oas || 0,
                    problemsSolved: dashboardData.problems_solved || 0,
                    averageScore: dashboardData.average_score || 0
                }
            }
        });
    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET ME
app.get('/api/auth/me', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }
        
        const decoded = jwt.verify(token, JWT_SECRET);
        const result = await pool.query('SELECT id, name, email FROM users WHERE id = $1', [decoded.userId]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        
        const user = result.rows[0];
        const dashboardResult = await pool.query('SELECT * FROM dashboard_data WHERE "userId" = $1', [user.id]);
        const dashboardData = dashboardResult.rows[0] || { applications: 0, oas: 0, problems_solved: 0, average_score: 0 };
        
        res.json({
            success: true,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                dashboardData: {
                    applications: dashboardData.applications || 0,
                    OAs: dashboardData.oas || 0,
                    problemsSolved: dashboardData.problems_solved || 0,
                    averageScore: dashboardData.average_score || 0
                }
            }
        });
    } catch (error) {
        console.error('❌ Get me error:', error);
        res.status(401).json({ success: false, message: 'Invalid token' });
    }
});

// UPDATE DASHBOARD
app.put('/api/auth/dashboard', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }
        
        const decoded = jwt.verify(token, JWT_SECRET);
        const { applications, OAs, problemsSolved, averageScore } = req.body;
        
        await pool.query(
            'UPDATE dashboard_data SET applications = $1, oas = $2, problems_solved = $3, average_score = $4 WHERE "userId" = $5',
            [applications, OAs, problemsSolved, averageScore, decoded.userId]
        );
        
        res.json({
            success: true,
            message: 'Dashboard updated successfully',
            dashboardData: { applications, OAs, problemsSolved, averageScore }
        });
    } catch (error) {
        console.error('❌ Update error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// ============================================
// APPLICATION CRUD ROUTES
// ============================================

// CREATE Application
app.post('/api/applications', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }
        
        const decoded = jwt.verify(token, JWT_SECRET);
        const { company, position, status, notes, link } = req.body;
        
        const result = await pool.query(
            'INSERT INTO applications ("userId", company, position, status, notes, link) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [decoded.userId, company, position, status || 'Applied', notes || '', link || '']
        );
        
        res.status(201).json({
            success: true,
            message: 'Application added successfully',
            application: result.rows[0]
        });
    } catch (error) {
        console.error('❌ Create application error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET ALL Applications
app.get('/api/applications', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }
        
        const decoded = jwt.verify(token, JWT_SECRET);
        const result = await pool.query('SELECT * FROM applications WHERE "userId" = $1 ORDER BY "createdAt" DESC', [decoded.userId]);
        
        res.json({
            success: true,
            count: result.rows.length,
            applications: result.rows
        });
    } catch (error) {
        console.error('❌ Get applications error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// UPDATE Application
app.put('/api/applications/:id', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }
        
        const decoded = jwt.verify(token, JWT_SECRET);
        const { company, position, status, notes, link } = req.body;
        const id = req.params.id;
        
        const result = await pool.query(
            'UPDATE applications SET company = $1, position = $2, status = $3, notes = $4, link = $5, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $6 AND "userId" = $7 RETURNING *',
            [company, position, status, notes, link, id, decoded.userId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }
        
        res.json({
            success: true,
            message: 'Application updated successfully',
            application: result.rows[0]
        });
    } catch (error) {
        console.error('❌ Update application error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// DELETE Application
app.delete('/api/applications/:id', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }
        
        const decoded = jwt.verify(token, JWT_SECRET);
        const id = req.params.id;
        
        const result = await pool.query(
            'DELETE FROM applications WHERE id = $1 AND "userId" = $2 RETURNING id',
            [id, decoded.userId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }
        
        res.json({
            success: true,
            message: 'Application deleted successfully'
        });
    } catch (error) {
        console.error('❌ Delete application error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// ============================================
// DASHBOARD ROUTES (Public)
// ============================================

app.get('/api/dashboard', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM dashboard_data ORDER BY id DESC LIMIT 1');
        const data = result.rows[0] || { applications: 125, oas: 31, problems_solved: 286, average_score: 74 };
        res.json({
            applications: data.applications || 125,
            OAs: data.oas || 31,
            problemsSolved: data.problems_solved || 286,
            averageScore: data.average_score || 74
        });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ error: 'Failed to fetch data' });
    }
});

app.post('/api/dashboard', async (req, res) => {
    try {
        const { applications, OAs, problemsSolved, averageScore } = req.body;
        await pool.query(
            'INSERT INTO dashboard_data (applications, oas, problems_solved, average_score) VALUES ($1, $2, $3, $4)',
            [applications, OAs, problemsSolved, averageScore]
        );
        res.json({ success: true, message: 'Data updated successfully' });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ error: 'Failed to update data' });
    }
});

// ============================================
// HEALTH CHECK
// ============================================

app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Server is running!',
        timestamp: new Date().toISOString()
    });
});

app.get('/api/test', (req, res) => {
    res.json({ message: 'Server is working!' });
});

// ============================================
// START SERVER
// ============================================

app.listen(port, () => {
    console.log(`🚀 Server running on http://localhost:${port}`);
    console.log(`📡 Health: http://localhost:${port}/api/health`);
});