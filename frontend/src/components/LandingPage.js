import React from 'react';
import { Link } from 'react-router-dom';
import './LandingPage.css';

const LandingPage = () => {
  return (
    <div className="landing-page">
      <header className="landing-header">
        <nav className="nav">
          <div className="nav-brand">
            <h1>Course Management System</h1>
          </div>
          <div className="nav-links">
            <Link to="/login" className="nav-link login-btn">Login</Link>
          </div>
        </nav>
      </header>

      <main className="landing-main">
        <div className="hero-section">
          <div className="hero-content">
            <h2>Welcome to Our Course Platform</h2>
            <p>
              A comprehensive learning management system designed for students, 
              teachers, and administrators. Access your courses, track progress, 
              and manage your educational journey.
            </p>
            <div className="hero-buttons">
              <Link to="/login" className="btn btn-primary">Get Started</Link>
              <Link to="/login" className="btn btn-secondary">Login</Link>
            </div>
          </div>
          <div className="hero-image">
            <div className="placeholder-image">
              <svg width="400" height="300" viewBox="0 0 400 300" fill="none">
                <rect width="400" height="300" fill="#f0f2f5" rx="8"/>
                <circle cx="200" cy="150" r="60" fill="#d9d9d9"/>
                <path d="M170 130 L190 150 L230 110" stroke="#999" strokeWidth="3" fill="none"/>
                <text x="200" y="220" textAnchor="middle" fill="#666" fontSize="16">Learning Platform</text>
              </svg>
            </div>
          </div>
        </div>

        <div className="features-section">
          <h3>Key Features</h3>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">📚</div>
              <h4>Course Management</h4>
              <p>Organize and manage your courses efficiently</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">👥</div>
              <h4>Role-Based Access</h4>
              <p>Different access levels for students, teachers, and admins</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📊</div>
              <h4>Progress Tracking</h4>
              <p>Monitor your learning progress and achievements</p>
            </div>
          </div>
        </div>

        <div className="cta-section">
          <h3>Ready to Start Learning?</h3>
          <p>Join thousands of students and educators using our platform</p>
          <Link to="/login" className="btn btn-primary btn-large">Login Now</Link>
        </div>
      </main>

      <footer className="landing-footer">
        <p>&copy; 2024 Course Management System. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
