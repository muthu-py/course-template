import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './AdminDash.css';

const AdminDash = () => {
  // Navigation state
  const [activeTab, setActiveTab] = useState('courses');
  
  // Courses state
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [assignmentType, setAssignmentType] = useState('mentor');
  const [emailSearch, setEmailSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [csvFile, setCsvFile] = useState(null);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [assignedUsers, setAssignedUsers] = useState([]);
  const [usersToRemove, setUsersToRemove] = useState([]);

  // User Management state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userFormData, setUserFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    bio: '',
    isActive: true
  });

  // Form state for adding/editing courses
  const [formData, setFormData] = useState({
    course_name: '',
    description: '',
    time_period: '',
    price: '',
    is_active: true
  });

  // Get auth token from localStorage
  const getAuthToken = () => {
    return localStorage.getItem('token');
  };

  // Fetch courses from API
  const fetchCourses = useCallback(async (search = '') => {
    try {
      setLoading(true);
      const token = getAuthToken();
      const response = await axios.get(`http://localhost:3000/api/courses?search=${search}`, {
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

  // Handle search
  const handleSearch = (e) => {
    e.preventDefault();
    fetchCourses(searchTerm);
  };

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Handle add course
  const handleAddCourse = async (e) => {
    e.preventDefault();
    try {
      const token = getAuthToken();
      await axios.post('http://localhost:3000/api/courses', formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      setShowAddForm(false);
      setFormData({
        course_name: '',
        description: '',
        time_period: '',
        price: '',
        is_active: true
      });
      fetchCourses(searchTerm);
    } catch (error) {
      console.error('Error adding course:', error);
      setError('Failed to add course');
    }
  };

  // Handle edit course
  const handleEditCourse = async (e) => {
    e.preventDefault();
    try {
      const token = getAuthToken();
      await axios.put(`http://localhost:3000/api/courses/${editingCourse._id}`, formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      setEditingCourse(null);
      setFormData({
        course_name: '',
        description: '',
        time_period: '',
        price: '',
        is_active: true
      });
      fetchCourses(searchTerm);
    } catch (error) {
      console.error('Error updating course:', error);
      setError('Failed to update course');
    }
  };

  // Handle delete course
  const handleDeleteCourse = async (courseId) => {
    if (window.confirm('Are you sure you want to delete this course?')) {
      try {
        const token = getAuthToken();
        await axios.delete(`http://localhost:3000/api/courses/${courseId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        fetchCourses(searchTerm);
      } catch (error) {
        console.error('Error deleting course:', error);
        setError('Failed to delete course');
      }
    }
  };

  // Start editing a course
  const startEdit = (course) => {
    setEditingCourse(course);
    setFormData({
      course_name: course.course_name,
      description: course.description,
      time_period: course.time_period,
      price: course.price.toString(),
      is_active: course.is_active
    });
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingCourse(null);
    setShowAddForm(false);
    setFormData({
      course_name: '',
      description: '',
      time_period: '',
      price: '',
      is_active: true
    });
  };

  // Search users by email
  const searchUsers = useCallback(async (email, role) => {
    try {
      const token = getAuthToken();
      const response = await axios.get(`http://localhost:3000/api/users/search?email=${email}&role=${role}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setSearchResults(response.data);
    } catch (error) {
      console.error('Error searching users:', error);
      setError('Failed to search users');
    }
  }, []);

  // Handle email search input
  const handleEmailSearch = (e) => {
    const value = e.target.value;
    setEmailSearch(value);
    
    if (value.length >= 2) {
      const role = assignmentType === 'mentor' ? 'teacher' : 'student';
      searchUsers(value, role);
    } else {
      setSearchResults([]);
    }
  };

  // Handle user selection
  const handleUserSelect = (user) => {
    if (!selectedUsers.find(u => u._id === user._id)) {
      setSelectedUsers([...selectedUsers, user]);
    }
    setEmailSearch('');
    setSearchResults([]);
  };

  // Remove selected user
  const removeSelectedUser = (userId) => {
    setSelectedUsers(selectedUsers.filter(user => user._id !== userId));
  };

  // Handle CSV file selection
  const handleCsvFileSelect = (e) => {
    const file = e.target.files[0];
    if (file && file.type === 'text/csv') {
      setCsvFile(file);
    } else {
      setError('Please select a valid CSV file');
    }
  };

  // Upload CSV for bulk assignment
  const handleCsvUpload = async () => {
    if (!csvFile || !selectedCourse) return;

    try {
      const token = getAuthToken();
      const formData = new FormData();
      formData.append('csvFile', csvFile);
      formData.append('assignmentType', assignmentType);

      const response = await axios.post(
        `http://localhost:3000/api/courses/${selectedCourse._id}/assign-csv`,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      // Show results
      const { successful, errors } = response.data;
      let message = `CSV Upload Results:\n\nSuccessful: ${successful.length}\n`;
      if (successful.length > 0) {
        message += `\nAdded:\n${successful.join('\n')}`;
      }
      if (errors.length > 0) {
        message += `\n\nErrors:\n${errors.join('\n')}`;
      }
      
      alert(message);
      
      // Reset and refresh
      setCsvFile(null);
      setShowAssignmentModal(false);
      fetchCourses(searchTerm);
    } catch (error) {
      console.error('Error uploading CSV:', error);
      setError('Failed to upload CSV file');
    }
  };

  // Assign selected users to course
  const handleUserAssignment = async () => {
    if (!selectedCourse || selectedUsers.length === 0) return;

    try {
      const token = getAuthToken();
      const userIds = selectedUsers.map(user => user._id);
      
      const updateData = {};
      if (assignmentType === 'mentor') {
        updateData.mentor = [...(selectedCourse.mentor || []), ...userIds];
      } else {
        updateData.students = [...(selectedCourse.students || []), ...userIds];
      }

      await axios.put(`http://localhost:3000/api/courses/${selectedCourse._id}`, updateData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      setSelectedUsers([]);
      setShowAssignmentModal(false);
      fetchCourses(searchTerm);
    } catch (error) {
      console.error('Error assigning users:', error);
      setError('Failed to assign users to course');
    }
  };

  // Open assignment modal
  const openAssignmentModal = (course, type) => {
    setSelectedCourse(course);
    setAssignmentType(type);
    setSelectedUsers([]);
    setEmailSearch('');
    setSearchResults([]);
    setCsvFile(null);
    setShowAssignmentModal(true);
  };

  // Fetch assigned users for a course
  const fetchAssignedUsers = useCallback(async (courseId, type) => {
    try {
      const token = getAuthToken();
      const response = await axios.get(`http://localhost:3000/api/courses/${courseId}/assigned-users?type=${type}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setAssignedUsers(response.data.assignedUsers);
    } catch (error) {
      console.error('Error fetching assigned users:', error);
      setError('Failed to fetch assigned users');
    }
  }, []);

  // Open remove modal
  const openRemoveModal = async (course, type) => {
    setSelectedCourse(course);
    setAssignmentType(type);
    setUsersToRemove([]);
    await fetchAssignedUsers(course._id, type);
    setShowRemoveModal(true);
  };

  // Handle user selection for removal
  const handleUserSelectForRemoval = (user) => {
    if (usersToRemove.find(u => u._id === user._id)) {
      setUsersToRemove(usersToRemove.filter(u => u._id !== user._id));
    } else {
      setUsersToRemove([...usersToRemove, user]);
    }
  };

  // Remove selected users from course
  const handleRemoveUsers = async () => {
    if (!selectedCourse || usersToRemove.length === 0) return;

    try {
      const token = getAuthToken();
      const userIds = usersToRemove.map(user => user._id);
      
      await axios.delete(`http://localhost:3000/api/courses/${selectedCourse._id}/remove-users`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        data: {
          userIds: userIds,
          assignmentType: assignmentType
        }
      });

      setUsersToRemove([]);
      setShowRemoveModal(false);
      fetchCourses(searchTerm);
    } catch (error) {
      console.error('Error removing users:', error);
      setError('Failed to remove users from course');
    }
  };

  // User Management Functions
  const fetchUsers = useCallback(async () => {
    try {
      setUsersLoading(true);
      const token = getAuthToken();
      const response = await axios.get('http://localhost:3000/api/users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
      setError('Failed to fetch users');
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const handleUserInputChange = (e) => {
    const { name, value } = e.target;
    setUserFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    try {
      const token = getAuthToken();
      await axios.post('http://localhost:3000/api/users', userFormData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      setShowUserForm(false);
      setUserFormData({ name: '', email: '', password: '', role: 'student' });
      fetchUsers();
    } catch (error) {
      console.error('Error adding user:', error);
      setError('Failed to add user');
    }
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    try {
      const token = getAuthToken();
      await axios.put(`http://localhost:3000/api/users/${editingUser._id}`, userFormData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      setEditingUser(null);
      setUserFormData({ name: '', email: '', password: '', role: 'student' });
      fetchUsers();
    } catch (error) {
      console.error('Error updating user:', error);
      setError('Failed to update user');
    }
  };

  const startEditUser = (user) => {
    setEditingUser(user);
    setUserFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      bio: user.bio || '',
      isActive: user.isActive !== undefined ? user.isActive : true
    });
  };

  const cancelUserEdit = () => {
    setEditingUser(null);
    setShowUserForm(false);
    setUserFormData({ 
      name: '', 
      email: '', 
      password: '', 
      role: 'student',
      bio: '',
      isActive: true
    });
  };

  // Filter users based on search and role
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(userSearchTerm.toLowerCase());
    const matchesRole = userRoleFilter === 'all' || user.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  // Load courses on component mount
  useEffect(() => {
    if (activeTab === 'courses') {
      fetchCourses();
    } else if (activeTab === 'users') {
      fetchUsers();
    }
  }, [fetchCourses, fetchUsers, activeTab]);

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <p>Manage courses, users, and system settings</p>
      </div>

      {/* Navigation Tabs */}
      <div className="admin-navbar">
        <div className="nav-tabs">
          <button 
            className={`nav-tab ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            📊 Analytics
          </button>
          <button 
            className={`nav-tab ${activeTab === 'courses' ? 'active' : ''}`}
            onClick={() => setActiveTab('courses')}
          >
            📚 Courses
          </button>
          <button 
            className={`nav-tab ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            👥 User Management
          </button>
        </div>
      </div>

      {/* Analytics Section */}
      {activeTab === 'analytics' && (
        <div className="analytics-section">
          <div className="analytics-content">
            <h2>📊 Analytics Dashboard</h2>
            <p>Analytics features will be implemented here in the future.</p>
            <div className="analytics-placeholder">
              <div className="placeholder-card">
                <h3>📈 Course Statistics</h3>
                <p>Track course enrollments, completion rates, and student progress</p>
              </div>
              <div className="placeholder-card">
                <h3>👥 User Analytics</h3>
                <p>Monitor user activity, engagement, and system usage</p>
              </div>
              <div className="placeholder-card">
                <h3>💰 Revenue Reports</h3>
                <p>Generate financial reports and payment analytics</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Courses Section */}
      {activeTab === 'courses' && (
        <div className="courses-section">
        <div className="courses-header">
          <h2>Courses Management</h2>
          
          {/* Search Form */}
          <form onSubmit={handleSearch} className="search-form">
            <input
              type="text"
              placeholder="Search courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <button type="submit" className="search-btn">Search</button>
          </form>

          {/* Add Course Button */}
          <button 
            onClick={() => setShowAddForm(true)}
            className="add-course-btn"
          >
            + Add New Course
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* Add/Edit Course Form */}
        {(showAddForm || editingCourse) && (
          <div className="course-form-overlay">
            <div className="course-form">
              <h3>{editingCourse ? 'Edit Course' : 'Add New Course'}</h3>
              
              <form onSubmit={editingCourse ? handleEditCourse : handleAddCourse}>
                <div className="form-group">
                  <label>Course Name</label>
                  <input
                    type="text"
                    name="course_name"
                    value={formData.course_name}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows="4"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Time Period</label>
                  <input
                    type="text"
                    name="time_period"
                    value={formData.time_period}
                    onChange={handleInputChange}
                    placeholder="e.g., 4 Months, 12 Weeks"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Price ($)</label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    required
                  />
                </div>

                <div className="form-group checkbox-group">
                  <label>
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={formData.is_active}
                      onChange={handleInputChange}
                    />
                    Active Course
                  </label>
                </div>

                <div className="form-actions">
                  <button type="submit" className="save-btn">
                    {editingCourse ? 'Update Course' : 'Add Course'}
                  </button>
                  <button type="button" onClick={cancelEdit} className="cancel-btn">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Courses Grid */}
        {loading ? (
          <div className="loading">Loading courses...</div>
        ) : (
          <div className="courses-grid">
            {courses.length === 0 ? (
              <div className="no-courses">
                <p>No courses found. {searchTerm && 'Try adjusting your search terms.'}</p>
              </div>
            ) : (
              courses.map(course => (
                <div key={course._id} className={`course-card ${!course.is_active ? 'inactive' : ''}`}>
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
                        <span className="label">Mentors:</span>
                        <span className="value">{course.mentor ? course.mentor.length : 0}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="course-actions">
                    <button 
                      onClick={() => startEdit(course)}
                      className="edit-btn"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => openAssignmentModal(course, 'mentor')}
                      className="assign-mentor-btn"
                    >
                      Assign Mentors
                    </button>
                    <button 
                      onClick={() => openAssignmentModal(course, 'student')}
                      className="assign-student-btn"
                    >
                      Assign Students
                    </button>
                    <button 
                      onClick={() => openRemoveModal(course, 'mentor')}
                      className="remove-mentor-btn"
                    >
                      Remove Mentors
                    </button>
                    <button 
                      onClick={() => openRemoveModal(course, 'student')}
                      className="remove-student-btn"
                    >
                      Remove Students
                    </button>
                    <button 
                      onClick={() => handleDeleteCourse(course._id)}
                      className="delete-btn"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Assignment Modal */}
        {showAssignmentModal && (
          <div className="assignment-modal-overlay">
            <div className="assignment-modal">
              <div className="assignment-header">
                <h3>Assign {assignmentType === 'mentor' ? 'Mentors' : 'Students'} to {selectedCourse?.course_name}</h3>
                <button 
                  onClick={() => setShowAssignmentModal(false)}
                  className="close-btn"
                >
                  ×
                </button>
              </div>

              <div className="assignment-content">
                {/* Assignment Type Toggle */}
                <div className="assignment-type-toggle">
                  <button
                    className={`toggle-btn ${assignmentType === 'mentor' ? 'active' : ''}`}
                    onClick={() => setAssignmentType('mentor')}
                  >
                    Assign Mentors
                  </button>
                  <button
                    className={`toggle-btn ${assignmentType === 'student' ? 'active' : ''}`}
                    onClick={() => setAssignmentType('student')}
                  >
                    Assign Students
                  </button>
                </div>

                {/* Email Search */}
                <div className="search-section">
                  <h4>Search by Email</h4>
                  <div className="email-search-container">
                    <input
                      type="email"
                      placeholder={`Search ${assignmentType === 'mentor' ? 'teacher' : 'student'} by email...`}
                      value={emailSearch}
                      onChange={handleEmailSearch}
                      className="email-search-input"
                    />
                    
                    {/* Search Results Dropdown */}
                    {searchResults.length > 0 && (
                      <div className="search-results">
                        {searchResults.map(user => (
                          <div
                            key={user._id}
                            className="search-result-item"
                            onClick={() => handleUserSelect(user)}
                          >
                            <div className="user-info">
                              <strong>{user.name}</strong>
                              <span className="email">{user.email}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Selected Users */}
                {selectedUsers.length > 0 && (
                  <div className="selected-users-section">
                    <h4>Selected {assignmentType === 'mentor' ? 'Mentors' : 'Students'}</h4>
                    <div className="selected-users-list">
                      {selectedUsers.map(user => (
                        <div key={user._id} className="selected-user-item">
                          <span>{user.name} ({user.email})</span>
                          <button
                            onClick={() => removeSelectedUser(user._id)}
                            className="remove-user-btn"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* CSV Upload Section */}
                <div className="csv-upload-section">
                  <h4>Bulk Upload via CSV</h4>
                  <div className="csv-upload-container">
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleCsvFileSelect}
                      className="csv-file-input"
                    />
                    {csvFile && (
                      <div className="csv-file-info">
                        <span>Selected: {csvFile.name}</span>
                        <button onClick={handleCsvUpload} className="upload-csv-btn">
                          Upload CSV
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="csv-help-text">
                    CSV format: First column should contain email addresses<br/>
                    Example: teacher@example.com, student@example.com
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="assignment-actions">
                  <button
                    onClick={handleUserAssignment}
                    disabled={selectedUsers.length === 0}
                    className="assign-btn"
                  >
                    Assign Selected ({selectedUsers.length})
                  </button>
                  <button
                    onClick={() => setShowAssignmentModal(false)}
                    className="cancel-assignment-btn"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Remove Users Modal */}
        {showRemoveModal && (
          <div className="assignment-modal-overlay">
            <div className="assignment-modal">
              <div className="assignment-header">
                <h3>Remove {assignmentType === 'mentor' ? 'Mentors' : 'Students'} from {selectedCourse?.course_name}</h3>
                <button 
                  onClick={() => setShowRemoveModal(false)}
                  className="close-btn"
                >
                  ×
                </button>
              </div>

              <div className="assignment-content">
                {/* Assignment Type Toggle */}
                <div className="assignment-type-toggle">
                  <button
                    className={`toggle-btn ${assignmentType === 'mentor' ? 'active' : ''}`}
                    onClick={() => {
                      setAssignmentType('mentor');
                      fetchAssignedUsers(selectedCourse._id, 'mentor');
                      setUsersToRemove([]);
                    }}
                  >
                    Remove Mentors
                  </button>
                  <button
                    className={`toggle-btn ${assignmentType === 'student' ? 'active' : ''}`}
                    onClick={() => {
                      setAssignmentType('student');
                      fetchAssignedUsers(selectedCourse._id, 'student');
                      setUsersToRemove([]);
                    }}
                  >
                    Remove Students
                  </button>
                </div>

                {/* Assigned Users List */}
                <div className="assigned-users-section">
                  <h4>Currently Assigned {assignmentType === 'mentor' ? 'Mentors' : 'Students'}</h4>
                  {assignedUsers.length === 0 ? (
                    <p className="no-users-message">
                      No {assignmentType === 'mentor' ? 'mentors' : 'students'} assigned to this course.
                    </p>
                  ) : (
                    <div className="assigned-users-list">
                      {assignedUsers.map(user => (
                        <div 
                          key={user._id} 
                          className={`assigned-user-item ${usersToRemove.find(u => u._id === user._id) ? 'selected-for-removal' : ''}`}
                          onClick={() => handleUserSelectForRemoval(user)}
                        >
                          <div className="user-info">
                            <strong>{user.name}</strong>
                            <span className="email">{user.email}</span>
                          </div>
                          <div className="selection-indicator">
                            {usersToRemove.find(u => u._id === user._id) ? '✓' : '○'}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Selected for Removal */}
                {usersToRemove.length > 0 && (
                  <div className="selected-for-removal-section">
                    <h4>Selected for Removal ({usersToRemove.length})</h4>
                    <div className="selected-for-removal-list">
                      {usersToRemove.map(user => (
                        <div key={user._id} className="selected-for-removal-item">
                          <span>{user.name} ({user.email})</span>
                          <button
                            onClick={() => handleUserSelectForRemoval(user)}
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
                <div className="assignment-actions">
                  <button
                    onClick={handleRemoveUsers}
                    disabled={usersToRemove.length === 0}
                    className="remove-btn"
                  >
                    Remove Selected ({usersToRemove.length})
                  </button>
                  <button
                    onClick={() => setShowRemoveModal(false)}
                    className="cancel-assignment-btn"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        </div>
      )}

      {/* User Management Section */}
      {activeTab === 'users' && (
        <div className="users-section">
          <div className="users-header">
            <h2>User Management</h2>
            
            {/* User Search and Filter */}
            <div className="user-controls">
              <div className="user-search-form">
                <input
                  type="text"
                  placeholder="Search users by name or email..."
                  value={userSearchTerm}
                  onChange={(e) => setUserSearchTerm(e.target.value)}
                  className="user-search-input"
                />
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="role-filter"
                >
                  <option value="all">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="teacher">Teacher</option>
                  <option value="student">Student</option>
                </select>
              </div>
              
              <button 
                onClick={() => setShowUserForm(true)}
                className="add-user-btn"
              >
                + Add New User
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {/* Add/Edit User Form */}
          {(showUserForm || editingUser) && (
            <div className="user-form-overlay">
              <div className="user-form">
                <h3>{editingUser ? 'Edit User' : 'Add New User'}</h3>
                
                <form onSubmit={editingUser ? handleEditUser : handleAddUser}>
                  <div className="form-group">
                    <label>Full Name</label>
                    <input
                      type="text"
                      name="name"
                      value={userFormData.name}
                      onChange={handleUserInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      name="email"
                      value={userFormData.email}
                      onChange={handleUserInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Password</label>
                    <input
                      type="password"
                      name="password"
                      value={userFormData.password}
                      onChange={handleUserInputChange}
                      required={!editingUser}
                      placeholder={editingUser ? "Leave blank to keep current password" : ""}
                    />
                  </div>

                  <div className="form-group">
                    <label>Role</label>
                    <select
                      name="role"
                      value={userFormData.role}
                      onChange={handleUserInputChange}
                      required
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Bio</label>
                    <textarea
                      name="bio"
                      value={userFormData.bio}
                      onChange={handleUserInputChange}
                      placeholder="Optional user bio..."
                      rows="3"
                    />
                  </div>

                  <div className="checkbox-group">
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={userFormData.isActive}
                      onChange={(e) => setUserFormData(prev => ({
                        ...prev,
                        isActive: e.target.checked
                      }))}
                    />
                    <label>Active User</label>
                  </div>

                  <div className="form-actions">
                    <button type="submit" className="save-btn">
                      {editingUser ? 'Update User' : 'Add User'}
                    </button>
                    <button type="button" onClick={cancelUserEdit} className="cancel-btn">
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Users List */}
          {usersLoading ? (
            <div className="loading">Loading users...</div>
          ) : (
            <div className="users-grid">
              {filteredUsers.length === 0 ? (
                <div className="no-users">
                  <p>No users found. {userSearchTerm && 'Try adjusting your search terms.'}</p>
                </div>
              ) : (
                filteredUsers.map(user => (
                  <div key={user._id} className="user-card">
                    <div className="user-header">
                      <h3>{user.name}</h3>
                      <span className={`role-badge ${user.role}`}>
                        {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                      </span>
                    </div>
                    
                    <div className="user-content">
                      <div className="user-detail">
                        <span className="label">Email:</span>
                        <span className="value">{user.email}</span>
                      </div>
                      <div className="user-detail">
                        <span className="label">Role:</span>
                        <span className="value">{user.role}</span>
                      </div>
                      {user.bio && (
                        <div className="user-detail">
                          <span className="label">Bio:</span>
                          <span className="value bio-text">{user.bio}</span>
                        </div>
                      )}
                      <div className="user-detail">
                        <span className="label">Status:</span>
                        <span className={`value status ${user.isActive ? 'active' : 'inactive'}`}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="user-actions">
                      <button 
                        onClick={() => startEditUser(user)}
                        className="edit-user-btn"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDash;
