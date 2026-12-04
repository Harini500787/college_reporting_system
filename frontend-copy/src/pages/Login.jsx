
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../App.css';

const demoCredentials = {
  student: {
    username: 'student01',
    password: 'Student@123',
    dashboard: '/student-dashboard',
  },
  staff: {
    username: 'staff01',
    password: 'Staff@123',
    dashboard: '/staff-dashboard',
  },
  admin: {
    username: 'admin',
    password: 'Admin@123',
    dashboard: '/admin-dashboard',
  },
};

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');

    const user = Object.values(demoCredentials).find(
      (account) =>
        account.username === username.trim() &&
        account.password === password
    );

    if (!user) {
      setError('Invalid username or password.');
      return;
    }

    navigate(user.dashboard);
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Welcome Back</h1>
        <p>Login to your OneSpace account</p>

        <form onSubmit={handleLogin}>
          <label>Username</label>
          <input
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && (
            <p style={{ color: 'red', marginTop: '10px' }}>
              {error}
            </p>
          )}

          <button type="submit">Login</button>
        </form>

        <p className="login-footer">
          Don't have an account? <a href="/register">Register</a>
        </p>
      </div>
    </div>
  );
}

export default Login;
