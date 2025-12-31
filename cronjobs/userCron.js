const cron = require("node-cron");
const User = require("../models/user.model");
const Review = require("../models/review.model");
const Property = require("../models/property.model");

cron.schedule("0 * * * *", async () => {
  try {
    const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);

    // Get all properties
    const properties = await Property.find({}, "_id ownerId"); 
    for (const property of properties) {
      // Count reviews for this property
      const ownerReviewCount = await Review.countDocuments({
        propertyId: property._id,
        isOwner: true, // owner reviews only
        createdAt: { $gte: twelveHoursAgo } 
      });

      const userReviewCount = await Review.countDocuments({
        propertyId: property._id,
        isOwner: false, // normal user reviews
        createdAt: { $gte: twelveHoursAgo }
      });
      console.log(
        `Property ${property._id} - Owner Reviews: ${ownerReviewCount}, User Reviews: ${userReviewCount}`
      );
      await Property.findByIdAndUpdate(property._id, {
        ownerReviewCount,
        userReviewCount
      });
    }
    console.log("Cron Job: Property review counts updated ✅");
  } catch (err) {
    console.error("Cron Job Error:", err);
  }
});
