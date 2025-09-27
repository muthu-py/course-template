import dotenv from 'dotenv';
// Ensure this is the absolute first executable line in your entry file
dotenv.config();

import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';

const app = express();

// Middleware
app.use(cors()); // Enable CORS for all routes
app.use(express.json());

// Multer configuration for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

const MONGO_URI = process.env.test;
const JWT_SECRET = process.env.JWT_SECRET || 'TOKENS';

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
    role: { type: String, default: 'student' },
    avatar: { type: String, default: null },
    bio: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date, default: Date.now },
    createdCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
    enrolledCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
    totalLearningHours: { type: Number, default: 0 },
    certificatesEarned: { type: Number, default: 0 },
    averageScore: { type: Number, default: 0 }
  }, { collection: 'users' }); // Match the collection name shown in your image

const courseSchema = new mongoose.Schema({
    course_name: { type: String, required: true },
    description: { type: String, required: true },
    time_period: { type: String, required: true },
    price: { type: Number, required: true },
    mentor: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    is_active: { type: Boolean, default: true },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now }
  }, { collection: 'courses' });
  
  // Define the Models
const User = mongoose.model('User', userSchema);
const Course = mongoose.model('Course', courseSchema);

// Middleware for admin token verification
const verifyAdminToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ 
      error: 'Access denied. No token provided.' 
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check if the user is an admin
    if (decoded.role !== 'A') {
      return res.status(403).json({ 
        error: 'Access denied. Admin privileges required.' 
      });
    }
    
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ 
      error: 'Invalid token.' 
    });
  }
};

// Middleware for general token verification (any authenticated user)
const verifyToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ 
      error: 'Access denied. No token provided.' 
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ 
      error: 'Invalid token.' 
    });
  }
};

