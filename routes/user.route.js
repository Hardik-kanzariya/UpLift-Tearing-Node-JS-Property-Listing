const express = require('express');
const userController = require('../controllers/user.controller'); 
const {verifyToken, authorizeRoles} = require('../middleware/auth.utils'); 
const { ROLES } = require('../constants');
const routes = express.Router();

routes.get("/get-all",verifyToken,userController.getUserAll);
routes.get('/', userController.getUser);
routes.get("/get/:id", userController.getUserById)
routes.get("/all", authorizeRoles('admin'), userController.getAllUsers)
routes.get('/profile', verifyToken, userController.getUserProfile);

// Get review stats for logged-in user
routes.get("/profile/review-stats", verifyToken, userController.getUserProfile);

routes.put('/update/:id', verifyToken, userController.updateUser);
routes.delete('/delete/:id', authorizeRoles('admin'), verifyToken, userController.deleteUser);

routes.post('/send-email-otp', verifyToken, userController.sendEmailOtp);
routes.post('/verify-email', verifyToken, userController.verifyEmail);
routes.post('/send-reset-password-email', verifyToken, userController.sendResetPasswordEmail);
routes.post('/reset-password', verifyToken, userController.resetPassword);

module.exports = routes;