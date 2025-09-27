import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './LoginPage.css';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });
  const [loginMethod, setLoginMethod] = useState('username'); // 'username' or 'email'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear errors when user starts typing
    if (error) setError('');
  };

  const handleLoginMethodChange = (method) => {
    setLoginMethod(method);
    setFormData(prev => ({
      ...prev,
      username: '',
      email: ''
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Prepare the request data
      const requestData = {
        password: formData.password
      };

      // Add username or email based on selected method
      if (loginMethod === 'username') {
        if (!formData.username.trim()) {
          throw new Error('Username is required');
        }
        requestData.username = formData.username;
      } else {
        if (!formData.email.trim()) {
          throw new Error('Email is required');
        }
        requestData.email = formData.email;
      }

      // Make API call to backend
      const response = await axios.post('http://localhost:3000/api/login', requestData);
      
      // Handle successful login
      const { role, user, redirectUrl } = response.data;
      setSuccess(`Login successful! Welcome ${user.name}. Role: ${role}`);
      
      // Store user info and token in localStorage for session management
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('role', role);
      localStorage.setItem('token', response.data.token);
      
      // Redirect to the URL provided by the server
      setTimeout(() => {
        navigate(redirectUrl);
      }, 1500);

    } catch (error) {
      if (error.response) {
        // Server responded with error status
        setError(error.response.data.error || 'Login failed');
      } else if (error.request) {
        // Request was made but no response received
        setError('Unable to connect to server. Please check if the backend is running.');
      } else {
        // Something else happened
        setError(error.message || 'An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <Link to="/" className="back-link">← Back to Home</Link>
          <h1>Welcome Back</h1>
          <p>Sign in to your account to continue</p>
        </div>

        <div className="login-form-container">
          <form onSubmit={handleSubmit} className="login-form">
            {/* Login Method Toggle */}
            <div className="login-method-toggle">
              <button
                type="button"
                className={`toggle-btn ${loginMethod === 'username' ? 'active' : ''}`}
                onClick={() => handleLoginMethodChange('username')}
              >
                Username
              </button>
              <button
                type="button"
                className={`toggle-btn ${loginMethod === 'email' ? 'active' : ''}`}
                onClick={() => handleLoginMethodChange('email')}
              >
                Email
              </button>
            </div>

            {/* Username Field */}
            {loginMethod === 'username' && (
              <div className="form-group">
                <label htmlFor="username">Username</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  placeholder="Enter your username"
                  required
                />
              </div>
            )}

            {/* Email Field */}
            {loginMethod === 'email' && (
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Enter your email"
                  required
                />
              </div>
            )}

            {/* Password Field */}
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Enter your password"
                required
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="error-message">
                <span className="error-icon">⚠️</span>
                {error}
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="success-message">
                <span className="success-icon">✅</span>
                {success}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className={`submit-btn ${loading ? 'loading' : ''}`}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Signing In...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* Demo Users Info */}
          <div className="demo-info">
            <h3>Demo Accounts</h3>
            <div className="demo-accounts">
              <div className="demo-account">
                <strong>Admin:</strong> admin / admin123
              </div>
              <div className="demo-account">
                <strong>Teacher:</strong> teacher / teacher123
              </div>
              <div className="demo-account">
                <strong>Student:</strong> student / student123
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
