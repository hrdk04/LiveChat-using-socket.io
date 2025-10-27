import express from "express";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

// Get all conversations
router.get("/conversations", auth, async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
    })
      .populate("sender", "username firstName lastName profilePicture")
      .populate("receiver", "username firstName lastName profilePicture")
      .sort({ createdAt: -1 });

    const conversationsMap = new Map();

    // For each conversation we will track the most recent message (even if deleted)
    // and the most recent visible message for the current user. If there is no
    // visible message for the user, we mark the conversation as deleted/cleared
    // for that user so the frontend can show a Recover option.
    messages.forEach((message) => {
      const otherUser =
        message.sender._id.toString() === req.user._id.toString()
          ? message.receiver
          : message.sender;

      const conversationId = otherUser._id.toString();
      const deletedByMe = Array.isArray(message.deletedBy) && message.deletedBy.some(id => id.toString() === req.user._id.toString());
      const isUnread = !message.read && message.receiver._id.toString() === req.user._id.toString();

      if (!conversationsMap.has(conversationId)) {
        conversationsMap.set(conversationId, {
          user: {
            id: otherUser._id,
            username: otherUser.username,
            firstName: otherUser.firstName,
            lastName: otherUser.lastName,
            profilePicture: otherUser.profilePicture,
          },
          // track the most recent message (regardless of deletion)
          lastMessage: {
            content: message.content,
            createdAt: message.createdAt,
            isSender: message.sender._id.toString() === req.user._id.toString(),
            deleted: deletedByMe,
          },
          // last visible message for this user (null if none)
          lastVisibleMessage: deletedByMe ? null : {
            content: message.content,
            createdAt: message.createdAt,
            isSender: message.sender._id.toString() === req.user._id.toString(),
          },
          unreadCount: isUnread ? 1 : 0,
          lastMessageTime: message.createdAt,
        });
      } else {
        const conv = conversationsMap.get(conversationId);
        if (isUnread) conv.unreadCount++;

        // always update the lastMessage if this message is newer
        if (message.createdAt > conv.lastMessageTime) {
          conv.lastMessage.content = message.content;
          conv.lastMessage.createdAt = message.createdAt;
          conv.lastMessage.isSender = message.sender._id.toString() === req.user._id.toString();
          conv.lastMessage.deleted = deletedByMe;
          conv.lastMessageTime = message.createdAt;
        }

        // if we haven't recorded a visible message yet and this one isn't deleted
        if (!conv.lastVisibleMessage && !deletedByMe) {
          conv.lastVisibleMessage = {
            content: message.content,
            createdAt: message.createdAt,
            isSender: message.sender._id.toString() === req.user._id.toString(),
          };
        }
      }
    });

    const conversations = Array.from(conversationsMap.values()).map((conv) => {
      const isDeletedForMe = !conv.lastVisibleMessage;
      return {
        user: conv.user,
        lastMessage: isDeletedForMe
          ? { content: "Messages cleared", isSender: false }
          : conv.lastVisibleMessage,
        unreadCount: conv.unreadCount || 0,
        isDeletedForMe,
      };
    });

    res.json(conversations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get messages with a specific user
router.get("/messages/:userId", auth, async (req, res) => {
  try {
    const { userId } = req.params;

    const messages = await Message.find({
      $or: [
        { sender: req.user._id, receiver: userId },
        { sender: userId, receiver: req.user._id },
      ],
    })
      .populate("sender", "username profilePicture")
      .sort({ createdAt: 1 });

    // Filter out messages deleted for the requesting user
    const visible = messages.filter((m) => !(Array.isArray(m.deletedBy) && m.deletedBy.some(d => d.toString() === req.user._id.toString())));

    // Mark as read (for messages from the other user)
    await Message.updateMany(
      { sender: userId, receiver: req.user._id, read: false },
      { $set: { read: true } }
    );

    res.json(visible);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Clear (soft-delete) conversation for current user
router.post('/delete/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    await Message.updateMany({
      $or: [
        { sender: req.user._id, receiver: userId },
        { sender: userId, receiver: req.user._id },
      ],
    }, { $addToSet: { deletedBy: req.user._id } });

    res.json({ message: 'Conversation cleared for user' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Recover (undo soft-delete) conversation for current user
router.post('/recover/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    await Message.updateMany({
      $or: [
        { sender: req.user._id, receiver: userId },
        { sender: userId, receiver: req.user._id },
      ],
    }, { $pull: { deletedBy: req.user._id } });

    res.json({ message: 'Conversation recovered for user' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

