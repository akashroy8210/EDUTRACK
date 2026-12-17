const express = require('express');
const router = express.Router();
const leetcodeController = require('./leetcode.controller');
const { authMiddleware } = require('../../middleware/auth.middleware');

// Optional auth helper for endpoints that can serve both guests and authenticated students
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const cookieToken = req.cookies?.token;
  if (authHeader || cookieToken) {
    return authMiddleware(req, res, next);
  }
  next();
}

// Public / Semi-public endpoints
router.get('/daily', optionalAuth, leetcodeController.getDailyProblem);
router.get('/user/:username', leetcodeController.getUserProfile);
router.get('/topics', leetcodeController.getDsaTopics);
router.get('/prep-guide', leetcodeController.getPrepGuide);
router.get('/problems', optionalAuth, leetcodeController.getTopicProblems);

// Authenticated endpoints
router.use(authMiddleware);

router.post('/connect', leetcodeController.connectAccount);
router.post('/daily/status', leetcodeController.updateDailyStatus);
router.get('/history', leetcodeController.getDailyHistory);

// Practice questions tracking & Solved Log
router.post('/practice/status', leetcodeController.updatePracticeStatus);
router.get('/practice/log', leetcodeController.getPracticeLog);
router.post('/practice/sync', leetcodeController.syncPracticeWithProfile);

module.exports = router;
