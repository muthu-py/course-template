import dotenv from 'dotenv';
// Ensure this is the absolute first executable line in your entry file
dotenv.config();

import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import nodemailer from 'nodemailer';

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

// Email configuration
const EMAIL_USER = process.env.mail;
const EMAIL_PASS = process.env.mail_pass; // Using the mail environment variable you mentioned
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@example.com';

// Create nodemailer transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS
  }
});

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

// Assignment Schema
const assignmentSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    type: { type: String, enum: ['assignment', 'quiz'], required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    due_date: { type: Date, required: true },
    max_marks: { type: Number, required: true },
    instructions: { type: String, default: '' },
    attachments: [{ 
      filename: String, 
      originalName: String, 
      path: String, 
      size: Number 
    }],
    is_active: { type: Boolean, default: true },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now }
  }, { collection: 'assignments' });

// Submission Schema
const submissionSchema = new mongoose.Schema({
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    content: { type: String, required: true },
    attachments: [{ 
      filename: String, 
      originalName: String, 
      path: String, 
      size: Number 
    }],
    submitted_at: { type: Date, default: Date.now },
    grade: { type: Number, default: null },
    feedback: { type: String, default: '' },
    graded_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    graded_at: { type: Date, default: null },
    is_late: { type: Boolean, default: false }
  }, { collection: 'submissions' });

// Attendance Schema
const attendanceSchema = new mongoose.Schema({
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true },
    status: { type: String, enum: ['present', 'absent', 'late'], required: true },
    notes: { type: String, default: '' },
    created_at: { type: Date, default: Date.now }
  }, { collection: 'attendance' });

// Grade Schema (for leaderboard)
const gradeSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
    marks_obtained: { type: Number, required: true },
    max_marks: { type: Number, required: true },
    percentage: { type: Number, required: true },
    graded_at: { type: Date, default: Date.now }
  }, { collection: 'grades' });

// Course Join Request Schema
const joinRequestSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    requested_at: { type: Date, default: Date.now },
    processed_at: { type: Date, default: null },
    processed_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String, default: '' }
  }, { collection: 'join_requests' });
  
  // Define the Models
const User = mongoose.model('User', userSchema);
const Course = mongoose.model('Course', courseSchema);
const Assignment = mongoose.model('Assignment', assignmentSchema);
const Submission = mongoose.model('Submission', submissionSchema);
const Attendance = mongoose.model('Attendance', attendanceSchema);
const Grade = mongoose.model('Grade', gradeSchema);
const JoinRequest = mongoose.model('JoinRequest', joinRequestSchema);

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

// Middleware for teacher token verification
const verifyTeacherToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ 
      error: 'Access denied. No token provided.' 
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check if the user is a teacher
    if (decoded.role !== 'T') {
      return res.status(403).json({ 
        error: 'Access denied. Teacher privileges required.' 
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

// Middleware for student token verification
const verifyStudentToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ 
      error: 'Access denied. No token provided.' 
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check if the user is a student
    if (decoded.role !== 'S') {
      return res.status(403).json({ 
        error: 'Access denied. Student privileges required.' 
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

// ========== TEACHER API ENDPOINTS ==========

// Get courses that a teacher is mentoring
app.get('/api/teacher/courses', verifyTeacherToken, async (req, res) => {
  try {
    const teacherId = req.user.userId;
    
    const courses = await Course.find({ mentor: teacherId })
      .populate('students', 'name email')
      .populate('mentor', 'name email')
      .sort({ created_at: -1 });
    
    res.json(courses);
  } catch (error) {
    console.error('Error fetching teacher courses:', error);
    res.status(500).json({ error: 'Failed to fetch teacher courses' });
  }
});

// Get students for a specific course (teacher can only see students in their courses)
app.get('/api/teacher/courses/:courseId/students', verifyTeacherToken, async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const teacherId = req.user.userId;
    
    // Verify teacher is mentoring this course
    const course = await Course.findOne({ 
      _id: courseId, 
      mentor: teacherId 
    }).populate('students', 'name email role');
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found or you are not mentoring this course' });
    }
    
    res.json({
      course: {
        _id: course._id,
        course_name: course.course_name
      },
      students: course.students
    });
  } catch (error) {
    console.error('Error fetching course students:', error);
    res.status(500).json({ error: 'Failed to fetch course students' });
  }
});

// Add students to a course (teacher can only add to courses they mentor)
app.post('/api/teacher/courses/:courseId/students', verifyTeacherToken, async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const teacherId = req.user.userId;
    const { studentIds } = req.body;
    
    if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ error: 'Student IDs array is required' });
    }
    
    // Verify teacher is mentoring this course
    const course = await Course.findOne({ 
      _id: courseId, 
      mentor: teacherId 
    });
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found or you are not mentoring this course' });
    }
    
    // Verify all student IDs exist and are students
    const students = await User.find({ 
      _id: { $in: studentIds },
      role: 'student'
    });
    
    if (students.length !== studentIds.length) {
      return res.status(400).json({ error: 'Some student IDs are invalid or not students' });
    }
    
    // Add students to course (avoid duplicates)
    const existingStudentIds = course.students.map(id => id.toString());
    const newStudentIds = studentIds.filter(id => !existingStudentIds.includes(id));
    
    if (newStudentIds.length === 0) {
      return res.status(400).json({ error: 'All students are already enrolled in this course' });
    }
    
    course.students = [...course.students, ...newStudentIds];
    course.updated_at = new Date();
    await course.save();
    
    // Get updated course with populated data
    const updatedCourse = await Course.findById(courseId)
      .populate('students', 'name email')
      .populate('mentor', 'name email');
    
    res.json({
      message: `Successfully added ${newStudentIds.length} student(s) to course`,
      course: updatedCourse
    });
    
  } catch (error) {
    console.error('Error adding students to course:', error);
    res.status(500).json({ error: 'Failed to add students to course' });
  }
});

