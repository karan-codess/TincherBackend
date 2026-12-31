import express from "express";
import authentication from "../middle/authe.js";
import { Connection } from "../models/connectionRequest.js";
import { User } from "../models/user.js";
const userRouter = express.Router();

userRouter.get("/requests", authentication, async (req, res) => {
  try {
    const { user } = req;

    const list = await Connection.find({
      toUserId: user._id,
      status: "interested",
    }).populate("fromUserId", [
      "fName",
      "lName",
      "about",
      "photoUrl",
      "skills",
    ]);
    if (list.length === 0) {
      return res.status(500).json({ message: "not any request currently..." });
    }

    return res.status(200).json({
      message: "fetched",
      list,
      count: list.length,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
});

userRouter.get("/connections", authentication, async (req, res) => {
  try {
    const { user } = req;
    const connect = await Connection.find({
      $or: [
        { toUserId: user._id, status: "accepted" },
        { fromUserId: user._id, status: "accepted" },
      ],
    })
      .populate("fromUserId", "fName lName age skills photoUrl about role")
      .populate("toUserId", "fName lName age skills photoUrl about role");

    const data = connect.map((i) => {
      if (i.fromUserId._id.toString() === user._id.toString()) {
        return i.toUserId;
      }
      return i.fromUserId;
    });
    if (data.length === 0) {
      return res
        .status(500)
        .json({ message: "not any connection currently..." });
    }

    return res
      .status(200)
      .json({ message: "data fetched", data, count: data.length });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
});

userRouter.get("/feed", authentication, async (req, res) => {
  try {
    const { user } = req;
    // const page=parseInt(req.query.page)
    // let limit=parseInt(req.query.limit)
    // limit=limit>10?10:limit

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      10,
      Math.max(1, parseInt(req.query.limit, 10) || 10),
    );
    const skip = (page - 1) * limit;

    const connections = await Connection.find({
      $or: [{ fromUserId: user._id }, { toUserId: user._id }],
    }).select("fromUserId toUserId");
    //   .populate("fromUserId", "fName")
    //   .populate("toUserId", "fName");
    // res.send(connections);

    const hideUser = new Set();
    connections.forEach((i) => {
      hideUser.add(i.fromUserId.toString());
      hideUser.add(i.toUserId.toString());
    });

    // console.log(hideUser);

    const allUsersInFeed = await User.find({
      $and: [
        { _id: { $nin: Array.from(hideUser) } },
        { _id: { $ne: user._id } },
        { lookingFor: { $in: user.lookingFor } },
        // {$expr:{$gt:[{$size:{$setIntersection:["$skills",user.skills]}},1]}}
      ],
    })
      .select("-password -email")
      .skip(skip)
      .limit(limit);

    // console.log(allUsersInFeed)

    // res.send(allUsersInFeed);

    if (allUsersInFeed.length === 0) {
      return res.status(200).json({
        message: "No more users available",
        data: [],
      });
    }

    return res.status(200).json({
      message: "Feed fetched successfully",
      data: allUsersInFeed,
      page,
      limit,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

export default userRouter;
