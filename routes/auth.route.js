const express = require('express');
const {verifyToken} = require('../middleware/auth.utils');
const { registerUser, loginUser, logoutUser,} = require('../controllers/auth.controller');
const userController = require('../controllers/user.controller');
const { validate, userSignUpSchema, userSignInSchema } = require('../validation/schemas');
const routes = express.Router();

routes.get('/all', verifyToken, userController.getAllUsers);
routes.post('/register', validate(userSignUpSchema), registerUser);
routes.post('/login', validate(userSignInSchema), loginUser);
routes.post('/logout', logoutUser);

module.exports = routes;