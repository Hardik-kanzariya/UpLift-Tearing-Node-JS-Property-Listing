const express = require('express');
const wishlistController = require('../controllers/wishlist.controller');
const {verifyToken} = require('../middleware/auth.utils');

const routes = express.Router();

routes.post('/add', verifyToken, wishlistController.addToWishlist);
routes.get('/', verifyToken, wishlistController.getWishlist);
routes.delete('/remove/:id', verifyToken, wishlistController.deleteWishlistItem);

module.exports = routes;