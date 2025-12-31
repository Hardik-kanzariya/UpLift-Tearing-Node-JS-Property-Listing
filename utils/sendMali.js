const nodemailer = require("nodemailer");
require('dotenv').config();

const transporter = nodemailer.createTransport({
  service: "gmail",
  port: 587,
  secure: false, 
  auth: {
    user: process.env.EMAIL_USER || 'hardikkanzariya620@gmail.com',
    pass: process.env.EMAIL_PASS || 'hjaiovhlogkvqjjq', 
  },
  tls: {
    rejectUnauthorized: false 
  }
});

exports.sendMail = async function (receiverEmail,message, subject) {
  try {
     await transporter.sendMail({
      from:  process.env.EMAIL_USER || 'hardikkanzariya620@gmail.com', 
      to: `${receiverEmail}`,
      subject,
      text: message,
      html: `<h3>Hello,</h3><p>${message}</p><p>This OTP is valid for 5 minutes.</p>`,
    });

    console.log("Password email sent successfully to:", receiverEmail);
     return true;
  } catch (error) {
    console.error("Error sending Password email:", error);
    return false;
  }
};
