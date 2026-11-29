import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Login.css';
import Footer from '../../components/Footer';

function validate(email, password) {
  const errors = {};

  if (!email.trim()) {
    errors.email = 'Email is required';
  } else if (email.trim().length > 50) {
    errors.email = 'Length of email is too long.';
  }

  if (!password) {
    errors.password = 'Password is required';
  } else if (password.length > 100) {
    errors.password = 'Password must be 100 characters or fewer';
  }

  return errors;
}

async function sendForm(e, setErrors) {
  e.preventDefault();
  setErrors({});

  const email = document.getElementById('email').value;
  const password = document.getElementById('pass').value;

  const nextErrors = validate(email, password);
  if (Object.keys(nextErrors).length > 0) {
    setErrors(nextErrors);
    return;
  }

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const data = await response.json();

    if (!response.ok) {
      setErrors({ form: data.error || 'Invalid email or password' });
      return;
    }

    if (!data.ticket) {
      setErrors({ form: 'No ticket received.' });
      return;
    }

    localStorage.setItem('ticket', data.ticket);
    window.location.href = '/browse';
  } catch (error) {
    console.error(error);
    setErrors({ form: 'Cannot connect to server.' });
  }
}

function Login() {
  const [errors, setErrors] = useState({});

  return (
    <div className="c1">
      <div className="c2">
        <h1>WeNoted</h1>
        <h2>Log In</h2>
        {errors.form && <p className="error-text">{errors.form}</p>}
        <form onSubmit={(e) => sendForm(e, setErrors)} noValidate>
          <label htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            placeholder="Enter your email"
            className={errors.email ? 'input-error' : ''}
            required
          />
          {errors.email && <p className="error-text">{errors.email}</p>}

          <label htmlFor="pass">Password</label>
          <input
            type="password"
            id="pass"
            placeholder="Enter your password"
            className={errors.password ? 'input-error' : ''}
            required
          />
          {errors.password && <p className="error-text">{errors.password}</p>}

          <button type="submit">Log In</button>

          <p className="login-link">
            Don&apos;t have an account?
            <Link to="/signup"> Create one</Link>
          </p>
          <p className="login-link">
            <Link to="/">Back to landing page</Link>
          </p>
        </form>
      </div>
      <Footer />
    </div>
  );
}

export default Login;
