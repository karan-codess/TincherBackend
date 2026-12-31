import express from "express";
import authentication from "../middle/authe.js";
import { Chat } from "../models/chat.js";
import { Message } from "../models/message.js";
import crypto from "crypto";
const msgRouter = express.Router();

const getSecretRoomId = (userId, id) => {
  return crypto
    .createHash("sha256")
    .update([userId, id].sort().join("_"))
    .digest("hex");
};

msgRouter.get("/:id", authentication, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    if (userId.toString() === id.toString()) {
      return res.status(400).json({
        message: "You cannot open a chat with yourself",
      });
    }
    const roomId=getSecretRoomId(userId,id)
    // console.log(roomId)
    const chat = await Chat.findOne({
      participantsKey: roomId,
      participants: {
        $all: [userId, id],
        $size: 2,
      },
    });
    if (!chat) {
      return res.status(200).json({
        message: "No chat found",
        data: [],
      });
    }
    const message=await Message.find({
        chatId:chat._id,
    }).sort({ createdAt: 1 });

    return res.status(200).json({
      message: "Messages fetched successfully",
      data: message,
    });


  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
});



export default msgRouter;
