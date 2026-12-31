import express from "express";
import authentication from "../middle/authe.js";
import { Connection } from "../models/connectionRequest.js";
import { User } from "../models/user.js";
const requestRouter = express.Router();

requestRouter.post(
  "/send/:status/:toUserId",
  authentication,
  async (req, res) => {
    try {
      const fromUserId = req.user._id;
      const toUserId = req.params.toUserId;
      const status = req.params.status;

      const validStatus = ["interested", "ignored"];
      if (!validStatus.includes(status)) {
       return res.status(500).json({message:`${status} is Not a valid status....`});
      }

      if(fromUserId.toString() === toUserId){
        return res.status(500).json({message:"not under rule"})
      }
      const toUser = await User.findById(toUserId);
      if (!toUser) {
        return res.status(500).json({message:"User not found"});
      }
      const existing = await Connection.findOne({
        $or: [
          { fromUserId, toUserId },
          { fromUserId: toUserId, toUserId: fromUserId },
        ],
      });

      if (existing) {
        return res.status(200).json("You are already sent request");
      }

      const request = new Connection({
        fromUserId,
        toUserId,
        status,
      });
      await request.save();
     return res.status(200).json({ message: "Request....", data:request });
    } catch (error) {
      return res.status(500).json({message : error.message});
    }
  },
);

requestRouter.post(
  "/review/:status/:requestId",
  authentication,
  async (req, res) => {
    try {
      const { user } = req;
      const { status, requestId } = req.params;

      const validStatus = ["accepted", "rejected"];
      if (!validStatus.includes(status)) {
        return res.status(400).json({message:`${status} Not a valid status....`});
      }

      const connRequest = await Connection.findOne({
        _id: requestId,
        toUserId: user._id,
        status: "interested",
      });
      // console.log(connRequest);

      if (!connRequest) {
        return res.status(400).json({message:"not any request"});
      }

      connRequest.status = status;

      await connRequest.save();
      return res.status(200).json({ message: "Connection request" + status,
        data:connRequest });
    } catch (error) {
      return res.status(400).json({
        message: error.message,
      });
    }
  },
);

export default requestRouter;
