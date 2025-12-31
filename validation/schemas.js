const Joi = require("joi");
const { ROLES } = require("../constants");
const { verifyToken } = require("../middleware/auth.utils");

/* COMMON VALIDATOR MIDDLEWARE */
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        errors: error.details.map((err) => ({
          field: err.path.join("."),
          message: err.message,
        })),
      });
    }
    req.validatedData = value;
    next();
  };
};

/* USER SCHEMAS */
const userSignUpSchema = Joi.object({
  username: Joi.string().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string()
    .min(6)
    .pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .required()
    .messages({
      "string.pattern.base": "Password must contain at least one letter and one number",
    }),
  role: Joi.string().valid(ROLES.ADMIN, ROLES.OWNER, ROLES.USER).default("user"),
});

const userSignInSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().custom(async (val, helpers) => {
    try {
      await verifyToken(val);
      return val;
    } catch {
      return helpers.error("any.invalid", { message: "Invalid JWT Token" });
    }
  }),
  password: Joi.string().min(6).required(),
});

/* PROPERTY SCHEMA */
const propertySchema = Joi.object({
  ownerId: Joi.string().required(),
  title: Joi.string().min(3).max(100).required(),
  description: Joi.string().min(10).max(1000).required(),
  location: Joi.object({
    lat: Joi.number().min(-90).max(90).required(),
    long: Joi.number().min(-180).max(180).required(),
  }).required(),
  address: Joi.string().min(5).max(200).required(),
  price: Joi.number().min(0).required(),
  profileImage: Joi.string().required(),
  isActive: Joi.boolean().default(true),
});

const visibilitySchema = Joi.object({
  id: Joi.string().min(2).required().messages({
    "string.min": "id is required",
    "any.required": "id is required"
  }),
  active: Joi.boolean().required()
});

/* WISHLIST SCHEMA */
const wishlistSchema = Joi.object({
  userId: Joi.string().required(),
  propertyId: Joi.string().required(),
});

/* INQUIRY SCHEMA */
const inquirySchema = Joi.object({
  from: Joi.string().required(),
  to: Joi.string().disallow(Joi.ref("from")).required(),
  propertyId: Joi.string().required(),
  message: Joi.string().min(5).max(1000).required(),
});

/* OTP SCHEMA */
const otpSchema = Joi.object({
  otp: Joi.string().pattern(/^[0-9]{6}$/).required(),
  email: Joi.string().email().required(),
  userId: Joi.string().required(),
  purpose: Joi.string().required(),
});

/* REVIEW SCHEMA */
const reviewValidation = Joi.object({
  propertyId: Joi.string().required().messages({
    "string.empty": "Property ID is required",
  }),
  rating: Joi.number()
    .integer()
    .min(1)
    .max(10)
    .required()
    .messages({
      "number.base": "Rating must be a number",
      "number.min": "Rating must be at least 1",
      "number.max": "Rating cannot be more than 10",
      "any.required": "Rating is required",
    }),
  comment: Joi.string().min(5).max(500).optional().messages({
    "string.min": "Comment must be at least 5 characters",
    "string.max": "Comment cannot exceed 500 characters",
  }),
  isOwner: Joi.boolean().default(false),
});





module.exports = {
  validate,
  userSignUpSchema,
  userSignInSchema,
  resetPasswordSchema,
  propertySchema,
  wishlistSchema,
  inquirySchema,
  otpSchema,
  visibilitySchema, 
  reviewValidation
};

