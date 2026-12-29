import mongoose from "mongoose";

const chatSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    participantsKey: {
      type: String,
      required: true,
      unique: true,
    },
    lastMsg: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
  },
  { timestamps: true },
);

chatSchema.path("participants").validate(function (value) {
  return (
    value.length === 2 && new Set(value.map((id) => id.toString())).size === 2
  );
}, "A chat must have exactly two different participants.");

export const Chat = mongoose.model("Chat", chatSchema);
