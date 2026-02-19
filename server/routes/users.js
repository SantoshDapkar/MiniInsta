const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const upload = require('../middleware/upload');

const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Message = require('../models/Message');
const fs = require('fs');
const path = require('path');

// @route   PUT /api/users/profile
// @desc    Update user profile
router.put('/profile', [auth, upload.single('profilePic')], async (req, res) => {
    try {
        const { bio, username } = req.body;
        const updates = {};

        if (bio !== undefined) updates.bio = bio;

        if (username) {
            // Check if username is taken by another user
            const existingUser = await User.findOne({ username });
            if (existingUser && existingUser._id.toString() !== req.user.id) {
                return res.status(400).json({ msg: 'Username is already taken' });
            }
            updates.username = username;
        }

        if (req.file) {
            // req.file.path contains the Cloudinary URL when using multer-storage-cloudinary
            updates.profilePic = req.file.path;
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { $set: updates },
            { new: true }
        ).select('-password');

        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   DELETE /api/users
// @desc    Delete user account and all related data
router.delete('/', auth, async (req, res) => {
    try {
        const userId = req.user.id;

        // 1. Find all posts by user and delete their images
        const userPosts = await Post.find({ user: userId });
        for (const post of userPosts) {
            if (post.image && post.image.startsWith('/uploads/')) {
                const filePath = path.join(__dirname, '../../', post.image);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            }
            // Note: If using Cloudinary, you might want to call cloudinary.uploader.destroy(public_id)
            // For now, we leave Cloudinary assets as is, or you can implement deletion here.

            // Delete comments on these posts
            await Comment.deleteMany({ post: post._id });
        }

        // 2. Delete all user posts
        await Post.deleteMany({ user: userId });

        // 3. Delete all user comments (by user on any post)
        await Comment.deleteMany({ user: userId });

        // 4. Delete all messages sent or received by user
        await Message.deleteMany({
            $or: [{ sender: userId }, { receiver: userId }]
        });

        // 5. Remove user from likes in all posts
        await Post.updateMany(
            { likes: userId },
            { $pull: { likes: userId } }
        );

        // 6. Remove user from followers/following of others
        await User.updateMany(
            { following: userId },
            { $pull: { following: userId } }
        );
        await User.updateMany(
            { followers: userId },
            { $pull: { followers: userId } }
        );

        // 7. Delete user's profile picture if it's an upload
        const user = await User.findById(userId);
        if (user && user.profilePic && user.profilePic.startsWith('/uploads/')) {
            const filePath = path.join(__dirname, '../../', user.profilePic);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        // 8. Finally, delete the user
        await User.findByIdAndDelete(userId);

        res.json({ msg: 'Account and all related data deleted permanentely' });
    } catch (err) {
        console.error('Account Deletion Error:', err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/users/:id
// @desc    Get user profile
router.get('/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('-password')
            .populate('followers', 'username profilePic')
            .populate('following', 'username profilePic');
        if (!user) return res.status(404).json({ msg: 'User not found' });
        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/users/:id/follow
// @desc    Follow/Unfollow user
router.post('/:id/follow', auth, async (req, res) => {
    if (req.user.id === req.params.id) {
        return res.status(400).json({ msg: 'You cannot follow yourself' });
    }

    try {
        const userToFollow = await User.findById(req.params.id);
        const currentUser = await User.findById(req.user.id);

        if (!userToFollow || !currentUser) return res.status(404).json({ msg: 'User not found' });

        const isFollowing = userToFollow.followers.some(id => id.toString() === req.user.id);

        if (isFollowing) {
            // Unfollow
            userToFollow.followers = userToFollow.followers.filter(id => id.toString() !== req.user.id);
            currentUser.following = currentUser.following.filter(id => id.toString() !== req.params.id);
        } else {
            // Follow
            userToFollow.followers.unshift(req.user.id);
            currentUser.following.unshift(req.params.id);
        }

        await userToFollow.save();
        await currentUser.save();

        res.json({ followers: userToFollow.followers, following: currentUser.following });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/users/profile/search
// @desc    Search users by username
router.get('/profile/search', auth, async (req, res) => {
    try {
        const query = req.query.query;
        if (!query) return res.json([]);

        const users = await User.find({
            username: { $regex: query, $options: 'i' },
            _id: { $ne: req.user.id }
        }).select('username profilePic').limit(10);

        res.json(users);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