// Routes
// Get all users - Protected with admin token verification
app.get('/api/users', verifyAdminToken, async (req, res) => {
  try {
    const users = await User.find({});
    console.log('All users:', users);
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Test endpoint to verify admin token functionality
app.get('/api/admin/test', verifyAdminToken, (req, res) => {
  res.json({
    message: 'Admin token verified successfully',
    adminInfo: {
      userId: req.user.userId,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role
    }
  });
});

// General token verification endpoint (any authenticated user)
app.get('/api/verify-token', verifyToken, (req, res) => {
  res.json({
    message: 'Token verified successfully',
    userInfo: {
      userId: req.user.userId,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role
    }
  });
});

// ========== USER MANAGEMENT API ENDPOINTS ==========

// Search users by email (for mentor/student assignment)
app.get('/api/users/search', verifyAdminToken, async (req, res) => {
  try {
    const { email, role } = req.query;
    
    let query = {};
    if (email) {
      query.email = { $regex: email, $options: 'i' };
    }
    if (role) {
      query.role = role;
    }
    
    const users = await User.find(query)
      .select('_id name email role')
      .limit(10); // Limit results for dropdown
    
    res.json(users);
  } catch (error) {
    console.error('Error searching users:', error);
    res.status(500).json({ error: 'Failed to search users' });
  }
});

// Get all teachers for mentor assignment
app.get('/api/users/teachers', verifyAdminToken, async (req, res) => {
  try {
    const teachers = await User.find({ role: 'teacher' })
      .select('_id name email role');
    
    res.json(teachers);
  } catch (error) {
    console.error('Error fetching teachers:', error);
    res.status(500).json({ error: 'Failed to fetch teachers' });
  }
});

// Get all students for student assignment
app.get('/api/users/students', verifyAdminToken, async (req, res) => {
  try {
    const students = await User.find({ role: 'student' })
      .select('_id name email role');
    
    res.json(students);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

// Create new user (admin only)
app.post('/api/users', verifyAdminToken, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    
    // Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({ 
        error: 'Name, email, password, and role are required' 
      });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        error: 'User with this email already exists' 
      });
    }
    
    const newUser = new User({
      name,
      email,
      password, // In production, hash this password
      role,
      avatar: null,
      bio: '',
      isActive: true,
      lastLogin: new Date(),
      createdCourses: [],
      enrolledCourses: [],
      totalLearningHours: 0,
      certificatesEarned: 0,
      averageScore: 0
    });
    
    const savedUser = await newUser.save();
    
    // Return user without password
    const { password: _, ...userWithoutPassword } = savedUser.toObject();
    res.status(201).json(userWithoutPassword);
    
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Update user (admin only)
app.put('/api/users/:id', verifyAdminToken, async (req, res) => {
  try {
    const { name, email, password, role, bio, isActive } = req.body;
    
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (password) updateData.password = password; // In production, hash this
    if (role) updateData.role = role;
    if (bio !== undefined) updateData.bio = bio;
    if (isActive !== undefined) updateData.isActive = isActive;
    
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(updatedUser);
    
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Remove assigned users from course
app.delete('/api/courses/:id/remove-users', verifyAdminToken, async (req, res) => {
  try {
    const courseId = req.params.id;
    const { userIds, assignmentType } = req.body;
    
    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'User IDs array is required' });
    }
    
    if (!assignmentType || !['mentor', 'student'].includes(assignmentType)) {
      return res.status(400).json({ error: 'Invalid assignment type. Must be "mentor" or "student"' });
    }
    
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    // Remove users from the appropriate array
    if (assignmentType === 'mentor') {
      course.mentor = course.mentor.filter(mentorId => !userIds.includes(mentorId.toString()));
    } else {
      course.students = course.students.filter(studentId => !userIds.includes(studentId.toString()));
    }
    
    course.updated_at = new Date();
    await course.save();
    
    // Get updated course with populated data
    const updatedCourse = await Course.findById(courseId)
      .populate('mentor', 'name email')
      .populate('students', 'name email');
    
    res.json({
      message: `Successfully removed ${userIds.length} ${assignmentType}(s) from course`,
      course: updatedCourse
    });
    
  } catch (error) {
    console.error('Error removing users from course:', error);
    res.status(500).json({ error: 'Failed to remove users from course' });
  }
});

// Get assigned users for a course
app.get('/api/courses/:id/assigned-users', verifyAdminToken, async (req, res) => {
  try {
    const courseId = req.params.id;
    const { type } = req.query; // 'mentor' or 'student'
    
    if (!type || !['mentor', 'student'].includes(type)) {
      return res.status(400).json({ error: 'Type parameter is required (mentor or student)' });
    }
    
    const course = await Course.findById(courseId)
      .populate(type === 'mentor' ? 'mentor' : 'students', 'name email role');
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    const assignedUsers = type === 'mentor' ? course.mentor : course.students;
    
    res.json({
      course: {
        _id: course._id,
        course_name: course.course_name
      },
      assignedUsers: assignedUsers,
      type: type
    });
    
  } catch (error) {
    console.error('Error fetching assigned users:', error);
    res.status(500).json({ error: 'Failed to fetch assigned users' });
  }
});

// Upload CSV file for bulk user assignment
app.post('/api/courses/:id/assign-csv', verifyAdminToken, upload.single('csvFile'), async (req, res) => {
  try {
    const courseId = req.params.id;
    const { assignmentType } = req.body; // 'mentor' or 'student'
    
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file provided' });
    }
    
    if (!assignmentType || !['mentor', 'student'].includes(assignmentType)) {
      return res.status(400).json({ error: 'Invalid assignment type. Must be "mentor" or "student"' });
    }
    
    // Parse CSV content
    const csvContent = req.file.buffer.toString('utf8');
    const lines = csvContent.split('\n').filter(line => line.trim());
    
    if (lines.length === 0) {
      return res.status(400).json({ error: 'CSV file is empty' });
    }
    
    const emails = [];
    const errors = [];
    const successful = [];
    
    // Process each line (assuming first column is email)
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line) {
        // Split by comma and get first column (email)
        const columns = line.split(',');
        const email = columns[0].trim().replace(/"/g, '');
        
        if (email && email.includes('@')) {
          emails.push(email);
        } else {
          errors.push(`Line ${i + 1}: Invalid email format - ${email}`);
        }
      }
    }
    
    // Find users by emails
    const users = await User.find({ 
      email: { $in: emails },
      role: assignmentType === 'mentor' ? 'teacher' : 'student'
    });
    
    const foundEmails = users.map(user => user.email);
    const notFoundEmails = emails.filter(email => !foundEmails.includes(email));
    
    // Update course with found users
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    const userIds = users.map(user => user._id);
    
    if (assignmentType === 'mentor') {
      // Add mentors (avoid duplicates)
      course.mentor = [...new Set([...course.mentor, ...userIds])];
    } else {
      // Add students (avoid duplicates)
      course.students = [...new Set([...course.students, ...userIds])];
    }
    
    course.updated_at = new Date();
    await course.save();
    
    // Prepare response
    successful.push(...users.map(user => `${user.email} (${user.name})`));
    errors.push(...notFoundEmails.map(email => `User not found or wrong role: ${email}`));
    
    res.json({
      message: 'CSV processing completed',
      successful: successful,
      errors: errors,
      summary: {
        totalProcessed: emails.length,
        successful: successful.length,
        errors: errors.length
      }
    });
    
  } catch (error) {
    console.error('Error processing CSV:', error);
    res.status(500).json({ error: 'Failed to process CSV file' });
  }
});

