import mongoose from "mongoose";

const msgSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required:true
  },
  chatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chat",
      required: true,
    },
  text:{
    type:String,
    required:true,
    maxlength: 5000,
  }
},{timestamps:true});

export const Message = mongoose.model("Message", msgSchema);
