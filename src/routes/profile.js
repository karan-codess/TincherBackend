import express from "express";
import authentication from "../middle/authe.js";
import { User } from "../models/user.js";
import { validation } from "../utils/validate.js";
import upload from "../middle/upload.js";
import cloudinary from "../config/cloudinary.js";

const profileRouter = express.Router();
profileRouter.get("/view", authentication, async (req, res) => {
  try {
    const { user, token } = req;
    res.send({ user, token });
  } catch (error) {
    res.status(400).send("Error : " + error.message);
  }
});

profileRouter.patch("/edit", authentication, async (req, res) => {
  try {
    if (!validation(req)) {
      throw new Error("Invalid Fields....");
    }
    const { user } = req;
    const id = user._id;

    const update = await User.findByIdAndUpdate(id, req.body, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!update) {
      throw new Error("User not found...");
    }
    res.status(200).json({
      message: "Profile updated successfully",
      user: update,
    });
  } catch (error) {
    res.status(500).send("Error: " + error.message);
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
        {returnDocument: "after"}
      );
      res.status(200).json({
        message: "Profile photo uploaded successfully",
        user: updatedUser,
      });
    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  },
);




profileRouter.post("/search", authentication, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || typeof name !== "string") {
      throw new Error("pls enter valid first....");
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
    // if(!user){
    //   throw new Error("user not found....")
    // }
    res.status(200).send({ user, message: "founded" });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
});

export default profileRouter;
