import express from "express";
import authentication from "../middle/authe.js";
import { Connection } from "../models/connectionRequest.js";
import { User } from "../models/user.js";
const requestRouter = express.Router();

// requestRouter.post("/sendConnection",authentication,async(req,res)=>{
//   try {
//     const user=req.user
//     console.log("sending request")
//     res.status(400).send("request send successfully to :" +user.fName)
//   } catch (error) {
//     res.send("Error : "+error.message)
//   }
// })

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
        throw new Error(status + "This is Not a valid status....");
      }

      // if(fromUserId.toString() === toUserId){
      //   throw new Error("not under rule")
      // }
      const toUser = await User.findById(toUserId);
      if (!toUser) {
        res.send("User not found");
      }
      const existing = await Connection.findOne({
        $or: [
          { fromUserId, toUserId },
          { fromUserId: toUserId, toUserId: fromUserId },
        ],
      });

      if (existing) {
        throw new Error("You are already sent request");
      }

      const request = new Connection({
        fromUserId,
        toUserId,
        status,
      });
      await request.save();
      res.json({ message: "Request....", request });
    } catch (error) {
      res.send("error : " + error.message);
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
        throw new Error(status + "Status Not a valid status....");
      }

      const connRequest = await Connection.findOne({
        _id: requestId,
        toUserId: user._id,
        status: "interested",
      });
      console.log(connRequest);

      if (!connRequest) {
        throw new Error("not any request");
      }

      connRequest.status = status;

      await connRequest.save();
      res.json({ message: "Connection request" + status,
        connRequest });
    } catch (error) {
      res.status(400).json({
        message: error.message,
      });
    }
  },
);

export default requestRouter;
