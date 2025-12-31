const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const routes = express.Router();

routes.get("/user",analyticsController.userAnalytics)
routes.get("/inquiries",analyticsController.inquiryAnalytics)
routes.get("/properties",analyticsController.propertiesAnalytics)
routes.get("/wishlist",analyticsController.wishlistAnalytics)

module.exports = routes;