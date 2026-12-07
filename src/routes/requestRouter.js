const express = require("express");
const requestRouter = express.Router();

const { userAuth } = require("../middlewares/auth");
const ConnectionRequest = require("../models/connectionRequest");
const User = require("../models/user");

// --------------------------------------------------
// SEND CONNECTION REQUEST
// --------------------------------------------------

requestRouter.post(
  "/request/send/:status/:toUserId",
  userAuth,
  async (req, res) => {
    try {
      const fromUserId = req.user._id;
      const toUserId = req.params.toUserId;
      const status = req.params.status;

      const allowedStatus = ["interested", "ignored"];

      // Validate status
      if (!allowedStatus.includes(status)) {
        return res.status(400).json({
          message: `Invalid status type: ${status}`,
        });
      }

      // Prevent sending request to yourself
      if (fromUserId.equals(toUserId)) {
        return res.status(400).json({
          message: "You cannot send a connection request to yourself!",
        });
      }

      // Check whether receiver exists
      const toUser = await User.findById(toUserId);

      if (!toUser) {
        return res.status(404).json({
          message: "User not found!",
        });
      }

      // Check existing connection request in both directions
      const existingConnectionRequest = await ConnectionRequest.findOne({
        $or: [
          { fromUserId, toUserId },
          { fromUserId: toUserId, toUserId: fromUserId },
        ],
      });

      if (existingConnectionRequest) {
        return res.status(409).json({
          message: "Connection request already exists!",
        });
      }

      // Create new connection request
      const connectionRequest = new ConnectionRequest({
        fromUserId,
        toUserId,
        status,
      });

      const data = await connectionRequest.save();

      return res.status(201).json({
        message: `${req.user.firstName} is ${status} in ${toUser.firstName}`,
        data,
      });
    } catch (error) {
      return res.status(400).json({
        message: `Invalid error: ${error.message}`,
      });
    }
  },
);

// --------------------------------------------------
// REVIEW CONNECTION REQUEST (ACCEPT / REJECT)
// --------------------------------------------------

requestRouter.post(
  "/request/review/:status/:requestId",
  userAuth,
  async (req, res) => {
    try {
      const loggedInUser = req.user;
      const { status, requestId } = req.params;

      const allowedStatus = ["accepted", "rejected"];

      // Validate status
      if (!allowedStatus.includes(status)) {
        return res.status(400).json({
          message: `Invalid status: ${status}`,
        });
      }

      // Find request received by the logged-in user
      const connectionRequest = await ConnectionRequest.findOne({
        _id: requestId,
        toUserId: loggedInUser._id,
        status: "interested",
      });

      if (!connectionRequest) {
        return res.status(404).json({
          message: "Connection request not found!",
        });
      }

      // Update request status
      connectionRequest.status = status;

      const data = await connectionRequest.save();

      return res.status(200).json({
        message: `Connection request ${status} successfully`,
        data,
      });
    } catch (error) {
      return res.status(400).json({
        message: `ERROR: ${error.message}`,
      });
    }
  },
);

module.exports = requestRouter;
