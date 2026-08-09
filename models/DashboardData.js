const mongoose = require('mongoose');

const DashboardDataSchema = new mongoose.Schema({
    applications: { type: Number, required: true, default: 0 },
    OAs: { type: Number, required: true, default: 0 },
    problemsSolved: { type: Number, required: true, default: 0 },
    averageScore: { type: Number, required: true, default: 0 },
    updatedAt: { type: Date, default: Date.now }
});

const DashboardData = mongoose.model('DashboardData', DashboardDataSchema);
module.exports = DashboardData;