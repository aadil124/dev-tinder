const express = require("express");
const userRouter = express.Router();

const { userAuth } = require("../middlewares/auth");
const ConnectionRequest = require("../models/connectionRequest");

// GET RECEIVED CONNECTION REQUESTS
userRouter.get("/user/request/received", userAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;

    const connectionRequest = await ConnectionRequest.find({
      toUserId: loggedInUser._id,
      status: "interested",
    }).populate("fromUserId", "firstName lastName age gender photoUrl");

    return res.status(200).json({
      message: "Data fetched successfully",
      data: connectionRequest,
    });
  } catch (error) {
    return res.status(500).json({
      message: `ERROR: ${error.message}`,
    });
  }
});

// SHOW ALL ACCEPTED CONNECTIONS
userRouter.get("/user/connections", userAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;

    const connectionRequest = await ConnectionRequest.find({
      $or: [
        {
          toUserId: loggedInUser._id,
          status: "accepted",
        },
        {
          fromUserId: loggedInUser._id,
          status: "accepted",
        },
      ],
    })
      .populate("fromUserId", "firstName lastName age gender photoUrl")
      .populate("toUserId", "firstName lastName age gender photoUrl");

    const data = connectionRequest.map((request) => {
      // If logged-in user is the sender, return receiver details
      if (request.fromUserId._id.equals(loggedInUser._id)) {
        return request.toUserId;
      }

      // Otherwise, return sender details
      return request.fromUserId;
    });

    return res.status(200).json({
      message: "Connections fetched successfully",
      data,
    });
  } catch (error) {
    return res.status(500).json({
      message: `ERROR: ${error.message}`,
    });
  }
});

module.exports = userRouter;
