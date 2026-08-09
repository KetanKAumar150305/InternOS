const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Application = require('../models/Application');

const JWT_SECRET = 'your-secret-key-change-this-in-production';

// ============================================
// MIDDLEWARE: Verify JWT Token
// ============================================
const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'No token provided'
        });
    }
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Invalid token'
        });
    }
};

// ============================================
// CREATE - Add a new application
// ============================================
router.post('/', verifyToken, async (req, res) => {
    try {
        const { company, position, status, notes, link } = req.body;
        
        const application = new Application({
            userId: req.userId,
            company,
            position,
            status: status || 'Applied',
            notes: notes || '',
            link: link || ''
        });
        
        await application.save();
        
        res.status(201).json({
            success: true,
            message: 'Application added successfully',
            application
        });
    } catch (error) {
        console.error('❌ Create application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create application',
            error: error.message
        });
    }
});

// ============================================
// READ - Get all applications for a user
// ============================================
router.get('/', verifyToken, async (req, res) => {
    try {
        const applications = await Application.find({ userId: req.userId })
            .sort({ appliedDate: -1 });
        
        res.json({
            success: true,
            count: applications.length,
            applications
        });
    } catch (error) {
        console.error('❌ Get applications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get applications',
            error: error.message
        });
    }
});

// ============================================
// READ - Get a single application by ID
// ============================================
router.get('/:id', verifyToken, async (req, res) => {
    try {
        const application = await Application.findOne({
            _id: req.params.id,
            userId: req.userId
        });
        
        if (!application) {
            return res.status(404).json({
                success: false,
                message: 'Application not found'
            });
        }
        
        res.json({
            success: true,
            application
        });
    } catch (error) {
        console.error('❌ Get application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get application',
            error: error.message
        });
    }
});

// ============================================
// UPDATE - Update an application
// ============================================
router.put('/:id', verifyToken, async (req, res) => {
    try {
        const { company, position, status, notes, link } = req.body;
        
        const application = await Application.findOne({
            _id: req.params.id,
            userId: req.userId
        });
        
        if (!application) {
            return res.status(404).json({
                success: false,
                message: 'Application not found'
            });
        }
        
        // Update fields
        if (company) application.company = company;
        if (position) application.position = position;
        if (status) application.status = status;
        if (notes !== undefined) application.notes = notes;
        if (link !== undefined) application.link = link;
        application.updatedAt = Date.now();
        
        await application.save();
        
        res.json({
            success: true,
            message: 'Application updated successfully',
            application
        });
    } catch (error) {
        console.error('❌ Update application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update application',
            error: error.message
        });
    }
});

// ============================================
// DELETE - Delete an application
// ============================================
router.delete('/:id', verifyToken, async (req, res) => {
    try {
        const application = await Application.findOne({
            _id: req.params.id,
            userId: req.userId
        });
        
        if (!application) {
            return res.status(404).json({
                success: false,
                message: 'Application not found'
            });
        }
        
        await Application.deleteOne({ _id: req.params.id });
        
        res.json({
            success: true,
            message: 'Application deleted successfully'
        });
    } catch (error) {
        console.error('❌ Delete application error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete application',
            error: error.message
        });
    }
});

module.exports = router;