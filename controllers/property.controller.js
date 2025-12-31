const Property = require("../models/property.model");
const uploadImage = require("../middleware/uploadImage");
const mongoose = require("mongoose");


//  Create property (only owner or admin)
exports.addProperty = async (req, res) => {
  try {
    if (req.user.role !== "admin" && req.user.role !== "owner") {
      return res.status(403).json({ message: "Only owners or admins can add properties" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Image is required" });
    }

    const { title, description, address, price, lat, long } = req.body;

    const property = await Property.create({
      ownerId: req.user._id,
      title,
      description,
      profileImage: req.file.path ? `/${req.file.path}` : "",
      location: { lat, long },
      address,
      price,
    });
    res.status(201).json({message: "Property created successfully", property});
  } catch (error) {
    console.log("Error creating property:", error.message);
    res.status(500).json({ message: error.message });
  }
};


// Update property (admin or owner only)
exports.updateProperty = async (req, res) => {
  try {
    const { title, description, address, price, lat, long } = req.body;
    const { id } = req.params;

    // Find property by ID
    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    // Only admin or owner can update
    if (req.user.role !== "admin") {
      const isOwner = req.user._id.toString() === property.ownerId.toString();
      if (!isOwner) {
        return res.status(403).json({
          message: "You do not have permission to update this property",
        });
      }
    }
    // Update property
    const updatedProperty = await Property.findByIdAndUpdate(id, {
      title: title || property.title,
      description: description || property.description,
      address: address || property.address,
      price: price ? parseFloat(price) : property.price,
      location: {
        lat: lat ? parseFloat(lat) : property.location.lat,
        long: long ? parseFloat(long) : property.location.long,
      },
      profileImage: req.file ? `/${req.file.path}` : property.profileImage,
    }, { new: true });
    res.status(200).json({message: "Property updated successfully",property: updatedProperty});
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//  Delete property (admin or owner only)
exports.deleteProperty = async (req, res) => {
  try {
    const { id } = req.params;

    //  Validate ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid property ID" });
    }

    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    // Only admin or owner
    if (req.user.role !== "admin") {
      const isOwner = req.user._id.toString() === property.ownerId.toString();
      if (!isOwner) {
        return res.status(403).json({
          message: "You do not have permission to delete this property",
        });
      }
    }

    await Property.findByIdAndDelete(id);

    res.status(200).json({
      message: "Property deleted successfully",
      property,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//  Public: get all properties (with search, filter, pagination)
exports.getAllProperties = async (req, res) => {
  try {
    let {page = 1, limit = 10, search = "", sortBy = "asc", priceMin = 0, priceMax = Infinity} = req.query;

    page = parseInt(page);
    limit = parseInt(limit);
    const sortOrder = sortBy.toLowerCase() === "desc" ? -1 : 1;
    const regex = new RegExp(search, "i");

    const filter = {
      $or: [
        { title: { $regex: regex } },
        { description: { $regex: regex } },
        { address: { $regex: regex } },
      ],
      price: { $gte: priceMin, $lte: priceMax },
    };

    const startIndex = (page - 1) * limit;

    const [properties, totalCount] = await Promise.all([
      Property.find(filter)
        .skip(startIndex)
        .limit(limit)
        .sort({ title: sortOrder })
        .populate("ownerId"),
      Property.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalCount / limit);

    res.status(200).json({
      page,
      limit,
      totalPages,
      totalCount,
      properties,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//  Public: get property by ID
exports.getPropertyById = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if id is a valid MongoDB ObjectId
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ message: "Invalid property ID" });
    }

    const property = await Property.findById(id).populate("ownerId");
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    res.status(200).json({
      message: "Successfully fetched property",
      property,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// Change visibility (admin or owner only)
exports.changeVisibility = async (req, res) => {
  try {
    const { active, id } = req.body || {};
    console.log(req.body);

    if (id === undefined || active === undefined) {
      return res.status(400).json({ message: "id and active fields are required" });
    }

    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    if (req.user.role !== "admin") {
      const isOwner = req.user._id.toString() === property.ownerId.toString();
      if (!isOwner) {
        return res.status(403).json({ message: "You do not have permission to change visibility" });
      }
    }
    const updated = await Property.findByIdAndUpdate(id, { active }, { new: true });

    res.status(200).json({
      message: "Visibility updated successfully",
      updated,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//  Get all properties of logged-in owner
exports.getAllPropertiesOfOwner = async (req, res) => {
  try {
    let {page = 1,limit = 10,search = "",sortBy = "asc",priceMin = 0, priceMax = Infinity} = req.query;

    page = parseInt(page);
    limit = parseInt(limit);
    const sortOrder = sortBy.toLowerCase() === "desc" ? -1 : 1;
    const regex = new RegExp(search, "i");

    let filter = {
      $or: [
        { title: { $regex: regex } },
        { description: { $regex: regex } },
        { address: { $regex: regex } },
      ],
      price: { $gte: priceMin, $lte: priceMax },
    };

    if (req.user.role === "owner") {
      filter.ownerId = req.user._id.toString();
    }

    const startIndex = (page - 1) * limit;

    const [properties, totalCount] = await Promise.all([
      Property.find(filter)
        .skip(startIndex)
        .limit(limit)
        .sort({ title: sortOrder })
        .populate("ownerId"),
      Property.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalCount / limit);

    res.status(200).json({
      page,
      limit,
      totalPages,
      totalCount,
      properties,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

