const express = require('express');
const authRoutes = require('./authRoutes');
const settingRoutes = require('./settingRoutes');
const applicationRoutes = require('./applicationRoutes');
const importRoutes = require('./importRoutes');
const subsystemRoutes = require('./subsystemRoutes');
const deployRoutes = require('./deployRoutes');
const logRotateRoutes = require('./logRotateRoutes');
const dashboardRoutes = require('./dashboardRoutes'); // Import new routes
const gitRoutes = require('./gitRoutes'); // Import new routes
const startupRoutes = require('./startupRoutes'); // ADD THIS
const { authenticate } = require('../middlewares/authMiddleware');
const ApiError = require('../../utils/ApiError');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/settings', authenticate, settingRoutes);
router.use('/applications', authenticate, applicationRoutes);
router.use('/git', authenticate, gitRoutes);
// Add new routes
router.use('/import', authenticate, importRoutes);
router.use('/subsystems', authenticate, subsystemRoutes);
router.use('/deploys', authenticate, deployRoutes);
router.use('/dashboard', authenticate, dashboardRoutes);
// Add new routes
router.use('/log-rotate', authenticate, logRotateRoutes);
router.use('/startup', authenticate, startupRoutes); // ADD THIS

// Protected health check route example
router.get('/health', authenticate, (req, res) => {
    res.status(200).json({ status: 'ok', user: req.user, timestamp: new Date().toISOString() });
});
router.use('*', (req, res, next) => {
    next(ApiError.notFound('API route not found'));
});

module.exports = router;