// ========== COURSES API ENDPOINTS ==========

// Get all courses (admin only)
app.get('/api/courses', verifyAdminToken, async (req, res) => {
  try {
    const { search } = req.query;
    let query = {};
    
    // Add search functionality
    if (search) {
      query = {
        $or: [
          { course_name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ]
      };
    }
    
    const courses = await Course.find(query)
      .populate('mentor', 'name email')
      .populate('students', 'name email')
      .sort({ created_at: -1 });
    
    res.json(courses);
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
});

// Get single course by ID
app.get('/api/courses/:id', verifyAdminToken, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('mentor', 'name email')
      .populate('students', 'name email');
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    res.json(course);
  } catch (error) {
    console.error('Error fetching course:', error);
    res.status(500).json({ error: 'Failed to fetch course' });
  }
});

// Create new course (admin only)
app.post('/api/courses', verifyAdminToken, async (req, res) => {
  try {
    const { course_name, description, time_period, price, mentor, is_active } = req.body;
    
    // Validate required fields
    if (!course_name || !description || !time_period || !price) {
      return res.status(400).json({ 
        error: 'Course name, description, time period, and price are required' 
      });
    }
    
    const newCourse = new Course({
      course_name,
      description,
      time_period,
      price: parseFloat(price),
      mentor: mentor || [],
      students: [],
      is_active: is_active !== undefined ? is_active : true,
      updated_at: new Date()
    });
    
    const savedCourse = await newCourse.save();
    const populatedCourse = await Course.findById(savedCourse._id)
      .populate('mentor', 'name email')
      .populate('students', 'name email');
    
    res.status(201).json(populatedCourse);
  } catch (error) {
    console.error('Error creating course:', error);
    res.status(500).json({ error: 'Failed to create course' });
  }
});

// Update course (admin only)
app.put('/api/courses/:id', verifyAdminToken, async (req, res) => {
  try {
    const { course_name, description, time_period, price, mentor, students, is_active } = req.body;
    
    const updateData = {
      ...(course_name && { course_name }),
      ...(description && { description }),
      ...(time_period && { time_period }),
      ...(price && { price: parseFloat(price) }),
      ...(mentor && { mentor }),
      ...(students && { students }),
      ...(is_active !== undefined && { is_active }),
      updated_at: new Date()
    };
    
    const updatedCourse = await Course.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('mentor', 'name email')
     .populate('students', 'name email');
    
    if (!updatedCourse) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    res.json(updatedCourse);
  } catch (error) {
    console.error('Error updating course:', error);
    res.status(500).json({ error: 'Failed to update course' });
  }
});

// Delete course (admin only)
app.delete('/api/courses/:id', verifyAdminToken, async (req, res) => {
  try {
    const deletedCourse = await Course.findByIdAndDelete(req.params.id);
    
    if (!deletedCourse) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    res.json({ 
      message: 'Course deleted successfully',
      deletedCourse: {
        id: deletedCourse._id,
        course_name: deletedCourse.course_name
      }
    });
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({ error: 'Failed to delete course' });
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
    
    // Generate JWT token
    const tokenPayload = {
      userId: user._id,
      email: user.email,
      name: user.name,
      role: roleCode
    };
    
    const token = jwt.sign(tokenPayload, JWT_SECRET, { 
      expiresIn: '24h' // Token expires in 24 hours
    });
    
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
      token: token, // Include JWT token in response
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
