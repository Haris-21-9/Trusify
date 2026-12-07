const express = require('express');
const router = express.Router();
const {
  getSentimentAnalytics,
  replyToReview,
} = require('../controllers/sentimentAnalyticsController');
const { deleteReviewCascade } = require('../controllers/databaseCleanupController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('admin', 'seller'));

router.get('/analytics', getSentimentAnalytics);
router.patch('/reviews/:reviewId/reply', replyToReview);
router.delete('/reviews/:reviewId', deleteReviewCascade);

module.exports = router;