// Remove students from a course (teacher can only remove from courses they mentor)
app.delete('/api/teacher/courses/:courseId/students', verifyTeacherToken, async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const teacherId = req.user.userId;
    const { studentIds } = req.body;
    
    if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ error: 'Student IDs array is required' });
    }
    
    // Verify teacher is mentoring this course
    const course = await Course.findOne({ 
      _id: courseId, 
      mentor: teacherId 
    });
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found or you are not mentoring this course' });
    }
    
    // Remove students from course
    const originalCount = course.students.length;
    course.students = course.students.filter(studentId => !studentIds.includes(studentId.toString()));
    const removedCount = originalCount - course.students.length;
    
    course.updated_at = new Date();
    await course.save();
    
    // Get updated course with populated data
    const updatedCourse = await Course.findById(courseId)
      .populate('students', 'name email')
      .populate('mentor', 'name email');
    
    res.json({
      message: `Successfully removed ${removedCount} student(s) from course`,
      course: updatedCourse
    });
    
  } catch (error) {
    console.error('Error removing students from course:', error);
    res.status(500).json({ error: 'Failed to remove students from course' });
  }
});

// Search students by email (for teacher to find students to add)
app.get('/api/teacher/students/search', verifyTeacherToken, async (req, res) => {
  try {
    const { email } = req.query;
    
    if (!email || email.length < 2) {
      return res.json([]);
    }
    
    const students = await User.find({ 
      email: { $regex: email, $options: 'i' },
      role: 'student'
    })
      .select('_id name email')
      .limit(10);
    
    res.json(students);
  } catch (error) {
    console.error('Error searching students:', error);
    res.status(500).json({ error: 'Failed to search students' });
  }
});

// ========== ASSIGNMENT MANAGEMENT ==========

// Get assignments for teacher's courses
app.get('/api/teacher/assignments', verifyTeacherToken, async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const { courseId } = req.query;
    
    let query = { teacher: teacherId };
    if (courseId) {
      query.course = courseId;
    }
    
    const assignments = await Assignment.find(query)
      .populate('course', 'course_name')
      .populate('teacher', 'name email')
      .sort({ created_at: -1 });
    
    res.json(assignments);
  } catch (error) {
    console.error('Error fetching assignments:', error);
    res.status(500).json({ error: 'Failed to fetch assignments' });
  }
});

