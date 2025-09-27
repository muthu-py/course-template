import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import LoginPage from './components/LoginPage';
import AdminDash from './components/admin/admindash';
import TeacherDash from './components/teacher/teacherdash';
import StudentDash from './components/student/studentdash';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin-dashboard" element={<AdminDash />} />
          <Route path="/teacher-dashboard" element={<TeacherDash />} />
          <Route path="/student-dashboard" element={<StudentDash />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
