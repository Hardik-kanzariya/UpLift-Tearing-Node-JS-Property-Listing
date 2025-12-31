const express = require("express");
const InquiryController = require("../controllers/inquiry.controller");
const {verifyToken} = require("../middleware/auth.utils");
const router = express.Router();

router.get("/", InquiryController.getMessages);
router.post("/send-message", InquiryController.sendMessage);
router.put("/:id", verifyToken, InquiryController.updateMessage);
router.delete("/:id", verifyToken, InquiryController.deleteMessage);

module.exports = router;
