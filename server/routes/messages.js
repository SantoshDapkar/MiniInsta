const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Message = require('../models/Message');
const User = require('../models/User');
const Post = require('../models/Post');

// @route   POST /api/messages
// @desc    Send a message (text or shared post)
router.post('/', auth, async (req, res) => {
    try {
        const { receiverId, text, postId } = req.body;

        const newMessage = new Message({
            sender: req.user.id,
            receiver: receiverId,
            text: text || '',
            sharedPost: postId || null
        });

        const message = await newMessage.save();
        const populatedMessage = await Message.findById(message._id)
            .populate('sender', 'username profilePic')
            .populate('sharedPost');

        res.json(populatedMessage);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   GET /api/messages/:userId
// @desc    Get chat history between two users
router.get('/:userId', auth, async (req, res) => {
    try {
        const messages = await Message.find({
            $or: [
                { sender: req.user.id, receiver: req.params.userId },
                { sender: req.params.userId, receiver: req.user.id }
            ]
        })
            .sort({ createdAt: 1 })
            .populate('sender', 'username profilePic')
            .populate({
                path: 'sharedPost',
                populate: { path: 'user', select: 'username profilePic' }
            });

        res.json(messages);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   GET /api/messages/conversations
// @desc    Get list of users you have talked to
router.get('/conversations/list', auth, async (req, res) => {
    try {
        const messages = await Message.find({
            $or: [{ sender: req.user.id }, { receiver: req.user.id }]
        }).sort({ createdAt: -1 });

        const userIds = new Set();
        messages.forEach(msg => {
            if (msg.sender.toString() !== req.user.id) userIds.add(msg.sender.toString());
            if (msg.receiver.toString() !== req.user.id) userIds.add(msg.receiver.toString());
        });

        const users = await User.find({ _id: { $in: Array.from(userIds) } }).select('username profilePic');
        res.json(users);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   DELETE /api/messages/:id
// @desc    Unsend (delete) a message
router.delete('/:id', auth, async (req, res) => {
    try {
        const message = await Message.findById(req.params.id);

        if (!message) {
            return res.status(404).json({ msg: 'Message not found' });
        }

        // Check if user is the sender
        if (message.sender.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'User not authorized to unsend this message' });
        }

        await Message.findByIdAndDelete(req.params.id);

        res.json({ msg: 'Message unsent successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

module.exports = router;
