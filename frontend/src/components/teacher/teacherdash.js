import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './TeacherDash.css';

const TeacherDash = () => {
  // Navigation state
  const [activeTab, setActiveTab] = useState('courses');
  
  // Courses state
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [courseStudents, setCourseStudents] = useState([]);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [studentsToRemove, setStudentsToRemove] = useState([]);

  // Assignments state
  const [assignments, setAssignments] = useState([]);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [assignmentFormData, setAssignmentFormData] = useState({
    title: '',
    description: '',
    type: 'assignment',
    courseId: '',
    due_date: '',
    max_marks: '',
    instructions: ''
  });

  // Grading state
  const [submissions, setSubmissions] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [gradingModal, setGradingModal] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [gradeFormData, setGradeFormData] = useState({
    grade: '',
    feedback: ''
  });

  // Attendance state
  const [attendance, setAttendance] = useState([]);
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceModal, setAttendanceModal] = useState(false);
  const [attendanceData, setAttendanceData] = useState([]);

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState([]);
  const [selectedCourseForLeaderboard, setSelectedCourseForLeaderboard] = useState(null);

  // Get auth token from localStorage
  const getAuthToken = () => {
    return localStorage.getItem('token');
  };

  // Fetch teacher's courses
  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      const response = await axios.get('http://localhost:3000/api/teacher/courses', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setCourses(response.data);
      setError('');
    } catch (error) {
      console.error('Error fetching courses:', error);
      setError('Failed to fetch courses. Please check your authentication.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch students for a specific course
  const fetchCourseStudents = useCallback(async (courseId) => {
    try {
      const token = getAuthToken();
      const response = await axios.get(`http://localhost:3000/api/teacher/courses/${courseId}/students`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setCourseStudents(response.data.students);
    } catch (error) {
      console.error('Error fetching course students:', error);
      setError('Failed to fetch course students');
    }
  }, []);

  // Search students by email
  const searchStudents = useCallback(async (email) => {
    if (email.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      const token = getAuthToken();
      const response = await axios.get(`http://localhost:3000/api/teacher/students/search?email=${email}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setSearchResults(response.data);
    } catch (error) {
      console.error('Error searching students:', error);
      setError('Failed to search students');
    }
  }, []);

  // Handle student search input
  const handleStudentSearch = (e) => {
    const value = e.target.value;
    setStudentSearch(value);
    searchStudents(value);
  };

  // Handle student selection
  const handleStudentSelect = (student) => {
    if (!selectedStudents.find(s => s._id === student._id)) {
      setSelectedStudents([...selectedStudents, student]);
    }
    setStudentSearch('');
    setSearchResults([]);
  };

  // Remove selected student
  const removeSelectedStudent = (studentId) => {
    setSelectedStudents(selectedStudents.filter(student => student._id !== studentId));
  };

  // Add students to course
  const handleAddStudents = async () => {
    if (!selectedCourse || selectedStudents.length === 0) return;

    try {
      const token = getAuthToken();
      const studentIds = selectedStudents.map(student => student._id);
      
      await axios.post(`http://localhost:3000/api/teacher/courses/${selectedCourse._id}/students`, {
        studentIds: studentIds
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      setSelectedStudents([]);
      setShowStudentModal(false);
      fetchCourses();
      fetchCourseStudents(selectedCourse._id);
    } catch (error) {
      console.error('Error adding students:', error);
      setError('Failed to add students to course');
    }
  };

  // Remove students from course
  const handleRemoveStudents = async () => {
    if (!selectedCourse || studentsToRemove.length === 0) return;

    try {
      const token = getAuthToken();
      const studentIds = studentsToRemove.map(student => student._id);
      
      await axios.delete(`http://localhost:3000/api/teacher/courses/${selectedCourse._id}/students`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        data: {
          studentIds: studentIds
        }
      });

      setStudentsToRemove([]);
      setShowRemoveModal(false);
      fetchCourses();
      fetchCourseStudents(selectedCourse._id);
    } catch (error) {
      console.error('Error removing students:', error);
      setError('Failed to remove students from course');
    }
  };

  // Open add students modal
  const openAddStudentsModal = (course) => {
    setSelectedCourse(course);
    setSelectedStudents([]);
    setStudentSearch('');
    setSearchResults([]);
    setShowStudentModal(true);
  };

  // Open remove students modal
  const openRemoveStudentsModal = async (course) => {
    setSelectedCourse(course);
    setStudentsToRemove([]);
    await fetchCourseStudents(course._id);
    setShowRemoveModal(true);
  };

  // Handle student selection for removal
  const handleStudentSelectForRemoval = (student) => {
    if (studentsToRemove.find(s => s._id === student._id)) {
      setStudentsToRemove(studentsToRemove.filter(s => s._id !== student._id));
    } else {
      setStudentsToRemove([...studentsToRemove, student]);
    }
  };

  // ========== ASSIGNMENT FUNCTIONS ==========
  
  // Fetch assignments
  const fetchAssignments = useCallback(async (courseId = '') => {
    try {
      const token = getAuthToken();
      const url = courseId 
        ? `http://localhost:3000/api/teacher/assignments?courseId=${courseId}`
        : 'http://localhost:3000/api/teacher/assignments';
      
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

  // Handle assignment form input
  const handleAssignmentInputChange = (e) => {
    const { name, value } = e.target;
    setAssignmentFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Create assignment
  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    try {
      const token = getAuthToken();
      await axios.post('http://localhost:3000/api/teacher/assignments', assignmentFormData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      setShowAssignmentModal(false);
      setAssignmentFormData({
        title: '',
        description: '',
        type: 'assignment',
        courseId: '',
        due_date: '',
        max_marks: '',
        instructions: ''
      });
      fetchAssignments();
    } catch (error) {
      console.error('Error creating assignment:', error);
      setError('Failed to create assignment');
    }
  };

  // Update assignment
  const handleUpdateAssignment = async (e) => {
    e.preventDefault();
    try {
      const token = getAuthToken();
      await axios.put(`http://localhost:3000/api/teacher/assignments/${editingAssignment._id}`, assignmentFormData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      setEditingAssignment(null);
      setShowAssignmentModal(false);
      setAssignmentFormData({
        title: '',
        description: '',
        type: 'assignment',
        courseId: '',
        due_date: '',
        max_marks: '',
        instructions: ''
      });
      fetchAssignments();
    } catch (error) {
      console.error('Error updating assignment:', error);
      setError('Failed to update assignment');
    }
  };

  // Delete assignment
  const handleDeleteAssignment = async (assignmentId) => {
    if (window.confirm('Are you sure you want to delete this assignment?')) {
      try {
        const token = getAuthToken();
        await axios.delete(`http://localhost:3000/api/teacher/assignments/${assignmentId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        fetchAssignments();
      } catch (error) {
        console.error('Error deleting assignment:', error);
        setError('Failed to delete assignment');
      }
    }
  };

  // Start editing assignment
  const startEditAssignment = (assignment) => {
    setEditingAssignment(assignment);
    setAssignmentFormData({
      title: assignment.title,
      description: assignment.description,
      type: assignment.type,
      courseId: assignment.course._id,
      due_date: new Date(assignment.due_date).toISOString().split('T')[0],
      max_marks: assignment.max_marks.toString(),
      instructions: assignment.instructions
    });
    setShowAssignmentModal(true);
  };

  // ========== GRADING FUNCTIONS ==========
  
  // Fetch submissions for an assignment
  const fetchSubmissions = useCallback(async (assignmentId) => {
    try {
      const token = getAuthToken();
      const response = await axios.get(`http://localhost:3000/api/teacher/assignments/${assignmentId}/submissions`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setSubmissions(response.data);
    } catch (error) {
      console.error('Error fetching submissions:', error);
      setError('Failed to fetch submissions');
    }
  }, []);

  // Open grading modal
  const openGradingModal = (submission) => {
    setSelectedSubmission(submission);
    setGradeFormData({
      grade: submission.grade || '',
      feedback: submission.feedback || ''
    });
    setGradingModal(true);
  };

  // Handle grade form input
  const handleGradeInputChange = (e) => {
    const { name, value } = e.target;
    setGradeFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Submit grade
  const handleSubmitGrade = async (e) => {
    e.preventDefault();
    try {
      const token = getAuthToken();
      await axios.put(`http://localhost:3000/api/teacher/submissions/${selectedSubmission._id}/grade`, gradeFormData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      setGradingModal(false);
      setGradeFormData({ grade: '', feedback: '' });
      fetchSubmissions(selectedAssignment._id);
    } catch (error) {
      console.error('Error submitting grade:', error);
      setError('Failed to submit grade');
    }
  };

  // ========== ATTENDANCE FUNCTIONS ==========
  
  // Fetch attendance for a course
  const fetchAttendance = useCallback(async (courseId, date) => {
    try {
      const token = getAuthToken();
      const response = await axios.get(`http://localhost:3000/api/teacher/courses/${courseId}/attendance?date=${date}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setAttendance(response.data);
    } catch (error) {
      console.error('Error fetching attendance:', error);
      setError('Failed to fetch attendance');
    }
  }, []);

  // Open attendance modal
  const openAttendanceModal = async (course) => {
    setSelectedCourse(course);
    await fetchCourseStudents(course._id);
    setAttendanceData(courseStudents.map(student => ({
      studentId: student._id,
      studentName: student.name,
      status: 'present',
      notes: ''
    })));
    setAttendanceModal(true);
  };

  // Handle attendance status change
  const handleAttendanceStatusChange = (studentId, status) => {
    setAttendanceData(prev => prev.map(record => 
      record.studentId === studentId 
        ? { ...record, status }
        : record
    ));
  };

  // Handle attendance notes change
  const handleAttendanceNotesChange = (studentId, notes) => {
    setAttendanceData(prev => prev.map(record => 
      record.studentId === studentId 
        ? { ...record, notes }
        : record
    ));
  };

  // Submit attendance
  const handleSubmitAttendance = async (e) => {
    e.preventDefault();
    try {
      const token = getAuthToken();
      await axios.post(`http://localhost:3000/api/teacher/courses/${selectedCourse._id}/attendance`, {
        date: attendanceDate,
        attendanceData: attendanceData
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      setAttendanceModal(false);
      fetchAttendance(selectedCourse._id, attendanceDate);
    } catch (error) {
      console.error('Error submitting attendance:', error);
      setError('Failed to submit attendance');
    }
  };

  // ========== LEADERBOARD FUNCTIONS ==========
  
  // Fetch leaderboard for a course
  const fetchLeaderboard = useCallback(async (courseId) => {
    try {
      const token = getAuthToken();
      const response = await axios.get(`http://localhost:3000/api/teacher/courses/${courseId}/leaderboard`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setLeaderboard(response.data.leaderboard);
      setSelectedCourseForLeaderboard(response.data.course);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      setError('Failed to fetch leaderboard');
    }
  }, []);

  // Load data based on active tab
  useEffect(() => {
    if (activeTab === 'courses') {
      fetchCourses();
    } else if (activeTab === 'assignments') {
      fetchAssignments();
    } else if (activeTab === 'grading') {
      fetchAssignments();
    } else if (activeTab === 'attendance') {
      fetchCourses();
    } else if (activeTab === 'leaderboard') {
      fetchCourses();
    }
  }, [activeTab, fetchCourses, fetchAssignments]);

  return (
    <div className="teacher-dashboard">
      <div className="teacher-header">
        <h1>Teacher Dashboard</h1>
        <p>Manage your courses and students</p>
      </div>

      {/* Navigation Tabs */}
      <div className="teacher-navbar">
        <div className="nav-tabs">
          <button 
            className={`nav-tab ${activeTab === 'courses' ? 'active' : ''}`}
            onClick={() => setActiveTab('courses')}
          >
            📚 My Courses
          </button>
          <button 
            className={`nav-tab ${activeTab === 'assignments' ? 'active' : ''}`}
            onClick={() => setActiveTab('assignments')}
          >
            📝 Assignments
          </button>
          <button 
            className={`nav-tab ${activeTab === 'grading' ? 'active' : ''}`}
            onClick={() => setActiveTab('grading')}
          >
            ✅ Grading
          </button>
          <button 
            className={`nav-tab ${activeTab === 'attendance' ? 'active' : ''}`}
            onClick={() => setActiveTab('attendance')}
          >
            📊 Attendance
          </button>
          <button 
            className={`nav-tab ${activeTab === 'leaderboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('leaderboard')}
          >
            🏆 Leaderboard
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
            <h2>My Courses</h2>
            <p>Manage students in your courses</p>
          </div>

          {loading ? (
            <div className="loading">Loading courses...</div>
          ) : (
            <div className="courses-grid">
              {courses.length === 0 ? (
                <div className="no-courses">
                  <p>You are not mentoring any courses yet.</p>
                </div>
              ) : (
                courses.map(course => (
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
                      </div>
                    </div>
                    
                    <div className="course-actions">
                      <button 
                        onClick={() => openAddStudentsModal(course)}
                        className="add-students-btn"
                      >
                        + Add Students
                      </button>
                      <button 
                        onClick={() => openRemoveStudentsModal(course)}
                        className="remove-students-btn"
                      >
                        - Remove Students
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Assignments Section */}
      {activeTab === 'assignments' && (
        <div className="assignments-section">
          <div className="assignments-header">
            <h2>Assignments & Quizzes</h2>
            <button 
              onClick={() => setShowAssignmentModal(true)}
              className="add-assignment-btn"
            >
              + Create Assignment
            </button>
          </div>

          <div className="assignments-grid">
            {assignments.length === 0 ? (
              <div className="no-assignments">
                <p>No assignments created yet.</p>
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
                    </div>
                  </div>
                  
                  <div className="assignment-actions">
                    <button 
                      onClick={() => startEditAssignment(assignment)}
                      className="edit-assignment-btn"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => {
                        setSelectedAssignment(assignment);
                        fetchSubmissions(assignment._id);
                      }}
                      className="view-submissions-btn"
                    >
                      View Submissions
                    </button>
                    <button 
                      onClick={() => handleDeleteAssignment(assignment._id)}
                      className="delete-assignment-btn"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Grading Section */}
      {activeTab === 'grading' && (
        <div className="grading-section">
          <div className="grading-header">
            <h2>Grading & Submissions</h2>
            <p>Select an assignment to view and grade submissions</p>
          </div>

          {selectedAssignment ? (
            <div className="submissions-container">
              <div className="assignment-info">
                <h3>{selectedAssignment.title}</h3>
                <p>Course: {selectedAssignment.course.course_name}</p>
                <button 
                  onClick={() => setSelectedAssignment(null)}
                  className="back-btn"
                >
                  ← Back to Assignments
                </button>
              </div>

              <div className="submissions-list">
                {submissions.length === 0 ? (
                  <div className="no-submissions">
                    <p>No submissions yet for this assignment.</p>
                  </div>
                ) : (
                  submissions.map(submission => (
                    <div key={submission._id} className="submission-card">
                      <div className="submission-header">
                        <h4>{submission.student.name}</h4>
                        <span className="submission-date">
                          Submitted: {new Date(submission.submitted_at).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <div className="submission-content">
                        <p className="submission-text">{submission.content}</p>
                        
                        {submission.grade !== null && (
                          <div className="grade-info">
                            <span className="grade">Grade: {submission.grade}/{submission.assignment.max_marks}</span>
                            {submission.feedback && (
                              <p className="feedback">Feedback: {submission.feedback}</p>
                            )}
                          </div>
                        )}
                      </div>
                      
                      <div className="submission-actions">
                        <button 
                          onClick={() => openGradingModal(submission)}
                          className="grade-btn"
                        >
                          {submission.grade !== null ? 'Update Grade' : 'Grade'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="assignments-list">
              <h3>Select an Assignment to Grade</h3>
              {assignments.length === 0 ? (
                <p>No assignments available for grading.</p>
              ) : (
                assignments.map(assignment => (
                  <div key={assignment._id} className="assignment-item">
                    <div className="assignment-info">
                      <h4>{assignment.title}</h4>
                      <p>Course: {assignment.course.course_name}</p>
                      <p>Due: {new Date(assignment.due_date).toLocaleDateString()}</p>
                    </div>
                    <button 
                      onClick={() => {
                        setSelectedAssignment(assignment);
                        fetchSubmissions(assignment._id);
                      }}
                      className="grade-assignment-btn"
                    >
                      Grade Submissions
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Attendance Section */}
      {activeTab === 'attendance' && (
        <div className="attendance-section">
          <div className="attendance-header">
            <h2>Attendance Tracking</h2>
            <p>Mark attendance for your courses</p>
          </div>

          <div className="courses-grid">
            {courses.length === 0 ? (
              <div className="no-courses">
                <p>You are not mentoring any courses yet.</p>
              </div>
            ) : (
              courses.map(course => (
                <div key={course._id} className="course-card">
                  <div className="course-header">
                    <h3>{course.course_name}</h3>
                    <span className="student-count">
                      {course.students ? course.students.length : 0} students
                    </span>
                  </div>
                  
                  <div className="course-content">
                    <p className="course-description">{course.description}</p>
                  </div>
                  
                  <div className="course-actions">
                    <button 
                      onClick={() => openAttendanceModal(course)}
                      className="mark-attendance-btn"
                    >
                      📊 Mark Attendance
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Leaderboard Section */}
      {activeTab === 'leaderboard' && (
        <div className="leaderboard-section">
          <div className="leaderboard-header">
            <h2>Course Leaderboards</h2>
            <p>View student performance rankings</p>
          </div>

          {selectedCourseForLeaderboard ? (
            <div className="leaderboard-container">
              <div className="leaderboard-info">
                <h3>{selectedCourseForLeaderboard.course_name} Leaderboard</h3>
                <button 
                  onClick={() => setSelectedCourseForLeaderboard(null)}
                  className="back-btn"
                >
                  ← Back to Courses
                </button>
              </div>

              <div className="leaderboard-list">
                {leaderboard.length === 0 ? (
                  <div className="no-leaderboard">
                    <p>No grades recorded yet for this course.</p>
                  </div>
                ) : (
                  leaderboard.map((entry, index) => (
                    <div key={entry.student._id} className="leaderboard-item">
                      <div className="rank">
                        #{index + 1}
                      </div>
                      <div className="student-info">
                        <h4>{entry.student.name}</h4>
                        <p>{entry.student.email}</p>
                      </div>
                      <div className="performance">
                        <div className="average-score">
                          {entry.averagePercentage.toFixed(1)}%
                        </div>
                        <div className="marks-detail">
                          {entry.totalMarks}/{entry.maxMarks} marks
                        </div>
                        <div className="assignments-count">
                          {entry.assignmentCount} assignments
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="courses-list">
              <h3>Select a Course to View Leaderboard</h3>
              {courses.length === 0 ? (
                <p>No courses available for leaderboard.</p>
              ) : (
                courses.map(course => (
                  <div key={course._id} className="course-item">
                    <div className="course-info">
                      <h4>{course.course_name}</h4>
                      <p>{course.students ? course.students.length : 0} students</p>
                    </div>
                    <button 
                      onClick={() => fetchLeaderboard(course._id)}
                      className="view-leaderboard-btn"
                    >
                      View Leaderboard
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Add Students Modal */}
      {showStudentModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Add Students to {selectedCourse?.course_name}</h3>
              <button 
                onClick={() => setShowStudentModal(false)}
                className="close-btn"
              >
                ×
              </button>
            </div>

            <div className="modal-content">
              {/* Student Search */}
              <div className="search-section">
                <h4>Search Students by Email</h4>
                <div className="search-container">
                  <input
                    type="email"
                    placeholder="Search students by email..."
                    value={studentSearch}
                    onChange={handleStudentSearch}
                    className="search-input"
                  />
                  
                  {/* Search Results Dropdown */}
                  {searchResults.length > 0 && (
                    <div className="search-results">
                      {searchResults.map(student => (
                        <div
                          key={student._id}
                          className="search-result-item"
                          onClick={() => handleStudentSelect(student)}
                        >
                          <div className="student-info">
                            <strong>{student.name}</strong>
                            <span className="email">{student.email}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Selected Students */}
              {selectedStudents.length > 0 && (
                <div className="selected-students-section">
                  <h4>Selected Students</h4>
                  <div className="selected-students-list">
                    {selectedStudents.map(student => (
                      <div key={student._id} className="selected-student-item">
                        <span>{student.name} ({student.email})</span>
                        <button
                          onClick={() => removeSelectedStudent(student._id)}
                          className="remove-student-btn"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="modal-actions">
                <button
                  onClick={handleAddStudents}
                  disabled={selectedStudents.length === 0}
                  className="add-btn"
                >
                  Add Selected ({selectedStudents.length})
                </button>
                <button
                  onClick={() => setShowStudentModal(false)}
                  className="cancel-btn"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Remove Students Modal */}
      {showRemoveModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Remove Students from {selectedCourse?.course_name}</h3>
              <button 
                onClick={() => setShowRemoveModal(false)}
                className="close-btn"
              >
                ×
              </button>
            </div>

            <div className="modal-content">
              {/* Current Students List */}
              <div className="current-students-section">
                <h4>Current Students</h4>
                {courseStudents.length === 0 ? (
                  <p className="no-students-message">
                    No students enrolled in this course.
                  </p>
                ) : (
                  <div className="students-list">
                    {courseStudents.map(student => (
                      <div 
                        key={student._id} 
                        className={`student-item ${studentsToRemove.find(s => s._id === student._id) ? 'selected-for-removal' : ''}`}
                        onClick={() => handleStudentSelectForRemoval(student)}
                      >
                        <div className="student-info">
                          <strong>{student.name}</strong>
                          <span className="email">{student.email}</span>
                        </div>
                        <div className="selection-indicator">
                          {studentsToRemove.find(s => s._id === student._id) ? '✓' : '○'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected for Removal */}
              {studentsToRemove.length > 0 && (
                <div className="selected-for-removal-section">
                  <h4>Selected for Removal ({studentsToRemove.length})</h4>
                  <div className="selected-for-removal-list">
                    {studentsToRemove.map(student => (
                      <div key={student._id} className="selected-for-removal-item">
                        <span>{student.name} ({student.email})</span>
                        <button
                          onClick={() => handleStudentSelectForRemoval(student)}
                          className="remove-selection-btn"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="modal-actions">
                <button
                  onClick={handleRemoveStudents}
                  disabled={studentsToRemove.length === 0}
                  className="remove-btn"
                >
                  Remove Selected ({studentsToRemove.length})
                </button>
                <button
                  onClick={() => setShowRemoveModal(false)}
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
              <h3>{editingAssignment ? 'Edit Assignment' : 'Create Assignment'}</h3>
              <button 
                onClick={() => {
                  setShowAssignmentModal(false);
                  setEditingAssignment(null);
                  setAssignmentFormData({
                    title: '',
                    description: '',
                    type: 'assignment',
                    courseId: '',
                    due_date: '',
                    max_marks: '',
                    instructions: ''
                  });
                }}
                className="close-btn"
              >
                ×
              </button>
            </div>

            <div className="modal-content">
              <form onSubmit={editingAssignment ? handleUpdateAssignment : handleCreateAssignment}>
                <div className="form-group">
                  <label>Title</label>
                  <input
                    type="text"
                    name="title"
                    value={assignmentFormData.title}
                    onChange={handleAssignmentInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={assignmentFormData.description}
                    onChange={handleAssignmentInputChange}
                    rows="4"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Type</label>
                  <select
                    name="type"
                    value={assignmentFormData.type}
                    onChange={handleAssignmentInputChange}
                    required
                  >
                    <option value="assignment">Assignment</option>
                    <option value="quiz">Quiz</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Course</label>
                  <select
                    name="courseId"
                    value={assignmentFormData.courseId}
                    onChange={handleAssignmentInputChange}
                    required
                  >
                    <option value="">Select a course</option>
                    {courses.map(course => (
                      <option key={course._id} value={course._id}>
                        {course.course_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Due Date</label>
                  <input
                    type="date"
                    name="due_date"
                    value={assignmentFormData.due_date}
                    onChange={handleAssignmentInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Max Marks</label>
                  <input
                    type="number"
                    name="max_marks"
                    value={assignmentFormData.max_marks}
                    onChange={handleAssignmentInputChange}
                    min="1"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Instructions (Optional)</label>
                  <textarea
                    name="instructions"
                    value={assignmentFormData.instructions}
                    onChange={handleAssignmentInputChange}
                    rows="3"
                    placeholder="Additional instructions for students..."
                  />
                </div>

                <div className="modal-actions">
                  <button type="submit" className="save-btn">
                    {editingAssignment ? 'Update Assignment' : 'Create Assignment'}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => {
                      setShowAssignmentModal(false);
                      setEditingAssignment(null);
                      setAssignmentFormData({
                        title: '',
                        description: '',
                        type: 'assignment',
                        courseId: '',
                        due_date: '',
                        max_marks: '',
                        instructions: ''
                      });
                    }}
                    className="cancel-btn"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Grading Modal */}
      {gradingModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Grade Submission</h3>
              <button 
                onClick={() => setGradingModal(false)}
                className="close-btn"
              >
                ×
              </button>
            </div>

            <div className="modal-content">
              <div className="submission-details">
                <h4>Student: {selectedSubmission?.student.name}</h4>
                <p><strong>Submission:</strong></p>
                <div className="submission-text-display">
                  {selectedSubmission?.content}
                </div>
              </div>

              <form onSubmit={handleSubmitGrade}>
                <div className="form-group">
                  <label>Grade (out of {selectedSubmission?.assignment.max_marks})</label>
                  <input
                    type="number"
                    name="grade"
                    value={gradeFormData.grade}
                    onChange={handleGradeInputChange}
                    min="0"
                    max={selectedSubmission?.assignment.max_marks}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Feedback (Optional)</label>
                  <textarea
                    name="feedback"
                    value={gradeFormData.feedback}
                    onChange={handleGradeInputChange}
                    rows="4"
                    placeholder="Provide feedback to the student..."
                  />
                </div>

                <div className="modal-actions">
                  <button type="submit" className="save-btn">
                    Submit Grade
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setGradingModal(false)}
                    className="cancel-btn"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Attendance Modal */}
      {attendanceModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Mark Attendance - {selectedCourse?.course_name}</h3>
              <button 
                onClick={() => setAttendanceModal(false)}
                className="close-btn"
              >
                ×
              </button>
            </div>

            <div className="modal-content">
              <form onSubmit={handleSubmitAttendance}>
                <div className="form-group">
                  <label>Date</label>
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                    required
                  />
                </div>

                <div className="attendance-list">
                  <h4>Student Attendance</h4>
                  {attendanceData.map((record, index) => (
                    <div key={record.studentId} className="attendance-item">
                      <div className="student-name">
                        <strong>{record.studentName}</strong>
                      </div>
                      <div className="attendance-controls">
                        <select
                          value={record.status}
                          onChange={(e) => handleAttendanceStatusChange(record.studentId, e.target.value)}
                          className="status-select"
                        >
                          <option value="present">Present</option>
                          <option value="absent">Absent</option>
                          <option value="late">Late</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Notes (optional)"
                          value={record.notes}
                          onChange={(e) => handleAttendanceNotesChange(record.studentId, e.target.value)}
                          className="notes-input"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="modal-actions">
                  <button type="submit" className="save-btn">
                    Submit Attendance
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setAttendanceModal(false)}
                    className="cancel-btn"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDash;
