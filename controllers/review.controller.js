const Review = require("../models/review.model");
const Property = require("../models/property.model");
const User = require("../models/user.model");

// ---------------------- CREATE REVIEW ----------------------
exports.createReview = async (req, res) => {
  try {
    const { propertyId, rating, comment, isOwner } = req.body;

    const property = await Property.findById(propertyId);
    if (!property) return res.status(404).json({ error: "Property not found" });

    const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
    const recentReview = await Review.findOne({
      reviewerId: req.user.id,
      propertyId,
      createdAt: { $gte: twelveHoursAgo }
    });
    if (recentReview) {
      return res.status(400).json({ error: "You can submit only one review per property in 12 hours." });
    }
    // Create new review
    const review = await Review.create({
      propertyId,
      reviewerId: req.user.id,
      rating,
      comment,
      isOwner
    });

    // Update user's recentReviewCount (last 12 hours)
    const recentCount = await Review.countDocuments({
      reviewerId: req.user.id,
      createdAt: { $gte: twelveHoursAgo }
    });
    await User.findByIdAndUpdate(req.user.id, {
      recentReviewCount: recentCount,
      lastReviewedAt: new Date()
    });

    res.status(201).json(review);
  } catch (err) {
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({ errors: messages });
    }
    res.status(500).json({ error: err.message });
  }
};

// ---------------------- GET REVIEW STATS BY PROPERTY ----------------------
exports.getReviewStats = async (req, res) => {
  try {
    const propertyId = req.params.id;

    // Fetch all reviews for this property and populate reviewer info
    const reviews = await Review.find({ propertyId }).populate("reviewerId", "username email");

    if (reviews.length === 0) {
      return res.json({
        averageRating: 0,
        ownerReviewCount: 0,
        userReviewCount: 0,
        ownerToUserRatio: "N/A",
        uniqueUserCount: 0,
        uniqueUsers: []
      });
    }

    // Calculate average rating
    const avgRating = parseFloat(
      (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2)
    );

    // Count reviews by owners vs normal users
    const ownerReviewCount = reviews.filter(r => r.isOwner).length;
    const userReviewCount = reviews.filter(r => !r.isOwner).length;
    const ownerToUserRatio = userReviewCount > 0 ? (ownerReviewCount / userReviewCount).toFixed(2) : "N/A";

    // Get unique users (ignore deleted users)
    const uniqueUsersMap = {};
    reviews.forEach(r => {
      if (r.reviewerId) {
        uniqueUsersMap[r.reviewerId._id] = {
          _id: r.reviewerId._id,
          username: r.reviewerId.username,
          email: r.reviewerId.email
        };
      }
    });
    const uniqueUsers = Object.values(uniqueUsersMap);

    res.json({
      averageRating: avgRating,
      ownerReviewCount,
      userReviewCount,
      ownerToUserRatio,
      uniqueUserCount: uniqueUsers.length,
      uniqueUsers
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ---------------------- GET ALL REVIEWS BY PROPERTY ----------------------
exports.getReviews = async (req, res) => {
  try {
    const propertyId = req.params.id;

    // Fetch all reviews for a property in descending order
    const reviews = await Review.find({ propertyId })
      .populate("reviewerId", "username email")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ---------------------- UPDATE REVIEW ----------------------
exports.updateReview = async (req, res) => {
  try {
    const reviewId = req.params.id;
    const review = await Review.findById(reviewId);
    if (!review) return res.status(404).json({ error: "Review not found" });

    if (review.reviewerId.toString() !== req.user.id)
      return res.status(403).json({ error: "Not authorized" });

    // Only allow specific fields to update
    const { rating, comment, isOwner } = req.body;
    const updateData = {};
    if (rating !== undefined) updateData.rating = rating;
    if (comment !== undefined) updateData.comment = comment;
    if (isOwner !== undefined) updateData.isOwner = isOwner;

    if (Object.keys(updateData).length === 0)
      return res.status(400).json({ error: "No valid fields to update" });

    const updatedReview = await Review.findByIdAndUpdate(reviewId, { $set: updateData }, { new: true });
    res.status(200).json(updatedReview);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ---------------------- DELETE REVIEW ----------------------
exports.deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ error: "Review not found" });

    if (review.reviewerId.toString() !== req.user.id)
      return res.status(403).json({ error: "Not authorized" });
    await Review.findByIdAndDelete(req.params.id);

    // Recalculate recent review count for this user (last 12 hours)
    const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
    const recentCount = await Review.countDocuments({
      reviewerId: review.reviewerId,
      createdAt: { $gte: twelveHoursAgo }
    });
    await User.findByIdAndUpdate(review.reviewerId, { recentReviewCount: recentCount });
    res.json({ message: "Review deleted successfully" });
  } catch (err) {res.status(500).json({ error: err.message })}
};
