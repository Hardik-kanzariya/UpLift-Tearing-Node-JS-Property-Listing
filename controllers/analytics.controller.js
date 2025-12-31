const mongoose = require('mongoose');
const User = require('../models/user.model');
const Inquiry = require('../models/inquiry.model');
const Property = require('../models/property.model');
const Wishlist = require('../models/wishlist.model');


// User Analytics
exports.userAnalytics = async (req, res) => {
    try {
        // Overview Analytics
        const totalUsers = await User.countDocuments();
        const activeUsers = await User.countDocuments({ isActive: true });
        const admins = await User.countDocuments({ role: "admin" });
        const regularUsers = await User.countDocuments({ role: "user" });

        // Last 24 Hours Users
        const lastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const newUsers = await User.find({ createdAt: { $gte: lastDate } }).sort({ createdAt: -1 });
        return res.status(200).json({
            message: "User analytics fetched successfully",
            data: {
                overview: {totalUsers,activeUsers,admins,regularUsers},
                recent: {count: newUsers.length,users: newUsers}
            }
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({message: "Error fetching user analytics: " + error.message});
    }
};

// Inquiry Analytics
exports.inquiryAnalytics = async (req, res) => {
  try {
    const [total, open, closed] = await Promise.all([
      Inquiry.countDocuments(),Inquiry.countDocuments({ status: "open" }),
      Inquiry.countDocuments({ status: "closed" }),]);
    const lastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recent = await Inquiry.find({ createdAt: { $gte: lastDate } })
      .sort({ createdAt: -1 })
      .select("-__v");

    res.status(200).json({
      message: "Inquiry analytics fetched successfully",
      data: {
        overview: { total, open, closed },
        recent: { count: recent.length, inquiries: recent },
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Error: " + err.message });
  }
};

// Property Analytics
exports.propertiesAnalytics = async (req, res) => {
  try {
    // Overview counts parallelly fetch karo
    const [total, available, sold] = await Promise.all([
      Property.countDocuments(),Property.countDocuments({ status: "available" }),
      Property.countDocuments({ status: "sold" }),
    ]);

    // Last 24 hours properties
    const lastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recent = await Property.find({ createdAt: { $gte: lastDate } })
      .sort({ createdAt: -1 })
      .select("-__v"); // unnecessary field hataavi

    return res.status(200).json({
      message: "Property analytics fetched successfully",
      data: {
        overview: {
          totalProperties: total,
          availableProperties: available,
          soldProperties: sold,
        },
        recent: {
          count: recent.length,
          properties: recent,
        },
      },
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: "Error fetching property analytics: " + error.message });
  }
};

// Wishlist Analytics

exports.wishlistAnalytics = async (req, res) => {
  try {
    // Overview stats
    const [totalWishlistItems, uniqueUsersWithWishlist, uniquePropertiesInWishlist] = await Promise.all([
      Wishlist.countDocuments(),
      Wishlist.distinct("userId").then(users => users.length),
      Wishlist.distinct("propertyId").then(properties => properties.length),
    ]);

    // Recent wishlist items (last 24 hours)
    const lastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recent = await Wishlist.find({ createdAt: { $gte: lastDate } })
      .sort({ createdAt: -1 })
      .select("-__v");

    return res.status(200).json({
      message: "Wishlist analytics fetched successfully",
      data: {
        overview: { totalWishlistItems, uniqueUsersWithWishlist, uniquePropertiesInWishlist },
        recent: { count: recent.length, wishlists: recent },
      },
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: "Error fetching wishlist analytics: " + error.message });
  }
};
