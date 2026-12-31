import express from "express";
import authentication from "../middle/authe.js";
import { User } from "../models/user.js";
import { validation } from "../utils/validate.js";
import upload from "../middle/upload.js";
import cloudinary from "../config/cloudinary.js";

const profileRouter = express.Router();
profileRouter.get("/view", authentication, async (req, res) => {
  try {
    const { user } = req;
    const userData = await User.findById(user._id).select("-password");
    if (!userData) {
      return res.status(404).json({
        message: "User not found",
      });
    }
    return res.status(200).json({
      message: "Profile fetched successfully",
      data: userData,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

profileRouter.get("/view/:userId", authentication, async (req, res) => {
  try {
    const { userId } = req.params;
    const userData = await User.findById(userId);
    if (!userData) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.status(200).json({
      message: "Profile fetched successfully",
      data: userData,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
});

profileRouter.patch("/edit", authentication, async (req, res) => {
  try {
    if (!validation(req)) {
      return res.status(400).json({ message: "Invalid Fields...." });
    }
    const { user } = req;
    const id = user._id;

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).length === 0
    ) {
      return res.status(400).json({
        message: "Please provide at least one field to update",
      });
    }
        if (!validation(req)) {
      return res.status(400).json({ message: "Invalid Fields...." });
    }

    const update = await User.findByIdAndUpdate(id, req.body, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!update) {
      return res.status(400).json({ message: "User not found..." });
    }
    return res.status(200).json({
      message: "Profile updated successfully",
      user: update,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

profileRouter.patch("/upload-photo",authentication,upload.single("photo"),async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Please select an image",
        });
      }
      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

      if (!allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({
          message: "Only JPG, PNG and WEBP images are allowed",
        });
      }
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "tincher/profile" },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          },
        );
        stream.end(req.file.buffer);
      });
      const updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { photoUrl: result.secure_url },
        // { new: true },
        { returnDocument: "after" },
      );
      return res.status(200).json({
        message: "Profile photo uploaded successfully",
        user: updatedUser,
      });
    } catch (error) {
      return res.status(500).json({
        message: error.message,
      });
    }
  },
);

profileRouter.post("/search", authentication, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || typeof name !== "string") {
      return res.status(400).json({
        message: "Please enter a valid name",
      });
    }
    const searchName = name.trim();
    if (!searchName) {
      return res.status(400).json({
        message: "Please enter a name",
      });
    }
    const user = await User.find({
      $and: [
        { _id: { $ne: req.user._id } },
        {
          $expr: {
            $regexMatch: {
              input: { $concat: ["$fName", " ", "$lName"] },
              regex: `^${searchName}`,
              options: "i",
            },
          },
        },
      ],
    }).select("fName lName photoUrl role");
    if (user.length === 0) {
      return res.status(200).json({
        message: "No users found",
        data: [],
      });
    }
    return res.status(200).json({data: user, message: "founded" });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
});

export default profileRouter;
