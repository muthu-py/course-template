// Test script to add sample users to the database
import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';

const MONGO_URI = process.env.test;

// Connect to MongoDB
mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, default: 'user' },
}, { collection: 'users' });

const User = mongoose.model('User', userSchema);

// Sample users to add
const sampleUsers = [
  {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'password123',
    role: 'user'
  },
  {
    name: 'Jane Smith',
    email: 'jane@example.com',
    password: 'password456',
    role: 'admin'
  },
  {
    name: 'Bob Johnson',
    email: 'bob@example.com',
    password: 'password789',
    role: 'user'
  }
];

async function addSampleUsers() {
  try {
    // Clear existing users (optional)
    await User.deleteMany({});
    console.log('Cleared existing users');
    
    // Add sample users
    const createdUsers = await User.insertMany(sampleUsers);
    console.log('Added sample users:', createdUsers);
    
    // Fetch and display all users
    const allUsers = await User.find({});
    console.log('All users in database:', allUsers);
    
  } catch (error) {
    console.error('Error adding users:', error);
  } finally {
    mongoose.connection.close();
  }
}

addSampleUsers();

