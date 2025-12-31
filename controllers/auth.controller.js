const User = require("../models/user.model");
const bcrypt = require("bcrypt");
const { sendToken } = require("../middleware/auth.utils");

exports.registerUser = async (req, res) => {
  try {
    let user = await User.findOne({email: req.body.email});
    if (user) {
      return res.json({status: 400, message: "User already exists With this email"});
    }
    let hashPassword = await bcrypt.hash(req.body.password, 10);
    user = await User.create({...req.body, password: hashPassword});
    await sendToken(user._id, res);
    return res.json({ status: 200, message: "User registered successfully" });
  } catch (error) {
    console.log(error);
    res.json({message: "Server Error", status: 500})
  }
}

exports.loginUser = async (req, res) => {
  try {
    let user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res.json({ status: 400, message: "Invalid Email" });
    }
    let isMatch = await bcrypt.compare(req.body.password, user.password);
    if (!isMatch) {
      return res.json({ status: 400, message: "Invalid Password" });
    }
    const token = await sendToken(user._id, res);
    return res.json({ status: 200, message: "Login successful", token });
  } catch (error) {
    console.log(error);
    res.json({ message: "Server Error", status: 500 });
  }
};

exports.logoutUser = async (req, res) => {
  try {
    // Invalidate the token on client side by removing it
    res.clearCookie('token').status(200).json({ message: "successfully logged out" })
  } catch (error) {
    console.log(error);
    res.json({ message: "Server Error", status: 500 });
  }
};

