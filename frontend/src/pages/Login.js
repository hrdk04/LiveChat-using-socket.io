import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import ThemeToggle from "../components/ThemeToggle";
import { LoadingButton } from "../components/Loading";
import "./Login.css";

const Login = () => {
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = React.useContext(AuthContext);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    // Clear error when user starts typing
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await login(formData);
    setLoading(false);

    if (!result.success) {
      setError(result.message);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card fade-in">
        <div className="flex justify-between items-center mb-4">
          <div></div>
          <ThemeToggle />
        </div>
        
        <h1>ChatBox</h1>
        <h2>Welcome Back</h2>
        <p>Sign in to continue your conversations</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              name="username"
              placeholder="Enter your username"
              value={formData.username}
              onChange={handleChange}
              required
              className={`input ${error ? 'input-error' : ''}`}
              autoComplete="username"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
              className={`input ${error ? 'input-error' : ''}`}
              autoComplete="current-password"
            />
          </div>

          {error && <div className="error">{error}</div>}

          <LoadingButton
            type="submit"
            className="btn btn-primary btn-lg"
            loading={loading}
            disabled={loading}
          >
            Sign In
          </LoadingButton>
        </form>

        <p>
          Don't have an account? <Link to="/register">Create one here</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;

