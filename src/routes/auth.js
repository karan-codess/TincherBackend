import express from "express";
import validate from "../utils/validate.js";
import { User } from "../models/user.js";
const authRouter = express.Router();
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import nodemailer from "nodemailer";
import crypto from "crypto";
import { genOtp, hashOtp } from "../utils/genOtp.js";
import { sendEmail } from "../utils/sendEmail.js";
import validator from "validator";
import authentication from "../middle/authe.js";

// const transporter=nodemailer.createTransport({
//   service: "gmail",
//   auth: {
//     user: process.env.EMAIL_USER,
//     pass: process.env.EMAIL_PASS,
//   },
// })

authRouter.post("/signup", async (req, res) => {
  try {
    validate(req);
    const { fName, lName, email, password } = req.body;
    const lowerEmail = email.toLowerCase();
    const firstName = fName.trim();
    const LastName = lName.trim();

    const isUser = await User.findOne({ email: lowerEmail });
    if (isUser) {
      return res.status(409).json({
        message: "You are Already registerd.Please go to login page...",
      });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = new User({
      fName: firstName,
      lName: LastName,
      email: lowerEmail,
      password: hashed,
    });

    await user.save();
    const token = await jwt.sign({ _id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });
    res.cookie("token", token, {
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    return res
      .status(200)
      .json({ message: "User added successfully...", user });
  } catch (err) {
    return res.status(400).json({
      message: err.message,
    });
  }
});

authRouter.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    // if (!email || !password) {
    //   return res.status(400).json({message:"Email and password are required"});
    // }

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        message: "Enter valid email and password...",
      });
    }
    if (!email.trim() || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const lowerEmail = email.trim().toLowerCase();
    if (!validator.isEmail(lowerEmail)) {
      return res.status(400).json({
        message: "Invalid email format",
      });
    }

    const user = await User.findOne({ email: lowerEmail });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password..." });
    }
    const isPassValid = await bcrypt.compare(password, user.password);
    if (isPassValid) {
      const token = await jwt.sign({ _id: user._id }, process.env.JWT_SECRET, {
        expiresIn: "7d",
      });
      res.cookie("token", token, {
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });
      return res.status(200).json({ message: "Login Successfull...", user });
    } else {
      return res.status(400).json({ message: "Invalid email or password..." });
    }
    // console.log(user);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

authRouter.post("/logout", authentication, async (req, res) => {
  // res.cookie("token",null,{
  //   expires:new Date(Date.now())
  // })

  res.clearCookie("token");
  return res.status(200).json({
    message: "Logout successfully....",
  });
});

authRouter.post("/send-otp", async (req, res) => {
  try {
    const { email } = req.body;
    // if (!email) {
    //   throw new Error("Email is required...");
    // }
    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({ message: "Enter valid email" });
    }
    const lowerEmail = email.trim().toLowerCase();
    if (!validator.isEmail(lowerEmail)) {
      return res.status(400).json({
        message: "Invalid email format",
      });
    }

    const user = await User.findOne({ email: lowerEmail });
    if (!user) {
      return res
        .status(400)
        .json({ message: "User not found with this email" });
    }

    const otp = genOtp();

    const hashedOTP = hashOtp(otp);

    user.forgetPasswordOTP = hashedOTP;

    user.forgetPasswordOTPExpires = Date.now() + 5 * 60 * 1000;

    await user.save();

    try {
      await sendEmail({
        to: user.email,
        subject: "Tincher Password Reset OTP",
        text: `Your password reset OTP is ${otp}. It is valid for 5 minutes.`,
        html: `<h2>Password Reset</h2><p>Your OTP is:</p><h1>${otp}</h1><p>This OTP is valid for 5 minutes.</p>`,
      });
    } catch (error) {
      user.forgetPasswordOTP = undefined;
      user.forgetPasswordOTPExpires = undefined;
      await user.save();
      return res.status(503).json({
        message: "Unable to send OTP.",
      });
    }
    const sessionToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      {
        expiresIn: "5m",
      },
    );

    res.cookie("passwordResetSession", sessionToken, {
      maxAge: 5 * 60 * 1000,
      path: "/auth",
    });

    return res.status(200).json({
      message: "If email is registered, OTP will be sent",
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

authRouter.post("/verify-otp", async (req, res) => {
  try {
    const { otp } = req.body;
    if (!otp) {
      return res.status(400).json({
        message: "OTP is required",
      });
    }
    if (typeof otp !== "string" || !otp.trim()) {
      return res.status(400).json({ message: "Enter valid otp" });
    }

    const token = req.cookies.passwordResetSession;
    if (!token) {
      return res.status(400).json({ message: "Please request OTP first" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(400).json({ message: "user not found" });
    }
    if (!user.forgetPasswordOTP || !user.forgetPasswordOTPExpires) {
      return res.status(400).json({ message: "Please request OTP first" });
    }
    if (user.forgetPasswordOTPExpires.getTime() <= Date.now()) {
      user.forgetPasswordOTP = undefined;
      user.forgetPasswordOTPExpires = undefined;
      await user.save();

      return res.status(400).json({ message: "OTP has expired" });
    }
    const hashedOTP = hashOtp(String(otp));

    // Step 6: Compare OTP
    if (hashedOTP !== user.forgetPasswordOTP) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    user.forgetPasswordOTP = undefined;
    user.forgetPasswordOTPExpires = undefined;

    await user.save();

    const resetSession = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      {
        expiresIn: "5m",
      },
    );

    res.cookie("passwordResetVerified", resetSession, {
      maxAge: 5 * 60 * 1000,
      path: "/auth",
    });

    res.clearCookie("passwordResetSession", {
      path: "/auth",
    });

    res.status(200).json({
      message: "OTP verified successfully...",
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

authRouter.post("/reset-password", async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (typeof newPassword !== "string" || !newPassword) {
      return res.status(400).json({
        message: "Password is required",
      });
    }

    const token = req.cookies.passwordResetVerified;
    if (!token) {
      return res.status(401).json({
        message: "Please verify OTP first",
      });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }
    if (!validator.isStrongPassword(newPassword)) {
      return res.status(400).json({
        message: "Password should be strong",
      });
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();
    res.clearCookie("passwordResetVerified", {
      path: "/auth",
    });

    res.status(200).json({
      message: "Password reset successfully...",
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

export default authRouter;
