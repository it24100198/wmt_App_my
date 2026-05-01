import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './src/models/User.js';

async function testLogin() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const email = 'admin@dermas.local';
        const password = 'Admin@2026';
        
        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            console.log('User not found');
            return;
        }
        
        const valid = await bcrypt.compare(password, user.password);
        console.log('Password valid:', valid);
        
        // If it was already hashed by the bootstrap controller, let's see how it looks
        console.log('Hash in DB:', user.password);
        
    } catch (e) {
        console.error(e);
    } finally {
        await mongoose.disconnect();
    }
}
testLogin();
