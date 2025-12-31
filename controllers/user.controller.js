require("dotenv").config();
const User = require("../models/user.model");
const Otp = require("../models/otp.model");
const Review = require("../models/review.model"); 
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { sendMail } = require("../utils/sendMali");
const { isInvalidObjectIds } = require("../utils/idvalidation");

// Get Logged-in User
exports.getUser = async (req, res) => {
  await res.status(200).json({ user: req.user });
};

// Get User Profile with review stats
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    // Review stats for this user
    const totalReviews = await Review.countDocuments({ reviewerId: user._id }); // Total reviews by user
    const uniqueProperties = await Review.distinct("propertyId", { reviewerId: user._id }); // Number of unique properties reviewed
    const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000); // 12 hours ago timestamp
    const reviewsLast12Hours = await Review.countDocuments({ reviewerId: user._id, createdAt: { $gte: twelveHoursAgo } }); // Reviews in last 12 hours

    res.status(200).json({
      status: 200,
      message: "User profile fetched successfully",
      data: {
        ...user.toObject(),
        totalReviews, // total reviews
        propertiesReviewed: uniqueProperties.length, // unique properties count
        reviewsLast12Hours // reviews in last 12 hours
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server Error" });
  }
};

// Get all users (normal fetch)
exports.getUserAll = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    if (!users || users.length === 0) {
      return res.status(404).json({ message: "No users found" });
    }
    res.status(200).json({ message: "Users fetched successfully", data: users });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server Error" });
  }
};

// Get all users with pagination, search, admin view with review stats
exports.getAllUsers = async (req, res) => {
  try {
    let { search = "", emailVerified, role, sortBy = "asc", sortByCreatedAt = "asc", page = 1, limit = 10} = req.query;

    page = parseInt(page);
    limit = parseInt(limit);
    const sortOrder = sortBy.toLowerCase() === "desc" ? -1 : 1;
    const createdAtOrder = sortByCreatedAt.toLowerCase() === "desc" ? -1 : 1;
    const regex = new RegExp(search, "i");

    const filter = {
      $or: [
        { username: { $regex: regex } },
        { email: { $regex: regex } },
        { role: { $regex: regex } }
      ],
      role: { $nin: ["admin", "owner"] } // Exclude admin and owner by default
    };

    if (emailVerified !== undefined) {
      filter.emailVerified = emailVerified === "true";
    }
    if (role) {
      filter.role = role;
    }

    const skip = (page - 1) * limit;

    const [users, totalCount] = await Promise.all([
      User.find(filter)
        .sort({ username: sortOrder, createdAt: createdAtOrder })
        .skip(skip)
        .limit(limit)
        .select("-password"),
      User.countDocuments(filter)
    ]);

    if (users.length === 0) {
      return res.status(404).json({ message: "No users found" });
    }

    //  Add review stats per user for admin view
    const usersWithReviewStats = await Promise.all(users.map(async (user) => {
      const totalReviews = await Review.countDocuments({ reviewerId: user._id }); // Total reviews
      const uniqueProperties = await Review.distinct("propertyId", { reviewerId: user._id }); // Unique properties
      return {
        ...user.toObject(),
        totalReviews, //  Total reviews
        propertiesReviewed: uniqueProperties.length //  Properties reviewed
      };
    }));

    const totalPages = Math.ceil(totalCount / limit);

    res.status(200).json({
      message: "Users fetched successfully",
      page,
      limit,
      totalCount,
      totalPages,
      users: usersWithReviewStats
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Get Single User
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    if (isInvalidObjectIds([id])) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    const user = await User.findById(id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ message: "User fetched successfully", user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update User
exports.updateUser = async (req, res) => {
  try {
    const userId = req.params.id;
    const updates = req.body;
    const user = await User.findByIdAndUpdate(userId, updates, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ message: "User updated successfully", data: user });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server Error" });
  }
};

// Delete User
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    await User.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "User deleted successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server Error" });
  }
};
// Utility to generate 6-digit OTP
const generateOtp = () => Math.floor(100000 + Math.random() * 900000);

// Send Email OTP
exports.sendEmailOtp = async (req, res) => {
  try {
    if (!req.user || !req.user.email) {
      return res.status(400).json({ message: "User email not found" });
    }
    const otp = generateOtp();
    await Otp.findOneAndUpdate(
      { email: req.user.email },
      { otp, userId: req.user._id, email: req.user.email, purpose: "emailVerification", createdAt: Date.now() },
      { upsert: true, new: true }
    );
    const sent = await sendMail(req.user.email, `Your OTP is: ${otp}`, "Email Verification");
    if (!sent) return res.status(500).json({ message: "Failed to send OTP" });
    res.status(200).json({ message: "OTP sent to email" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// Verify Email OTP
exports.verifyEmail = async (req, res) => {
  try {
    let { otp } = req.body;
    otp = Number(otp);
    const record = await Otp.findOne({ userId: req.user._id, purpose: "emailVerification" });
    if (!record) return res.status(400).json({ message: "OTP not found or expired" });
    if (record.otp !== otp) return res.status(400).json({ message: "Invalid OTP" });

    await User.findByIdAndUpdate(req.user._id, { emailVerified: true });
    await Otp.deleteMany({ userId: req.user._id, purpose: "emailVerification" });
    res.status(200).json({ message: "Email verified successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server Error" });
  }
};

// Send Reset Password Email
exports.sendResetPasswordEmail = async (req, res) => {
  try {
    const token = generateOtp();
    await Otp.create({ userId: req.user._id, otp: token, email: req.user.email, purpose: "resetPassword" });
    const link = `${process.env.CLIENT_BASE_URL}/reset-password?token=${token}`;
    const sent = await sendMail(req.user.email, `Reset password link: ${link}`, "Reset Password");
    if (!sent) return res.status(500).json({ message: "Failed to send reset email" });
    res.status(200).json({ message: "Reset password email sent successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server Error" });
  }
};

// Reset Password
exports.resetPassword = async (req, res) => {
  try {
    let { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ message: "Token and password are required" });

    token = Number(token);
    if (isNaN(token)) return res.status(400).json({ message: "Invalid token format" });

    const record = await Otp.findOne({ userId: req.user._id, purpose: "resetPassword" });
    if (!record || record.otp !== token) return res.status(400).json({ message: "Invalid or expired token" });

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.findByIdAndUpdate(req.user._id, { password: hashedPassword });
    await Otp.deleteMany({ userId: req.user._id, purpose: "resetPassword" });

    res.status(200).json({ message: "Password updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server Error" });
  }
};