// Create new assignment
app.post('/api/teacher/assignments', verifyTeacherToken, async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const { title, description, type, courseId, due_date, max_marks, instructions } = req.body;
    
    // Verify teacher is mentoring this course
    const course = await Course.findOne({ 
      _id: courseId, 
      mentor: teacherId 
    });
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found or you are not mentoring this course' });
    }
    
    const assignment = new Assignment({
      title,
      description,
      type,
      course: courseId,
      teacher: teacherId,
      due_date: new Date(due_date),
      max_marks: parseInt(max_marks),
      instructions: instructions || ''
    });
    
    const savedAssignment = await assignment.save();
    const populatedAssignment = await Assignment.findById(savedAssignment._id)
      .populate('course', 'course_name')
      .populate('teacher', 'name email');
    
    res.status(201).json(populatedAssignment);
  } catch (error) {
    console.error('Error creating assignment:', error);
    res.status(500).json({ error: 'Failed to create assignment' });
  }
});

// Update assignment
app.put('/api/teacher/assignments/:id', verifyTeacherToken, async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const assignmentId = req.params.id;
    const { title, description, due_date, max_marks, instructions, is_active } = req.body;
    
    const assignment = await Assignment.findOne({ 
      _id: assignmentId, 
      teacher: teacherId 
    });
    
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found or you are not the teacher' });
    }
    
    const updateData = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (due_date) updateData.due_date = new Date(due_date);
    if (max_marks) updateData.max_marks = parseInt(max_marks);
    if (instructions !== undefined) updateData.instructions = instructions;
    if (is_active !== undefined) updateData.is_active = is_active;
    updateData.updated_at = new Date();
    
    const updatedAssignment = await Assignment.findByIdAndUpdate(
      assignmentId,
      updateData,
      { new: true, runValidators: true }
    ).populate('course', 'course_name')
     .populate('teacher', 'name email');
    
    res.json(updatedAssignment);
  } catch (error) {
    console.error('Error updating assignment:', error);
    res.status(500).json({ error: 'Failed to update assignment' });
  }
});

// Delete assignment
app.delete('/api/teacher/assignments/:id', verifyTeacherToken, async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const assignmentId = req.params.id;
    
    const assignment = await Assignment.findOne({ 
      _id: assignmentId, 
      teacher: teacherId 
    });
    
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found or you are not the teacher' });
    }
    
    await Assignment.findByIdAndDelete(assignmentId);
    res.json({ message: 'Assignment deleted successfully' });
  } catch (error) {
    console.error('Error deleting assignment:', error);
    res.status(500).json({ error: 'Failed to delete assignment' });
  }
});

// ========== SUBMISSION & GRADING ==========

// Get submissions for an assignment
app.get('/api/teacher/assignments/:assignmentId/submissions', verifyTeacherToken, async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const assignmentId = req.params.assignmentId;
    
    // Verify teacher owns this assignment
    const assignment = await Assignment.findOne({ 
      _id: assignmentId, 
      teacher: teacherId 
    });
    
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found or you are not the teacher' });
    }
    
    const submissions = await Submission.find({ assignment: assignmentId })
      .populate('student', 'name email')
      .populate('assignment', 'title max_marks due_date')
      .sort({ submitted_at: -1 });
    
    res.json(submissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

// Grade a submission
app.put('/api/teacher/submissions/:submissionId/grade', verifyTeacherToken, async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const submissionId = req.params.submissionId;
    const { grade, feedback } = req.body;
    
    const submission = await Submission.findById(submissionId)
      .populate('assignment');
    
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }
    
    // Verify teacher owns the assignment
    const assignment = await Assignment.findOne({ 
      _id: submission.assignment._id, 
      teacher: teacherId 
    });
    
    if (!assignment) {
      return res.status(404).json({ error: 'You are not authorized to grade this submission' });
    }
    
    // Update submission
    submission.grade = parseInt(grade);
    submission.feedback = feedback || '';
    submission.graded_by = teacherId;
    submission.graded_at = new Date();
    await submission.save();
    
    // Create/update grade record for leaderboard
    const percentage = (parseInt(grade) / assignment.max_marks) * 100;
    await Grade.findOneAndUpdate(
      { 
        student: submission.student, 
        course: submission.course, 
        assignment: submission.assignment._id 
      },
      {
        student: submission.student,
        course: submission.course,
        assignment: submission.assignment._id,
        marks_obtained: parseInt(grade),
        max_marks: assignment.max_marks,
        percentage: percentage,
        graded_at: new Date()
      },
      { upsert: true, new: true }
    );
    
    const updatedSubmission = await Submission.findById(submissionId)
      .populate('student', 'name email')
      .populate('assignment', 'title max_marks');
    
    res.json(updatedSubmission);
  } catch (error) {
    console.error('Error grading submission:', error);
    res.status(500).json({ error: 'Failed to grade submission' });
  }
});

