const mongoose = require('mongoose');
const User = require('./server/models/User');
require('dotenv').config();

async function testSearch() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to DB');

        const query = 'ra';
        const firstUser = await User.findOne();
        if (!firstUser) {
            console.log('No users in DB');
            process.exit(0);
        }
        console.log('First user:', firstUser);

        const users = await User.find({
            username: { $regex: query, $options: 'i' },
            _id: { $ne: firstUser._id }
        }).limit(10);

        console.log('Found users:', users);
        process.exit(0);
    } catch (err) {
        console.error('Search error:', err);
        process.exit(1);
    }
}

testSearch();
