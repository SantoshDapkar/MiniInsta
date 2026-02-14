const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const upload = require('../middleware/upload');

// @route   PUT /api/users/profile
// @desc    Update user profile
router.put('/profile', [auth, upload.single('profilePic')], async (req, res) => {
    try {
        const { bio } = req.body;
        const updates = {};

        if (bio !== undefined) updates.bio = bio;
        if (req.file) {
            updates.profilePic = `/uploads/${req.file.filename}`;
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
