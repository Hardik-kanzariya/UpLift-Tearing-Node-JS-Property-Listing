const { default: mongoose } = require("mongoose")
const { ROLES } = require("../constants")

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        enum: [ROLES.ADMIN,ROLES.OWNER,ROLES.USER],
        default: 'user'
    },
    lastReviewedAt: {
        type: Date,
        default: null 
    },      // last review timestamp
    recentReviewCount: { 
        type: Number, 
        default: 0
    }  // count of reviews in the last hour
},{timestamps:true})

const User = mongoose.model("User",userSchema)

module.exports = User