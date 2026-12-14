const express = require("express");
const userRouter = express.Router();

const { userAuth } = require("../middlewares/auth");
const ConnectionRequest = require("../models/connectionRequest");
const User = require("../models/user");

// Fields safe to expose to frontend
const UserSafeData = "firstName lastName age gender photoUrl";

// --------------------------------------------------
// GET RECEIVED CONNECTION REQUESTS
// --------------------------------------------------

userRouter.get("/user/request/received", userAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;

    const connectionRequest = await ConnectionRequest.find({
      toUserId: loggedInUser._id,
      status: "interested",
    }).populate("fromUserId", UserSafeData);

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

// --------------------------------------------------
// SHOW ALL ACCEPTED CONNECTIONS
// --------------------------------------------------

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
      .populate("fromUserId", UserSafeData)
      .populate("toUserId", UserSafeData);

    const data = connectionRequest.map((request) => {
      // If logged-in user is sender, return receiver details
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

// --------------------------------------------------
// SHOW ALL USERS IN FEED
// --------------------------------------------------

userRouter.get("/user/feed", userAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;

    // Exclude:
    // 1. Logged-in user
    // 2. Existing connections
    // 3. Ignored users
    // 4. Users to whom requests have already been sent
    // 5. Users who have already sent requests

    // Find all connection requests (sent + received)
    const connectionRequest = await ConnectionRequest.find({
      $or: [{ toUserId: loggedInUser._id }, { fromUserId: loggedInUser._id }],
    }).select("fromUserId toUserId");

    // Store all users to hide from feed
    const hideUserFromFeed = new Set();

    connectionRequest.forEach((request) => {
      hideUserFromFeed.add(request.fromUserId.toString());
      hideUserFromFeed.add(request.toUserId.toString());
    });

    // Fetch remaining users
    const users = await User.find({
      _id: {
        $nin: [...Array.from(hideUserFromFeed), loggedInUser._id],
      },
    }).select(UserSafeData);

    return res.status(200).json({
      message: "Feed fetched successfully",
      data: users,
    });
  } catch (error) {
    return res.status(500).json({
      message: `ERROR: ${error.message}`,
    });
  }
});

module.exports = userRouter;