// ========== ATTENDANCE MANAGEMENT ==========

// Get attendance for a course
app.get('/api/teacher/courses/:courseId/attendance', verifyTeacherToken, async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const courseId = req.params.courseId;
    const { date } = req.query;
    
    // Verify teacher is mentoring this course
    const course = await Course.findOne({ 
      _id: courseId, 
      mentor: teacherId 
    });
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found or you are not mentoring this course' });
    }
    
    let query = { course: courseId, teacher: teacherId };
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query.date = { $gte: startDate, $lt: endDate };
    }
    
    const attendance = await Attendance.find(query)
      .populate('student', 'name email')
      .populate('course', 'course_name')
      .sort({ date: -1 });
    
    res.json(attendance);
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({ error: 'Failed to fetch attendance' });
  }
});

// Mark attendance for a course
app.post('/api/teacher/courses/:courseId/attendance', verifyTeacherToken, async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const courseId = req.params.courseId;
    const { date, attendanceData } = req.body; // attendanceData: [{studentId, status, notes}]
    
    // Verify teacher is mentoring this course
    const course = await Course.findOne({ 
      _id: courseId, 
      mentor: teacherId 
    });
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found or you are not mentoring this course' });
    }
    
    // Delete existing attendance for this date
    await Attendance.deleteMany({ 
      course: courseId, 
      date: { 
        $gte: new Date(date), 
        $lt: new Date(new Date(date).getTime() + 24 * 60 * 60 * 1000) 
      } 
    });
    
    // Create new attendance records
    const attendanceRecords = attendanceData.map(record => ({
      course: courseId,
      student: record.studentId,
      teacher: teacherId,
      date: new Date(date),
      status: record.status,
      notes: record.notes || ''
    }));
    
    const savedAttendance = await Attendance.insertMany(attendanceRecords);
    const populatedAttendance = await Attendance.find({ 
      _id: { $in: savedAttendance.map(record => record._id) } 
    }).populate('student', 'name email');
    
    res.status(201).json(populatedAttendance);
  } catch (error) {
    console.error('Error marking attendance:', error);
    res.status(500).json({ error: 'Failed to mark attendance' });
  }
});

// ========== LEADERBOARD ==========

// Get leaderboard for a course
app.get('/api/teacher/courses/:courseId/leaderboard', verifyTeacherToken, async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const courseId = req.params.courseId;
    
    // Verify teacher is mentoring this course
    const course = await Course.findOne({ 
      _id: courseId, 
      mentor: teacherId 
    });
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found or you are not mentoring this course' });
    }
    
    // Get all grades for this course
    const grades = await Grade.find({ course: courseId })
      .populate('student', 'name email')
      .populate('assignment', 'title type');
    
    // Calculate average percentage for each student
    const studentStats = {};
    grades.forEach(grade => {
      const studentId = grade.student._id.toString();
      if (!studentStats[studentId]) {
        studentStats[studentId] = {
          student: grade.student,
          totalMarks: 0,
          maxMarks: 0,
          assignmentCount: 0,
          assignments: []
        };
      }
      studentStats[studentId].totalMarks += grade.marks_obtained;
      studentStats[studentId].maxMarks += grade.max_marks;
      studentStats[studentId].assignmentCount++;
      studentStats[studentId].assignments.push({
        assignment: grade.assignment,
        marks: grade.marks_obtained,
        maxMarks: grade.max_marks,
        percentage: grade.percentage
      });
    });
    
    // Calculate average percentage and sort
    const leaderboard = Object.values(studentStats).map(stats => ({
      student: stats.student,
      totalMarks: stats.totalMarks,
      maxMarks: stats.maxMarks,
      averagePercentage: stats.maxMarks > 0 ? (stats.totalMarks / stats.maxMarks) * 100 : 0,
      assignmentCount: stats.assignmentCount,
      assignments: stats.assignments
    })).sort((a, b) => b.averagePercentage - a.averagePercentage);
    
    res.json({
      course: {
        _id: course._id,
        course_name: course.course_name
      },
      leaderboard
    });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// ========== STUDENT API ENDPOINTS ==========

