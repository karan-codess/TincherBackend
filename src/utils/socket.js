import { Server as socket } from "socket.io";
import crypto from "crypto";
import { Chat } from "../models/chat.js";
import { Message } from "../models/message.js";

const getSecretRoomId = (userId, id) => {
  return crypto
    .createHash("sha256")
    .update([userId, id].sort().join("_"))
    .digest("hex");
};
const initialize = (server) => {
  const io = new socket(server, {
    cors: {
      origin: "http://localhost:5173",
      credentials: true,
    },
  });
  io.on("connection", (socket) => {
    socket.on("joinChat", ({ userId, id }) => {
      const roomId = getSecretRoomId(userId, id);
      console.log(roomId);
      socket.join(roomId);
    });
    socket.on("sendMsg", async ({ userId, id, text }) => {
      const roomId = getSecretRoomId(userId, id);
      console.log(text);
      try {
        const existingChat = await Chat.findOne({
          participantsKey: roomId,
          participants: {
            $all: [userId, id],
            $size: 2,
          },
        });
        let chat;
        if (!existingChat) {
          chat = new Chat({
            participants: [userId, id],
            participantsKey: roomId,
          });
          await chat.save();
        } else {
          chat = existingChat;
        }

        const message = new Message({
          senderId: userId,
          chatId: chat._id,
          text,
        });
        await message.save();
        chat.lastMsg = message._id;
        await chat.save();

        io.to(roomId).emit("messageReceived", text);
      } catch (error) {
        return res.status(500).json({message:error.message})
      }
    });
    socket.on("disconnect", () => {});
  });
};

export default initialize;
