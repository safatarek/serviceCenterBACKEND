const express = require('express');
const {
    retrieveReviews,
    createReview
} = require('../controllers/reviewController');

const { verifyCustomer } = require('../middlewares/authMiddlewares');

const reviewRouter = express.Router();

reviewRouter.get('/', retrieveReviews); // all reviews (optional ?centerId=1)
reviewRouter.post('/', verifyCustomer, createReview); // customer reviews a center

module.exports = reviewRouter;