// Get all available courses for students to browse
app.get('/api/student/courses', verifyStudentToken, async (req, res) => {
  try {
    const courses = await Course.find({ is_active: true })
      .populate('mentor', 'name email')
      .populate('students', 'name email')
      .sort({ created_at: -1 });
    
    res.json(courses);
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
});

// Get course details by ID
app.get('/api/student/courses/:courseId', verifyStudentToken, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId)
      .populate('mentor', 'name email')
      .populate('students', 'name email');
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    res.json(course);
  } catch (error) {
    console.error('Error fetching course details:', error);
    res.status(500).json({ error: 'Failed to fetch course details' });
  }
});

// Request to join a course
app.post('/api/student/courses/:courseId/join', verifyStudentToken, async (req, res) => {
  try {
    const studentId = req.user.userId;
    const courseId = req.params.courseId;
    
    // Check if course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    // Check if student is already enrolled
    if (course.students.includes(studentId)) {
      return res.status(400).json({ error: 'You are already enrolled in this course' });
    }
    
    // Check if there's already a pending request
    const existingRequest = await JoinRequest.findOne({
      student: studentId,
      course: courseId,
      status: 'pending'
    });
    
    if (existingRequest) {
      return res.status(400).json({ error: 'You already have a pending request for this course' });
    }
    
    // Create join request
    const joinRequest = new JoinRequest({
      student: studentId,
      course: courseId
    });
    
    await joinRequest.save();
    
    // Get student and course details for email
    const student = await User.findById(studentId);
    const populatedCourse = await Course.findById(courseId).populate('mentor', 'name email');
    
    // Send email to admin
    const mailOptions = {
      from: EMAIL_USER,
      to: ADMIN_EMAIL,
      subject: `New Course Join Request - ${populatedCourse.course_name}`,
      html: `
        <h2>New Course Join Request</h2>
        <p><strong>Student:</strong> ${student.name} (${student.email})</p>
        <p><strong>Course:</strong> ${populatedCourse.course_name}</p>
        <p><strong>Course Description:</strong> ${populatedCourse.description}</p>
        <p><strong>Course Duration:</strong> ${populatedCourse.time_period}</p>
        <p><strong>Course Price:</strong> $${populatedCourse.price}</p>
        <p><strong>Course Mentor:</strong> ${populatedCourse.mentor.map(m => m.name).join(', ')}</p>
        <p><strong>Requested At:</strong> ${new Date().toLocaleString()}</p>
        <p><strong>Student ID:</strong> ${studentId}</p>
        <p><strong>Course ID:</strong> ${courseId}</p>
        <br>
        <p>Please review this request in the admin dashboard.</p>
      `
    };
    
    try {
      await transporter.sendMail(mailOptions);
      console.log('Join request email sent successfully');
    } catch (emailError) {
      console.error('Error sending email:', emailError);
      // Don't fail the request if email fails
    }
    
    res.status(201).json({
      message: 'Join request submitted successfully. An email has been sent to the admin.',
      request: joinRequest
    });
    
  } catch (error) {
    console.error('Error creating join request:', error);
    res.status(500).json({ error: 'Failed to create join request' });
  }
});

// Get student's enrolled courses
app.get('/api/student/my-courses', verifyStudentToken, async (req, res) => {
  try {
    const studentId = req.user.userId;
    
    const courses = await Course.find({ students: studentId })
      .populate('mentor', 'name email')
      .populate('students', 'name email')
      .sort({ created_at: -1 });
    
    res.json(courses);
  } catch (error) {
    console.error('Error fetching student courses:', error);
    res.status(500).json({ error: 'Failed to fetch student courses' });
  }
});

// Get assignments for student's enrolled courses
app.get('/api/student/assignments', verifyStudentToken, async (req, res) => {
  try {
    const studentId = req.user.userId;
    const { courseId } = req.query;
    
    // Get student's enrolled courses
    const studentCourses = await Course.find({ students: studentId });
    const courseIds = studentCourses.map(course => course._id);
    
    let query = { course: { $in: courseIds }, is_active: true };
    if (courseId) {
      query.course = courseId;
    }
    
    const assignments = await Assignment.find(query)
      .populate('course', 'course_name')
      .populate('teacher', 'name email')
      .sort({ due_date: 1 });
    
    res.json(assignments);
  } catch (error) {
    console.error('Error fetching student assignments:', error);
    res.status(500).json({ error: 'Failed to fetch assignments' });
  }
});

