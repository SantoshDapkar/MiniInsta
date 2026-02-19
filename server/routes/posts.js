const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');
const upload = require('../middleware/upload');
const fs = require('fs');
const path = require('path');

// Helper to get user ID from token without 401
const getUserIdFromToken = (req) => {
    const token = req.header('x-auth-token');
    if (!token) return null;
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        return decoded.user.id;
    } catch (err) {
        return null;
    }
};

// @route   POST /api/posts
// @desc    Create a post
router.post('/', [auth, upload.single('image')], async (req, res) => {
    try {
        const newPost = new Post({
            user: req.user.id,
            content: req.body.content,
            image: req.file ? req.file.path : (req.body.image || '')
        });

        const post = await newPost.save();
        const populatedPost = await Post.findById(post._id).populate('user', 'username profilePic');
        res.json(populatedPost);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   GET /api/posts
// @desc    Get all posts (Only shows posts from the last 2 hours for Home Feed)
router.get('/', async (req, res) => {
    try {
        const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
        const posts = await Post.find({
            createdAt: { $gte: twoHoursAgo }
        }).sort({ createdAt: -1 }).populate('user', 'username profilePic');

        // Add comment counts
        const postsWithComments = await Promise.all(posts.map(async (p) => {
            const commentCount = await Comment.countDocuments({ post: p._id });
            return { ...p._doc, commentCount };
        }));

        res.json(postsWithComments);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   GET /api/posts/:id
// @desc    Get post by ID
router.get('/:id', async (req, res) => {
    try {
        const post = await Post.findById(req.params.id).populate('user', 'username profilePic');
        if (!post) return res.status(404).json({ msg: 'Post not found' });
        res.json(post);
    } catch (err) {
        console.error(err.message);
        if (err.kind === 'ObjectId') return res.status(404).json({ msg: 'Post not found' });
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   PUT /api/posts/:id
// @desc    Edit a post
router.put('/:id', [auth, upload.single('image')], async (req, res) => {
    try {
        let post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ msg: 'Post not found' });
        if (post.user.toString() !== req.user.id) return res.status(401).json({ msg: 'User not authorized' });

        const { content } = req.body;
        const updates = { content };

        if (req.file) {
            // Delete old image if it was local
            if (post.image && post.image.startsWith('/uploads/')) {
                const oldPath = path.join(__dirname, '../../', post.image);
                if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            }
            // For Cloudinary, we just use the new path
            updates.image = req.file.path;
        }

        post = await Post.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).populate('user', 'username profilePic');
        res.json(post);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   DELETE /api/posts/:id
// @desc    Delete a post
router.delete('/:id', auth, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ msg: 'Post not found' });
        if (post.user.toString() !== req.user.id) return res.status(401).json({ msg: 'User not authorized' });

        // Delete associated image file from disk if it was local
        if (post.image && post.image.startsWith('/uploads/')) {
            const filePath = path.join(__dirname, '../../', post.image);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }
        // If it was Cloudinary, we could optionally delete it here too using its public_id.
        // For simplicity and since public_id isn't stored separately yet, we keep it.

        await Post.findByIdAndDelete(req.params.id);
        await Comment.deleteMany({ post: req.params.id });

        res.json({ msg: 'Post and associated comments removed successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   POST /api/posts/:id/like
// @desc    Like/Unlike a post
router.post('/:id/like', auth, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ msg: 'Post not found' });

        if (post.likes.includes(req.user.id)) {
            post.likes = post.likes.filter(id => id.toString() !== req.user.id);
        } else {
            post.likes.unshift(req.user.id);
        }

        await post.save();
        res.json(post.likes);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   POST /api/posts/:id/comment
// @desc    Comment on a post
router.post('/:id/comment', auth, async (req, res) => {
    try {
        const newComment = new Comment({
            user: req.user.id,
            post: req.params.id,
            content: req.body.content
        });

        const comment = await newComment.save();
        const populatedComment = await Comment.findById(comment._id).populate('user', 'username profilePic');
        res.json(populatedComment);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   GET /api/posts/:id/comments
// @desc    Get comments for a post
router.get('/:id/comments', async (req, res) => {
    try {
        const comments = await Comment.find({ post: req.params.id }).populate('user', 'username profilePic').sort({ createdAt: -1 });
        res.json(comments);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   DELETE /api/posts/comment/:id
// @desc    Delete a comment
router.delete('/comment/:id', auth, async (req, res) => {
    try {
        const comment = await Comment.findById(req.params.id);
        if (!comment) return res.status(404).json({ msg: 'Comment not found' });
        if (comment.user.toString() !== req.user.id) return res.status(401).json({ msg: 'User not authorized' });

        await Comment.findByIdAndDelete(req.params.id);
        res.json({ msg: 'Comment removed' });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

// @route   GET /api/posts/user/:userId
// @desc    Get all posts by a specific user (Visitors can see all posts)
router.get('/user/:userId', async (req, res) => {
    try {
        const posts = await Post.find({ user: req.params.userId }).sort({ createdAt: -1 }).populate('user', 'username profilePic');

        // Dynamically add comment counts for grid display
        const postsWithComments = await Promise.all(posts.map(async (p) => {
            const commentCount = await Comment.countDocuments({ post: p._id });
            return { ...p._doc, commentCount };
        }));

        res.json(postsWithComments);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

module.exports = router;
