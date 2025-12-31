const mongoose = require("mongoose");

const dbconnect = () => {
    mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB Connected'))
.catch(err => console.error('❌ MongoDB connection error:', err));
};

module.exports = dbconnect();