// Get assignment details
app.get('/api/student/assignments/:assignmentId', verifyStudentToken, async (req, res) => {
  try {
    const studentId = req.user.userId;
    const assignmentId = req.params.assignmentId;
    
    const assignment = await Assignment.findById(assignmentId)
      .populate('course', 'course_name')
      .populate('teacher', 'name email');
    
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    
    // Check if student is enrolled in the course
    const course = await Course.findOne({ 
      _id: assignment.course._id, 
      students: studentId 
    });
    
    if (!course) {
      return res.status(403).json({ error: 'You are not enrolled in this course' });
    }
    
    // Check if student has already submitted
    const existingSubmission = await Submission.findOne({
      assignment: assignmentId,
      student: studentId
    });
    
    res.json({
      assignment,
      hasSubmitted: !!existingSubmission,
      submission: existingSubmission
    });
    
  } catch (error) {
    console.error('Error fetching assignment details:', error);
    res.status(500).json({ error: 'Failed to fetch assignment details' });
  }
});

// Submit assignment
app.post('/api/student/assignments/:assignmentId/submit', verifyStudentToken, async (req, res) => {
  try {
    const studentId = req.user.userId;
    const assignmentId = req.params.assignmentId;
    const { content } = req.body;
    
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    
    // Check if student is enrolled in the course
    const course = await Course.findOne({ 
      _id: assignment.course, 
      students: studentId 
    });
    
    if (!course) {
      return res.status(403).json({ error: 'You are not enrolled in this course' });
    }
    
    // Check if already submitted
    const existingSubmission = await Submission.findOne({
      assignment: assignmentId,
      student: studentId
    });
    
    if (existingSubmission) {
      return res.status(400).json({ error: 'You have already submitted this assignment' });
    }
    
    // Check if due date has passed
    const now = new Date();
    const isLate = now > assignment.due_date;
    
    const submission = new Submission({
      assignment: assignmentId,
      student: studentId,
      course: assignment.course,
      content,
      is_late: isLate
    });
    
    await submission.save();
    
    const populatedSubmission = await Submission.findById(submission._id)
      .populate('assignment', 'title due_date max_marks')
      .populate('course', 'course_name');
    
    res.status(201).json({
      message: isLate ? 'Assignment submitted successfully (Late submission)' : 'Assignment submitted successfully',
      submission: populatedSubmission
    });
    
  } catch (error) {
    console.error('Error submitting assignment:', error);
    res.status(500).json({ error: 'Failed to submit assignment' });
  }
});

// Get student's grades
app.get('/api/student/grades', verifyStudentToken, async (req, res) => {
  try {
    const studentId = req.user.userId;
    const { courseId } = req.query;
    
    // Get student's enrolled courses
    const studentCourses = await Course.find({ students: studentId });
    const courseIds = studentCourses.map(course => course._id);
    
    let query = { student: studentId };
    if (courseId) {
      query.course = courseId;
    } else {
      query.course = { $in: courseIds };
    }
    
    const grades = await Grade.find(query)
      .populate('course', 'course_name')
      .populate('assignment', 'title type')
      .sort({ graded_at: -1 });
    
    res.json(grades);
  } catch (error) {
    console.error('Error fetching student grades:', error);
    res.status(500).json({ error: 'Failed to fetch grades' });
  }
});

// Get student's submissions
app.get('/api/student/submissions', verifyStudentToken, async (req, res) => {
  try {
    const studentId = req.user.userId;
    const { courseId } = req.query;
    
    // Get student's enrolled courses
    const studentCourses = await Course.find({ students: studentId });
    const courseIds = studentCourses.map(course => course._id);
    
    let query = { student: studentId };
    if (courseId) {
      query.course = courseId;
    } else {
      query.course = { $in: courseIds };
    }
    
    const submissions = await Submission.find(query)
      .populate('assignment', 'title type due_date max_marks')
      .populate('course', 'course_name')
      .sort({ submitted_at: -1 });
    
    res.json(submissions);
  } catch (error) {
    console.error('Error fetching student submissions:', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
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
