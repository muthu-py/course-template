import dotenv from 'dotenv';
// Ensure this is the absolute first executable line in your entry file
dotenv.config();

import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';

const app = express();

// Middleware
app.use(cors()); // Enable CORS for all routes
app.use(express.json());

const MONGO_URI = process.env.test;

// Explicit check for the URI to provide a clearer error message
if (!MONGO_URI) {
  console.error('FATAL ERROR: MONGODB_URI not found in environment variables. Check .env file path and contents.');
  // Exiting the process since the database connection is essential
  process.exit(1); 
}

console.log('MONGODB_URI from .env:', MONGO_URI ? 'Loaded' : 'Not loaded');

// Connect to MongoDB
mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));



const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: 'user' },
  }, { collection: 'users' }); // Match the collection name shown in your image
  
  // 2. Define the Model
const User = mongoose.model('User', userSchema);

// Routes
// Get all users
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find({});
    console.log('All users:', users);
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Login endpoint - authenticate user and return role code
app.post('/api/login', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validate input - require either username or email, and password
    if (!password || (!username && !email)) {
      return res.status(400).json({ 
        error: 'Username (or email) and password are required' 
      });
    }

    // Build query - check either username or email
    const query = {};
    if (username) {
      query.name = username;
    } else {
      query.email = email;
    }

    // Find user in database
    const user = await User.findOne(query);
    
    if (!user) {
      return res.status(401).json({ 
        error: 'Invalid user name' 
      });
    }

    // Check password (basic comparison - in production, use bcrypt)
    if (user.password !== password) {
      return res.status(401).json({ 
        error: 'Invalid pass' 
      });
    }

    // Return role code based on user role
    let roleCode;
    switch (user.role.toLowerCase()) {
      case 'admin':
        roleCode = 'A';
        break;
      case 'teacher':
        roleCode = 'T';
        break;
      case 'student':
        roleCode = 'S';
        break;
      default:
        roleCode = 'U'; // Unknown role
    }

    console.log(`Login successful for ${user.name} (${user.email}) - Role: ${user.role}`);
    
    // Redirect to appropriate dashboard based on role
    let redirectUrl;
    switch (roleCode) {
      case 'A':
        redirectUrl = '/admin-dashboard';
        break;
      case 'T':
        redirectUrl = '/teacher-dashboard';
        break;
      case 'S':
        redirectUrl = '/student-dashboard';
        break;
      default:
        redirectUrl = '/dashboard';
    }
    
    res.json({ 
      message: 'Login successful',
      role: roleCode,
      redirectUrl: redirectUrl,
      user: {
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

// Keep the server running
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
