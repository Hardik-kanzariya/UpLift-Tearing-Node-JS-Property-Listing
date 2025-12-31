const mongoose = require('mongoose');
const wishlist = require('../models/wishlist.model');
const property = require('../models/property.model');


//  Add to wishlist
exports.addToWishlist = async (req, res) => {
    try {
        const { propertyId } = req.body;
        const userId = req.user._id;

        if (!propertyId) {
            return res.status(400).json({ message: "Property ID is required" });
        }

        // Validate MongoDB ObjectIds
        if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(propertyId)) {
            return res.status(400).json({ message: "Invalid ObjectId(s)" });
        }

        // Check if property already in wishlist
        const existing = await wishlist.findOne({ userId, propertyId });
        if (existing) {
            return res.status(400).json({ message: "Property already in wishlist" });
        }

        // Add new wishlist item
        const newItem = await wishlist.create({ userId, propertyId });
        res.status(201).json({message: "Property added to wishlist",data: newItem});
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to add to wishlist: " + error.message });
    }
};

//  Get user wishlist
exports.getWishlist = async (req, res) => {
    try {
        // Make sure req.user exists
        if (!req.user || !req.user._id) {
            return res.status(401).json({ message: "User not authenticated" });
        }
        const userId = req.user._id;

        // Extract query parameters
        let { page = 1, limit = 10, search = '', sortBy = 'asc', priceMin = 0, priceMax = Infinity } = req.query;
        page = parseInt(page);
        limit = parseInt(limit);
        const skip = (page - 1) * limit;
        const sortOrder = sortBy.toLowerCase() === 'desc' ? -1 : 1;

        // Build property filter
        const regex = new RegExp(search, 'i');
        const propertyMatch = {
            $or: [
                { title: { $regex: regex } },
                { description: { $regex: regex } },
                { address: { $regex: regex } }
            ],
            price: { $gte: Number(priceMin), $lte: Number(priceMax) }
        };

        // Query wishlist with populated properties
        const items = await wishlist.find({ userId })
            .populate({
                path: 'propertyId',
                match: propertyMatch
            });

        // Remove items where populate returned null
        const filteredItems = items.filter(item => item.propertyId);

        // Sort manually because sorting inside populate can be tricky
        filteredItems.sort((a, b) => {
            if (sortOrder === 1) return a.propertyId.price - b.propertyId.price;
            else return b.propertyId.price - a.propertyId.price;
        });

        // Pagination manually
        const paginatedItems = filteredItems.slice(skip, skip + limit);
        const totalCount = filteredItems.length;
        const totalPages = Math.ceil(totalCount / limit);

        if (!paginatedItems.length) {
            return res.status(404).json({ message: 'No wishlisted properties found' });
        }

        return res.status(200).json({
            message: 'Wishlist fetched successfully',
            page,
            limit,
            totalCount,
            totalPages,
            wishlist: paginatedItems
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Error fetching wishlist: ' + error.message });
    }
};

//  Remove from wishlist
exports.deleteWishlistItem = async (req, res) => {
    try {
        // 1 Ensure user is authenticated
        if (!req.user || !req.user._id) {
            return res.status(401).json({ message: "User not authenticated" });
        }

        const userId = req.user._id;
        const isAdmin = req.user.role === 'admin';
        const { wishlistId, propertyId } = req.body; // wishlistId for admin, propertyId for user

        // 2 Validate ObjectIds
        if (wishlistId && !mongoose.Types.ObjectId.isValid(wishlistId)) {
            return res.status(400).json({ message: "Invalid wishlist ID" });
        }
        if (propertyId && !mongoose.Types.ObjectId.isValid(propertyId)) {
            return res.status(400).json({ message: "Invalid property ID" });
        }

        let deletedItem;

        // 3 Admin deletion by wishlistId
        if (isAdmin && wishlistId) {
            deletedItem = await wishlist.findByIdAndDelete(wishlistId);
            if (!deletedItem) {
                return res.status(404).json({ message: "Wishlist not found" });
            }
        } 
        // 4 Normal user deletion by propertyId
        else if (propertyId) {
            deletedItem = await wishlist.findOneAndDelete({ userId, propertyId });
            if (!deletedItem) {
                return res.status(404).json({ message: "Property not found in your wishlist" });
            }
        } 
        // 5 Invalid request
        else {
            return res.status(400).json({ message: "Provide propertyId (user) or wishlistId (admin)" });
        }
        return res.status(200).json({
            message: "Wishlist item deleted successfully",
            data: deletedItem
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error deleting wishlist item: " + error.message });
    }
};