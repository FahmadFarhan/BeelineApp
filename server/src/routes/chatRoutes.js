const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.get('/', authMiddleware, chatController.getChats);
router.get('/:poolId', authMiddleware, chatController.getChatByPoolId);
router.post('/:chatId/messages', authMiddleware, chatController.sendMessage);

module.exports = router;
