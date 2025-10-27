import express from "express";
import User from "../models/User.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

// Get the socket instance from server
let ioInstance = null;
export const setSocketInstance = (io) => {
  ioInstance = io;
};

// Helper function to broadcast updates
const broadcastUpdate = (userId, eventName, data) => {
  if (ioInstance) {
    ioInstance.to(`user:${userId}`).emit(eventName, data);
  }
};

// Get suggested users
router.get("/suggestions", auth, async (req, res) => {
  try {
    // Get users that current user is NOT following and hasn't sent requests to
    const users = await User.find({
      $and: [
        { _id: { $ne: req.user._id } },
        { _id: { $nin: req.user.following } },
        { _id: { $nin: req.user.sentFollowRequests } },
      ],
    })
      .select("username firstName lastName bio followers following profilePicture")
      .sort({ followers: -1 })
      .limit(10);

    const usersWithStatus = users.map((user) => ({
      id: user._id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      bio: user.bio,
      followers: user.followers.length,
      following: user.following.length,
      profilePicture: user.profilePicture,
      isFollowing: false,
      hasRequested: false,
    }));

    res.json(usersWithStatus);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Search users
router.get("/search", auth, async (req, res) => {
  try {
    const { query } = req.query;
    const users = await User.find({
      $and: [
        { _id: { $ne: req.user._id } },
        {
          $or: [
            { username: { $regex: query, $options: "i" } },
            { firstName: { $regex: query, $options: "i" } },
            { lastName: { $regex: query, $options: "i" } },
          ],
        },
      ],
    })
      .select("username firstName lastName bio followers following profilePicture")
      .limit(20);

    const usersWithStatus = users.map((user) => ({
      id: user._id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      bio: user.bio,
      followers: user.followers.length,
      following: user.following.length,
      profilePicture: user.profilePicture,
      isFollowing: req.user.following.includes(user._id),
      hasRequested: req.user.sentFollowRequests.includes(user._id),
    }));

    res.json(usersWithStatus);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Send follow request
router.post("/request/:userId", auth, async (req, res) => {
  try {
    const { userId } = req.params;

    if (userId === req.user._id.toString()) {
      return res.status(400).json({ message: "Cannot follow yourself" });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if already following
    if (req.user.following.includes(userId)) {
      return res.status(400).json({ message: "Already following this user" });
    }

    // Check if request already sent
    if (req.user.sentFollowRequests.includes(userId)) {
      return res.status(400).json({ message: "Request already sent" });
    }

    req.user.sentFollowRequests.push(userId);
    targetUser.pendingFollowRequests.push(req.user._id);

    await Promise.all([req.user.save(), targetUser.save()]);

    // Broadcast updates to both users
    broadcastUpdate(req.user._id.toString(), "userDataUpdated", { type: "requestSent" });
    broadcastUpdate(userId, "userDataUpdated", { type: "requestReceived" });

    res.json({ message: "Follow request sent successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Accept follow request
router.post("/accept/:userId", auth, async (req, res) => {
  try {
    const { userId } = req.params;

    if (!req.user.pendingFollowRequests.includes(userId)) {
      return res.status(400).json({ message: "Request not found" });
    }

    const requester = await User.findById(userId);
    if (!requester) {
      return res.status(404).json({ message: "User not found" });
    }

    // Remove from pending and sent requests
    req.user.pendingFollowRequests = req.user.pendingFollowRequests.filter(
      (id) => id.toString() !== userId
    );
    requester.sentFollowRequests = requester.sentFollowRequests.filter(
      (id) => id.toString() !== req.user._id.toString()
    );

    // Add to followers/following
    req.user.followers.push(userId);
    requester.following.push(req.user._id);

    await Promise.all([req.user.save(), requester.save()]);

    // Broadcast updates to both users
    broadcastUpdate(userId, "userDataUpdated", { type: "requestAccepted" });
    broadcastUpdate(req.user._id.toString(), "userDataUpdated", { type: "followerAdded" });

    res.json({ message: "Follow request accepted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Reject follow request
router.post("/reject/:userId", auth, async (req, res) => {
  try {
    const { userId } = req.params;

    if (!req.user.pendingFollowRequests.includes(userId)) {
      return res.status(400).json({ message: "Request not found" });
    }

    const requester = await User.findById(userId);
    if (!requester) {
      return res.status(404).json({ message: "User not found" });
    }

    // Remove from pending and sent requests
    req.user.pendingFollowRequests = req.user.pendingFollowRequests.filter(
      (id) => id.toString() !== userId
    );
    requester.sentFollowRequests = requester.sentFollowRequests.filter(
      (id) => id.toString() !== req.user._id.toString()
    );

    await Promise.all([req.user.save(), requester.save()]);

    // Broadcast updates to both users
    broadcastUpdate(userId, "userDataUpdated", { type: "requestRejected" });
    broadcastUpdate(req.user._id.toString(), "userDataUpdated", { type: "requestRejected" });

    res.json({ message: "Follow request rejected" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Unfollow user
router.post("/unfollow/:userId", auth, async (req, res) => {
  try {
    const { userId } = req.params;

    if (!req.user.following.includes(userId)) {
      return res.status(400).json({ message: "Not following this user" });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Remove from following/followers
    req.user.following = req.user.following.filter((id) => id.toString() !== userId);
    targetUser.followers = targetUser.followers.filter(
      (id) => id.toString() !== req.user._id.toString()
    );

    await Promise.all([req.user.save(), targetUser.save()]);

    // Broadcast updates to both users
    broadcastUpdate(req.user._id.toString(), "userDataUpdated", { type: "unfollowed" });
    broadcastUpdate(userId, "userDataUpdated", { type: "followerRemoved" });

    res.json({ message: "Unfollowed successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get pending requests
router.get("/pending", auth, async (req, res) => {
  try {
    await req.user.populate({
      path: "pendingFollowRequests",
      select: "username firstName lastName bio profilePicture",
    });

    res.json(req.user.pendingFollowRequests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get sent requests
router.get("/sent", auth, async (req, res) => {
  try {
    await req.user.populate({
      path: "sentFollowRequests",
      select: "username firstName lastName bio profilePicture",
    });

    res.json(req.user.sentFollowRequests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get following users
router.get("/following", auth, async (req, res) => {
  try {
    await req.user.populate({
      path: "following",
      select: "username firstName lastName bio profilePicture",
    });

    res.json(req.user.following);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get followers
router.get("/followers", auth, async (req, res) => {
  try {
    await req.user.populate({
      path: "followers",
      select: "username firstName lastName bio profilePicture",
    });

    res.json(req.user.followers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Cancel sent follow request
router.delete("/cancel/:userId", auth, async (req, res) => {
  try {
    const { userId } = req.params;

    if (!req.user.sentFollowRequests.includes(userId)) {
      return res.status(400).json({ message: "Request not found" });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Remove from both users' arrays
    req.user.sentFollowRequests = req.user.sentFollowRequests.filter(
      (id) => id.toString() !== userId
    );
    targetUser.pendingFollowRequests = targetUser.pendingFollowRequests.filter(
      (id) => id.toString() !== req.user._id.toString()
    );

    await Promise.all([req.user.save(), targetUser.save()]);

    // Broadcast updates to both users
    broadcastUpdate(req.user._id.toString(), "userDataUpdated", { type: "requestCancelled" });
    broadcastUpdate(userId, "userDataUpdated", { type: "requestCancelled" });

    res.json({ message: "Request cancelled successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

