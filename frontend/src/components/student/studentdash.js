import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './StudentDash.css';

const StudentDash = () => {
  // Navigation state
  const [activeTab, setActiveTab] = useState('courses');
  
  // Courses state
  const [availableCourses, setAvailableCourses] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [showCourseDetails, setShowCourseDetails] = useState(false);

  // Assignments state
  const [assignments, setAssignments] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [submissionContent, setSubmissionContent] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);

  // Grades state
  const [grades, setGrades] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  // Get auth token from localStorage
  const getAuthToken = () => {
    return localStorage.getItem('token');
  };

  // Fetch available courses
  const fetchAvailableCourses = useCallback(async () => {
    try {
      const token = getAuthToken();
      const response = await axios.get('http://localhost:3000/api/student/courses', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setAvailableCourses(response.data);
    } catch (error) {
      console.error('Error fetching available courses:', error);
      setError('Failed to fetch available courses');
    }
  }, []);

  // Fetch my enrolled courses
  const fetchMyCourses = useCallback(async () => {
    try {
      const token = getAuthToken();
      const response = await axios.get('http://localhost:3000/api/student/my-courses', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setMyCourses(response.data);
    } catch (error) {
      console.error('Error fetching my courses:', error);
      setError('Failed to fetch my courses');
    }
  }, []);

  // Fetch assignments
  const fetchAssignments = useCallback(async (courseId = '') => {
    try {
      const token = getAuthToken();
      const url = courseId 
        ? `http://localhost:3000/api/student/assignments?courseId=${courseId}`
        : 'http://localhost:3000/api/student/assignments';
      
      const response = await axios.get(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setAssignments(response.data);
    } catch (error) {
      console.error('Error fetching assignments:', error);
      setError('Failed to fetch assignments');
    }
  }, []);

  // Fetch grades
  const fetchGrades = useCallback(async (courseId = '') => {
    try {
      const token = getAuthToken();
      const url = courseId 
        ? `http://localhost:3000/api/student/grades?courseId=${courseId}`
        : 'http://localhost:3000/api/student/grades';
      
      const response = await axios.get(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setGrades(response.data);
    } catch (error) {
      console.error('Error fetching grades:', error);
      setError('Failed to fetch grades');
    }
  }, []);

  // Join course
  const handleJoinCourse = async (courseId) => {
    try {
      const token = getAuthToken();
      const response = await axios.post(`http://localhost:3000/api/student/courses/${courseId}/join`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      alert(response.data.message);
      fetchAvailableCourses();
    } catch (error) {
      console.error('Error joining course:', error);
      setError(error.response?.data?.error || 'Failed to join course');
    }
  };

  // View course details
  const viewCourseDetails = async (courseId) => {
    try {
      const token = getAuthToken();
      const response = await axios.get(`http://localhost:3000/api/student/courses/${courseId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setSelectedCourse(response.data);
      setShowCourseDetails(true);
    } catch (error) {
      console.error('Error fetching course details:', error);
      setError('Failed to fetch course details');
    }
  };

  // View assignment details
  const viewAssignmentDetails = async (assignmentId) => {
    try {
      const token = getAuthToken();
      const response = await axios.get(`http://localhost:3000/api/student/assignments/${assignmentId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setSelectedAssignment(response.data);
      setHasSubmitted(response.data.hasSubmitted);
      setSubmissionContent(response.data.submission?.content || '');
      setShowAssignmentModal(true);
    } catch (error) {
      console.error('Error fetching assignment details:', error);
      setError('Failed to fetch assignment details');
    }
  };

  // Submit assignment
  const handleSubmitAssignment = async (e) => {
    e.preventDefault();
    try {
      const token = getAuthToken();
      await axios.post(`http://localhost:3000/api/student/assignments/${selectedAssignment.assignment._id}/submit`, {
        content: submissionContent
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      setShowAssignmentModal(false);
      setSubmissionContent('');
      fetchAssignments();
    } catch (error) {
      console.error('Error submitting assignment:', error);
      setError(error.response?.data?.error || 'Failed to submit assignment');
    }
  };

  // Load data based on active tab
  useEffect(() => {
    if (activeTab === 'courses') {
      fetchAvailableCourses();
      fetchMyCourses();
    } else if (activeTab === 'assignments') {
      fetchAssignments();
    } else if (activeTab === 'grades') {
      fetchGrades();
    }
  }, [activeTab, fetchAvailableCourses, fetchMyCourses, fetchAssignments, fetchGrades]);

  return (
    <div className="student-dashboard">
      <div className="student-header">
        <h1>Student Dashboard</h1>
        <p>Browse courses, submit assignments, and track your progress</p>
      </div>

      {/* Navigation Tabs */}
      <div className="student-navbar">
        <div className="nav-tabs">
          <button 
            className={`nav-tab ${activeTab === 'courses' ? 'active' : ''}`}
            onClick={() => setActiveTab('courses')}
          >
            📚 Courses
          </button>
          <button 
            className={`nav-tab ${activeTab === 'assignments' ? 'active' : ''}`}
            onClick={() => setActiveTab('assignments')}
          >
            📝 Assignments
          </button>
          <button 
            className={`nav-tab ${activeTab === 'grades' ? 'active' : ''}`}
            onClick={() => setActiveTab('grades')}
          >
            📊 Grades
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* Courses Section */}
      {activeTab === 'courses' && (
        <div className="courses-section">
          <div className="courses-header">
            <h2>Available Courses</h2>
            <p>Browse and join courses</p>
          </div>

          <div className="courses-grid">
            {availableCourses.length === 0 ? (
              <div className="no-courses">
                <p>No courses available at the moment.</p>
              </div>
            ) : (
              availableCourses.map(course => (
                <div key={course._id} className="course-card">
                  <div className="course-header">
                    <h3>{course.course_name}</h3>
                    <div className="course-status">
                      <span className={`status-badge ${course.is_active ? 'active' : 'inactive'}`}>
                        {course.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="course-content">
                    <p className="course-description">{course.description}</p>
                    
                    <div className="course-details">
                      <div className="detail-item">
                        <span className="label">Duration:</span>
                        <span className="value">{course.time_period}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Price:</span>
                        <span className="value">${course.price}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Students:</span>
                        <span className="value">{course.students ? course.students.length : 0}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Mentor:</span>
                        <span className="value">{course.mentor ? course.mentor.map(m => m.name).join(', ') : 'Not assigned'}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="course-actions">
                    <button 
                      onClick={() => viewCourseDetails(course._id)}
                      className="view-details-btn"
                    >
                      View Details
                    </button>
                    <button 
                      onClick={() => handleJoinCourse(course._id)}
                      className="join-course-btn"
                    >
                      Join Course
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* My Enrolled Courses */}
          <div className="my-courses-section">
            <h2>My Enrolled Courses</h2>
            <div className="courses-grid">
              {myCourses.length === 0 ? (
                <div className="no-courses">
                  <p>You are not enrolled in any courses yet.</p>
                </div>
              ) : (
                myCourses.map(course => (
                  <div key={course._id} className="course-card enrolled">
                    <div className="course-header">
                      <h3>{course.course_name}</h3>
                      <span className="enrolled-badge">Enrolled</span>
                    </div>
                    
                    <div className="course-content">
                      <p className="course-description">{course.description}</p>
                      
                      <div className="course-details">
                        <div className="detail-item">
                          <span className="label">Duration:</span>
                          <span className="value">{course.time_period}</span>
                        </div>
                        <div className="detail-item">
                          <span className="label">Mentor:</span>
                          <span className="value">{course.mentor ? course.mentor.map(m => m.name).join(', ') : 'Not assigned'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Assignments Section */}
      {activeTab === 'assignments' && (
        <div className="assignments-section">
          <div className="assignments-header">
            <h2>My Assignments</h2>
            <p>View and submit assignments from your enrolled courses</p>
          </div>

          <div className="assignments-grid">
            {assignments.length === 0 ? (
              <div className="no-assignments">
                <p>No assignments available at the moment.</p>
              </div>
            ) : (
              assignments.map(assignment => (
                <div key={assignment._id} className="assignment-card">
                  <div className="assignment-header">
                    <h3>{assignment.title}</h3>
                    <span className={`type-badge ${assignment.type}`}>
                      {assignment.type === 'assignment' ? '📝 Assignment' : '❓ Quiz'}
                    </span>
                  </div>
                  
                  <div className="assignment-content">
                    <p className="assignment-description">{assignment.description}</p>
                    
                    <div className="assignment-details">
                      <div className="detail-item">
                        <span className="label">Course:</span>
                        <span className="value">{assignment.course.course_name}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Due Date:</span>
                        <span className="value">{new Date(assignment.due_date).toLocaleDateString()}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Max Marks:</span>
                        <span className="value">{assignment.max_marks}</span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Teacher:</span>
                        <span className="value">{assignment.teacher.name}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="assignment-actions">
                    <button 
                      onClick={() => viewAssignmentDetails(assignment._id)}
                      className="view-assignment-btn"
                    >
                      View & Submit
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Grades Section */}
      {activeTab === 'grades' && (
        <div className="grades-section">
          <div className="grades-header">
            <h2>My Grades</h2>
            <p>View your grades and feedback</p>
          </div>

          <div className="grades-list">
            {grades.length === 0 ? (
              <div className="no-grades">
                <p>No grades available yet.</p>
              </div>
            ) : (
              grades.map(grade => (
                <div key={grade._id} className="grade-card">
                  <div className="grade-header">
                    <h3>{grade.assignment.title}</h3>
                    <span className="grade-score">
                      {grade.marks_obtained}/{grade.max_marks} ({grade.percentage.toFixed(1)}%)
                    </span>
                  </div>
                  
                  <div className="grade-details">
                    <div className="detail-item">
                      <span className="label">Course:</span>
                      <span className="value">{grade.course.course_name}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Assignment Type:</span>
                      <span className="value">{grade.assignment.type}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Graded On:</span>
                      <span className="value">{new Date(grade.graded_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Course Details Modal */}
      {showCourseDetails && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{selectedCourse?.course_name}</h3>
              <button 
                onClick={() => setShowCourseDetails(false)}
                className="close-btn"
              >
                ×
              </button>
            </div>

            <div className="modal-content">
              <div className="course-details-full">
                <p className="course-description">{selectedCourse?.description}</p>
                
                <div className="course-info">
                  <div className="info-item">
                    <strong>Duration:</strong> {selectedCourse?.time_period}
                  </div>
                  <div className="info-item">
                    <strong>Price:</strong> ${selectedCourse?.price}
                  </div>
                  <div className="info-item">
                    <strong>Students Enrolled:</strong> {selectedCourse?.students?.length || 0}
                  </div>
                  <div className="info-item">
                    <strong>Mentor:</strong> {selectedCourse?.mentor?.map(m => m.name).join(', ') || 'Not assigned'}
                  </div>
                </div>
              </div>

              <div className="modal-actions">
                <button 
                  onClick={() => {
                    handleJoinCourse(selectedCourse._id);
                    setShowCourseDetails(false);
                  }}
                  className="join-course-btn"
                >
                  Join Course
                </button>
                <button 
                  onClick={() => setShowCourseDetails(false)}
                  className="cancel-btn"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {showAssignmentModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{selectedAssignment?.assignment.title}</h3>
              <button 
                onClick={() => setShowAssignmentModal(false)}
                className="close-btn"
              >
                ×
              </button>
            </div>

            <div className="modal-content">
              <div className="assignment-details-full">
                <p className="assignment-description">{selectedAssignment?.assignment.description}</p>
                
                <div className="assignment-info">
                  <div className="info-item">
                    <strong>Course:</strong> {selectedAssignment?.assignment.course.course_name}
                  </div>
                  <div className="info-item">
                    <strong>Due Date:</strong> {new Date(selectedAssignment?.assignment.due_date).toLocaleString()}
                  </div>
                  <div className="info-item">
                    <strong>Max Marks:</strong> {selectedAssignment?.assignment.max_marks}
                  </div>
                  <div className="info-item">
                    <strong>Teacher:</strong> {selectedAssignment?.assignment.teacher.name}
                  </div>
                </div>

                {selectedAssignment?.assignment.instructions && (
                  <div className="instructions">
                    <strong>Instructions:</strong>
                    <p>{selectedAssignment.assignment.instructions}</p>
                  </div>
                )}

                {hasSubmitted ? (
                  <div className="submission-status">
                    <h4>Your Submission:</h4>
                    <div className="submission-content">
                      {selectedAssignment?.submission?.content}
                    </div>
                    <p className="submission-status-text">
                      Status: {selectedAssignment?.submission?.is_late ? 'Late Submission' : 'Submitted on time'}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitAssignment}>
                    <div className="form-group">
                      <label>Your Submission:</label>
                      <textarea
                        value={submissionContent}
                        onChange={(e) => setSubmissionContent(e.target.value)}
                        rows="8"
                        placeholder="Write your assignment submission here..."
                        required
                      />
                    </div>

                    <div className="modal-actions">
                      <button type="submit" className="submit-btn">
                        Submit Assignment
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setShowAssignmentModal(false)}
                        className="cancel-btn"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDash;
