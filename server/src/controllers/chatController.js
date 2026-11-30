const mongoose = require('mongoose');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const Pool = require('../models/Pool');
const { readStore, writeStore, generateId } = require('../utils/storage');

// Get all chats for current user
async function getChats(req, res) {
  try {
    const userId = req.user.id;

    if (mongoose.connection.readyState === 1) {
      const chats = await Chat.find({
        participants: userId
      }).populate({
        path: 'poolId',
        populate: { path: 'routeId' }
      }).sort({ updatedAt: -1 });

      const chatList = await Promise.all(chats.map(async (c) => {
        const lastMsg = await Message.findOne({ chatId: c._id }).sort({ timestamp: -1 });
        return {
          _id: c._id,
          poolId: c.poolId ? c.poolId._id : null,
          status: c.status,
          routeName: (c.poolId && c.poolId.routeId && c.poolId.routeId.routeName) || 'Shared Auto Pool',
          participantsCount: (c.poolId && c.poolId.participants && c.poolId.participants.length) || 0,
          departureTime: c.poolId ? c.poolId.departureTime : null,
          lastMessage: lastMsg ? lastMsg.content : 'Chat created',
          lastMessageTime: lastMsg ? lastMsg.timestamp : c.createdAt
        };
      }));

      return res.json({ chats: chatList });
    } else {
      const store = readStore();
      const userChats = (store.chats || []).filter(c =>
        (c.participants || []).some(p => String(p) === String(userId))
      );

      const chatList = userChats.map(c => {
        const pool = (store.pools || []).find(p => String(p._id) === String(c.poolId));
        const route = pool ? (store.routes || []).find(r => String(r._id) === String(pool.routeId)) : null;
        const messages = (store.messages || []).filter(m => String(m.chatId) === String(c._id));
        const lastMsg = messages[messages.length - 1];

        return {
          _id: c._id,
          poolId: pool ? pool._id : null,
          status: c.status,
          routeName: route ? route.routeName : 'Shared Auto Pool',
          participantsCount: pool ? pool.participants.length : 0,
          departureTime: pool ? pool.departureTime : null,
          lastMessage: lastMsg ? lastMsg.content : 'Chat created',
          lastMessageTime: lastMsg ? lastMsg.timestamp : c.createdAt
        };
      });

      return res.json({ chats: chatList });
    }
  } catch (error) {
    console.error('Error fetching chats:', error);
    res.status(500).json({ error: 'Failed to retrieve chats.' });
  }
}

// Get Chat by Pool ID or Chat ID
async function getChatByPoolId(req, res) {
  try {
    const { poolId } = req.params;
    const userId = req.user.id;

    if (mongoose.connection.readyState === 1) {
      // Allow searching by poolId or direct chatId
      let chat = await Chat.findOne({ poolId }).populate({
        path: 'poolId',
        populate: { path: 'routeId' }
      });

      if (!chat) {
        chat = await Chat.findById(poolId).populate({
          path: 'poolId',
          populate: { path: 'routeId' }
        });
      }

      if (!chat) return res.status(404).json({ error: 'Chat not found for this pool.' });

      // Ensure participant authorization
      const isParticipant = (chat.participants || []).some(p => String(p) === String(userId));
      if (!isParticipant) {
        return res.status(403).json({ error: 'Access denied. You are not a member of this ride pool.' });
      }

      const messages = await Message.find({ chatId: chat._id }).sort({ timestamp: 1 });

      return res.json({
        chat,
        messages,
        pool: chat.poolId
      });
    } else {
      const store = readStore();
      let chat = (store.chats || []).find(c => String(c.poolId) === String(poolId) || String(c._id) === String(poolId));
      if (!chat) return res.status(404).json({ error: 'Chat not found for this pool.' });

      const isParticipant = (chat.participants || []).some(p => String(p) === String(userId));
      if (!isParticipant) {
        return res.status(403).json({ error: 'Access denied. You are not a member of this ride pool.' });
      }

      const pool = (store.pools || []).find(p => String(p._id) === String(chat.poolId));
      const route = pool ? (store.routes || []).find(r => String(r._id) === String(pool.routeId)) : null;
      const poolWithRoute = pool ? { ...pool, routeId: route } : null;

      const messages = (store.messages || []).filter(m => String(m.chatId) === String(chat._id));

      return res.json({
        chat,
        messages,
        pool: poolWithRoute
      });
    }
  } catch (error) {
    console.error('Error retrieving chat:', error);
    res.status(500).json({ error: 'Failed to retrieve chat.' });
  }
}

// Send Message
async function sendMessage(req, res) {
  try {
    const { chatId } = req.params;
    const userId = req.user.id;
    const { content, messageType } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Message content cannot be empty.' });
    }

    if (mongoose.connection.readyState === 1) {
      const chat = await Chat.findById(chatId);
      if (!chat) return res.status(404).json({ error: 'Chat not found.' });

      if (chat.status !== 'active') {
        return res.status(400).json({
          error: `Chat is ${chat.status}. New messages cannot be sent.`
        });
      }

      const isParticipant = chat.participants.some(p => String(p) === String(userId));
      if (!isParticipant) {
        return res.status(403).json({ error: 'You are not a participant in this chat.' });
      }

      const message = new Message({
        chatId: chat._id,
        senderId: userId,
        senderName: req.user.name,
        content: content.trim(),
        messageType: messageType || 'text',
        timestamp: new Date()
      });
      await message.save();

      return res.status(201).json({ message });
    } else {
      const store = readStore();
      const chat = store.chats.find(c => String(c._id) === String(chatId));
      if (!chat) return res.status(404).json({ error: 'Chat not found.' });

      if (chat.status !== 'active') {
        return res.status(400).json({
          error: `Chat is ${chat.status}. New messages cannot be sent.`
        });
      }

      const isParticipant = chat.participants.some(p => String(p) === String(userId));
      if (!isParticipant) {
        return res.status(403).json({ error: 'You are not a participant in this chat.' });
      }

      const message = {
        _id: generateId(),
        chatId: chat._id,
        senderId: userId,
        senderName: req.user.name,
        content: content.trim(),
        messageType: messageType || 'text',
        timestamp: new Date().toISOString()
      };

      store.messages.push(message);
      writeStore(store);

      return res.status(201).json({ message });
    }
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: 'Failed to send message.' });
  }
}

module.exports = {
  getChats,
  getChatByPoolId,
  sendMessage
};
