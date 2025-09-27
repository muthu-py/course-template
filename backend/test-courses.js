// Test script to add sample courses to the database
import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';

const MONGO_URI = process.env.test;

// Connect to MongoDB
mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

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

const Course = mongoose.model('Course', courseSchema);

// Sample courses to add
const sampleCourses = [
  {
    course_name: "Cloud Computing with AWS",
    description: "Master AWS cloud services, deployment strategies, and DevOps practices. Learn to build scalable applications using EC2, S3, Lambda, and more.",
    time_period: "4 Months",
    price: 399.5,
    is_active: true
  },
  {
    course_name: "Full-Stack Web Development",
    description: "Complete web development course covering HTML, CSS, JavaScript, React, Node.js, and database management. Build real-world projects.",
    time_period: "6 Months",
    price: 599.99,
    is_active: true
  },
  {
    course_name: "Data Science with Python",
    description: "Learn data analysis, machine learning, and statistical modeling using Python, Pandas, NumPy, and scikit-learn. Work with real datasets.",
    time_period: "5 Months",
    price: 499.99,
    is_active: true
  },
  {
    course_name: "Mobile App Development",
    description: "Build iOS and Android apps using React Native. Learn mobile UI/UX design, API integration, and app store deployment.",
    time_period: "3 Months",
    price: 349.99,
    is_active: false
  },
  {
    course_name: "Cybersecurity Fundamentals",
    description: "Introduction to cybersecurity concepts, network security, ethical hacking, and security best practices for modern applications.",
    time_period: "4 Months",
    price: 449.99,
    is_active: true
  },
  {
    course_name: "Machine Learning & AI",
    description: "Advanced course covering deep learning, neural networks, computer vision, and natural language processing using TensorFlow and PyTorch.",
    time_period: "8 Months",
    price: 799.99,
    is_active: true
  }
];

async function addSampleCourses() {
  try {
    // Clear existing courses (optional)
    await Course.deleteMany({});
    console.log('Cleared existing courses');
    
    // Add sample courses
    const createdCourses = await Course.insertMany(sampleCourses);
    console.log('Added sample courses:', createdCourses.length);
    
    // Fetch and display all courses
    const allCourses = await Course.find({});
    console.log('All courses in database:');
    allCourses.forEach(course => {
      console.log(`- ${course.course_name}: $${course.price} (${course.time_period}) - ${course.is_active ? 'Active' : 'Inactive'}`);
    });
    
  } catch (error) {
    console.error('Error adding courses:', error);
  } finally {
    mongoose.connection.close();
  }
}

addSampleCourses();
