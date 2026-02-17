const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');
const upload = require('../middleware/upload');
const fs = require('fs');
const path = require('path');

// @route   POST /api/posts
// @desc    Create a post
router.post('/', [auth, upload.single('image')], async (req, res) => {
    try {
        const newPost = new Post({
            user: req.user.id,
            content: req.body.content,
            image: req.file ? `/uploads/${req.file.filename}` : (req.body.image || '')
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
// @desc    Get all posts
router.get('/', async (req, res) => {
    try {
        const posts = await Post.find().sort({ createdAt: -1 }).populate('user', 'username profilePic');
        res.json(posts);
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
            // Delete old image if it exists
            if (post.image && post.image.startsWith('/uploads/')) {
                const oldPath = path.join(__dirname, '../../', post.image);
                if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            }
            updates.image = `/uploads/${req.file.filename}`;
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

        // Delete associated image file from disk if it exists
        if (post.image && post.image.startsWith('/uploads/')) {
            const filePath = path.join(__dirname, '../../', post.image);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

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
// @desc    Get all posts by a specific user
router.get('/user/:userId', async (req, res) => {
    try {
        const posts = await Post.find({ user: req.params.userId }).sort({ createdAt: -1 }).populate('user', 'username profilePic');
        res.json(posts);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
});

module.exports = router;
