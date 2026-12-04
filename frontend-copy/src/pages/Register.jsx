
import { useState } from 'react';
import '../App.css';

function Register() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRegister = (e) => {
    e.preventDefault();

    setMessage('');
    setError('');

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setMessage(
      'All details are valid! Registration will be completed after backend integration.'
    );
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Create Account</h1>
        <p>Register for your OneSpace account</p>

        <form onSubmit={handleRegister}>
          <label>Full Name</label>
          <input
            type="text"
            placeholder="Enter your full name"
            required
          />

          <label>Student / Staff ID</label>
          <input
            type="text"
            placeholder="Enter your ID"
            required
          />

          <label>Email</label>
          <input
            type="email"
            placeholder="Enter your email"
            required
          />

          <label>Register As</label>
          <select required defaultValue="">
            <option value="" disabled>Select your role</option>
            <option value="student">Student</option>
            <option value="staff">Staff</option>
          </select>

          <label>Username</label>
          <input
            type="text"
            placeholder="Create a username"
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Create a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />

          <label>Confirm Password</label>
          <input
            type="password"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={8}
            required
          />

          {error && (
            <p style={{ color: 'red', marginTop: '10px' }}>
              {error}
            </p>
          )}

          {message && (
            <p style={{ color: 'green', marginTop: '10px' }}>
              {message}
            </p>
          )}

          <button type="submit">Register</button>
        </form>

        <p className="login-footer">
          Already have an account? <a href="/login">Login</a>
        </p>
      </div>
    </div>
  );
}

export default Register;
