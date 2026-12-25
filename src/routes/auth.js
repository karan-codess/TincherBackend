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
    const isUser = await User.findOne({ email });
    if (isUser) {
      throw new Error("You are Already registerd.Please go to login page...");
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = new User({
      fName,
      lName,
      email,
      password: hashed,
    });

    await user.save();
    const token = await jwt.sign({ _id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });
    res.cookie("token", token, {
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    res.send({ message: "User added successfully...", user });
  } catch (err) {
    res.status(400).send("Error : " + err.message);
  }
});

authRouter.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.send("Email and password are required");
    }

    const user = await User.findOne({ email });
    if (!user) {
      throw new Error("email id is not registered");
    }
    const isPassValid = await bcrypt.compare(password, user.password);
    if (isPassValid) {
      const token = await jwt.sign({ _id: user._id }, process.env.JWT_SECRET, {
        expiresIn: "7d",
      });
      res.cookie("token", token, {
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });
      res.send({ message: "Login Successfull...", user });
    } else {
      throw new Error("password is not correct");
    }
    // console.log(user);
  } catch (err) {
    res.status(400).send("Error : " + err.message);
  }
});

authRouter.post("/logout", async (req, res) => {
  // res.cookie("token",null,{
  //   expires:new Date(Date.now())
  // })

  res.clearCookie("token");
  res.send("Logout successfully....");
});

authRouter.post("/send-otp", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      throw new Error("Email is required...");
    }
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error("User not found with this email");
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
      res.clearCookie("passwordResetSession", {
        path: "/auth",
      });

      throw new Error("Unable to send OTP");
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

    res.status(200).json({
      message: "If email is registered, OTP will be sent",
    });
  } catch (error) {
    res.status(400).send("Error: " + error.message);
  }
});

authRouter.post("/verify-otp", async (req, res) => {
  try {
    const { otp } = req.body;
    if (!otp) {
      throw new Error("OTP are required");
    }
    const token = req.cookies.passwordResetSession;
    if (!token) {
      throw new Error("Please request OTP first");
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    if (!user) {
      throw new Error("Invalid email or OTP");
    }
    if (!user.forgetPasswordOTP || !user.forgetPasswordOTPExpires) {
      throw new Error("Please request OTP first");
    }
    if (user.forgetPasswordOTPExpires.getTime() <= Date.now()) {
      user.forgetPasswordOTP = undefined;
      user.forgetPasswordOTPExpires = undefined;
      await user.save();

      throw new Error("OTP has expired");
    }
    const hashedOTP = hashOtp(String(otp));

    // Step 6: Compare OTP
    if (hashedOTP !== user.forgetPasswordOTP) {
      throw new Error("Invalid OTP");
    }

    user.forgetPasswordOTP = undefined;
    user.forgetPasswordOTPExpires = undefined;

    await user.save();

    const resetSession = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      {
        expiresIn: "10m",
      },
    );

    res.cookie("passwordResetVerified", resetSession, {
      maxAge: 10 * 60 * 1000,
      path: "/auth",
    });

    res.clearCookie("passwordResetSession", {
      path: "/auth",
    });

    res.status(200).json({
      message: "OTP verified successfully",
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
    if (!newPassword) {
      throw new Error("fields are required");
    }

    const token = req.cookies.passwordResetVerified;
    if (!token) {
      throw new Error("Please verify OTP first");
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    if (!user) {
      throw new Error("user not found");
    }
    if (!validator.isStrongPassword(newPassword)) {
      throw new Error("Password should be strong");
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();
    res.clearCookie("passwordResetVerified", {
      path: "/auth",
    });

    res.status(200).json({
      message: "Password reset successfully",
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

export default authRouter;
