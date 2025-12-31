const express = require('express');
const reviewController = require('../controllers/review.controller');
const { verifyToken } = require('../middleware/auth.utils');
const { validate, reviewValidation } = require('../validation/schemas');

const routes = express.Router();

routes.post('/', verifyToken, validate(reviewValidation), reviewController.createReview);
routes.get('/:id/stats', verifyToken, reviewController.getReviewStats);
routes.get('/:id', verifyToken, reviewController.getReviews);
routes.put('/:id', verifyToken, validate(reviewValidation), reviewController.updateReview);
routes.delete('/:id', verifyToken, reviewController.deleteReview);

module.exports = routes;
