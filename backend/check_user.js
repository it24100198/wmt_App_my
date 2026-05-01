import 'dotenv/config';
import mongoose from 'mongoose';
import User from './src/models/User.js';

async function check() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const user = await User.findOne({ email: 'admin@dermas.local' }).select('+password');
        if (user) {
            console.log('User found:', {
                id: user._id,
                email: user.email,
                role: user.role,
                isActive: user.isActive,
                hasPassword: !!user.password
            });
        } else {
            console.log('User not found');
        }
    } catch (e) {
        console.error(e);
    } finally {
        await mongoose.disconnect();
    }
}
check();
