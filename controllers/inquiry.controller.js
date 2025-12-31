const mongoose = require("mongoose");
const Inquiry = require("../models/inquiry.model");
const Property = require("../models/property.model");


//  Send message
exports.sendMessage = async (req, res) => {
    try {
        const { from, to, propertyId, message } = req.body;

        // validate ids
        if (![from, to, propertyId].every(id => mongoose.Types.ObjectId.isValid(id))) {
            return res.status(400).json({ message: "Invalid IDs" });
        }

        const newMsg = await Inquiry.create({
            propertyId,
            from,
            to,
            message
        });

        if (!newMsg) {
            return res.status(400).json({ message: "Failed to send message" });
        }

        res.status(201).json({ message: "Message sent successfully", newMsg });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

//  Get messages
 exports.getMessages = async (req, res) => {
    try {
        let { propertyId, from, to } = req.body;
        //  Trim and validate IDs
        propertyId = propertyId?.trim();
        from = from?.trim();
        to = to?.trim();
        if (!propertyId || !from || !to) {
            return res.status(400).json({ message: "All IDs are required" });
        }
        if (![propertyId, from, to].every(id => mongoose.Types.ObjectId.isValid(id))) {
            return res.status(400).json({ message: "Invalid ObjectId" });
        }
        const property = await Property.findById(propertyId);
        if (!property) {
            return res.status(404).json({ message: "Property not found" });
        }
        //  Fetch chat (specific to property + users)
        const chat = await Inquiry.find({
            propertyId,
            $or: [
                { from, to },
                { from: to, to: from }
            ]
        })
            .populate("from")
            .populate("to")
            .populate("propertyId");

        if (!chat || chat.length === 0) {
            return res.status(404).json({ message: "Chat not found" });
        }

        res.status(200).json({
            message: "Chat fetched successfully",
            chat
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
};

// Update message

exports.updateMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    if (!req.user) return res.status(401).json({ message: "Unauthorized" });
    if (!message) return res.status(400).json({ message: "Message content is required" });
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid object id" });

    // Correct ObjectId conversion
    const messageId = new mongoose.Types.ObjectId(id);
    const userId = new mongoose.Types.ObjectId(req.user._id);


    const filter = req.user.role === 'admin'
  ? { _id: messageId } // admin can update any
  : { 
      _id: messageId, 
      $or: [
        { from: userId }, // sender
        { to: userId }    // receiver
      ] 
    };

    const updatedMessage = await Inquiry.findOneAndUpdate(
      filter,
      { message },
      { new: true }
    );

    if (!updatedMessage) {
      return res.status(404).json({ message: "Message not found or no permission" });
    }

    res.status(200).json({
      message: "Message updated successfully",
      data: updatedMessage
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};
// Delete message
exports.deleteMessage = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid ObjectId" });
        }

        const existingMessage = await Inquiry.findById(id);
        if (!existingMessage) {
            return res.status(404).json({ message: "Message not found" });
        }

        // permission check
        if (req.user.role !== "admin" && existingMessage.from.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "You do not have permission to delete this message" });
        }

        await Inquiry.findByIdAndDelete(id);

        res.status(200).json({ message: "Message deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
