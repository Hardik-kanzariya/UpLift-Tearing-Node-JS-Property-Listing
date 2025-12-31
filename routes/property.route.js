const express = require('express');
const PropertyController = require('../controllers/property.controller');
const {verifyToken} = require('../middleware/auth.utils');
const uploadImage = require('../middleware/uploadImage');
const { validate , visibilitySchema } = require('../validation/schemas');
const { otpSchema } = require('../validation/schemas');
const routes = express.Router();

// ✅ Public routes
routes.get("/", PropertyController.getAllProperties);
routes.get("/:id", PropertyController.getPropertyById);

// ✅ Protected routes (need login)
routes.post( "/",verifyToken,uploadImage.single("profileImage"),PropertyController.addProperty);
routes.put("/:id",verifyToken,uploadImage.single("profileImage"),PropertyController.updateProperty);
routes.delete("/:id", verifyToken, PropertyController.deleteProperty);
routes.patch("/visibility", verifyToken, validate(visibilitySchema), PropertyController.changeVisibility);
routes.get("/owner/me", verifyToken, PropertyController.getAllPropertiesOfOwner);


module.exports = routes;