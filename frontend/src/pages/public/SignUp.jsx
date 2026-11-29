import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './SignUp.css';
import Footer from '../../components/Footer';

function validate(firstname, surname, email, password, password2) {
  const errors = {};
  const cleanEmail = email.trim().toLowerCase();

  if (!firstname.trim()) {
    errors.firstname = 'First name is required';
  } else if (firstname.trim().length > 50) {
    errors.firstname = 'Length of firstname is too long.';
  }

  if (!surname.trim()) {
    errors.surname = 'Surname is required';
  } else if (surname.trim().length > 50) {
    errors.surname = 'Length of surname is too long.';
  }

  if (!cleanEmail) {
    errors.email = 'Email is required';
  } else if (cleanEmail.length > 50) {
    errors.email = 'Length of email is too long.';
  } else if (!cleanEmail.endsWith('@mail.mcgill.ca') || cleanEmail.length <= '@mail.mcgill.ca'.length) {
    errors.email = 'Please use a valid @mail.mcgill.ca email address';
  }

  if (!password) {
    errors.password = 'Password is required';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (password.length > 100) {
    errors.password = 'Password must be 100 characters or fewer';
  }

  if (password !== password2) {
    errors.confirmPass = 'Passwords do not match';
  }

  return errors;
}

async function sendForm(e, setErrors, navigate) {
  e.preventDefault();
  setErrors({});

  const firstname = document.getElementById('name').value;
  const surname = document.getElementById('surname').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const password2 = document.getElementById('confirmPass').value;

  const nextErrors = validate(firstname, surname, email, password, password2);
  if (Object.keys(nextErrors).length > 0) {
    setErrors(nextErrors);
    return;
  }

  try {
    const response = await fetch('/api/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
        firstname: firstname.trim(),
        surname: surname.trim(),
      }),
    });
    const data = await response.json();

    if (!response.ok) {
      if (data.error === 'Email already exists') {
        setErrors({ email: data.error });
      } else {
        setErrors({ form: data.error || 'Could not create account' });
      }
      return;
    }

    navigate('/login');
  } catch (error) {
    console.error(error);
    setErrors({ form: 'Cannot connect to server' });
  }
}

function SignUp() {
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

  return (
    <div className="c1">
      <header className="auth-topbar">
        <Link to="/" className="brand-mark">WeNoted</Link>
        <span className="auth-tag">McGill Course Notes</span>
      </header>

      <div className="c2">
        <h1>WeNoted</h1>
        <h2>Create Account</h2>
        {errors.form && <p className="error-text">{errors.form}</p>}
        <form onSubmit={(e) => sendForm(e, setErrors, navigate)} noValidate>
          <label htmlFor="name">First Name</label>
          <input
            type="text"
            id="name"
            placeholder="Enter your first name here"
            className={errors.firstname ? 'input-error' : ''}
            required
          />
          {errors.firstname && <p className="error-text">{errors.firstname}</p>}

          <label htmlFor="surname">Surname</label>
          <input
            type="text"
            id="surname"
            placeholder="Enter your surname here"
            className={errors.surname ? 'input-error' : ''}
            required
          />
          {errors.surname && <p className="error-text">{errors.surname}</p>}

          <label htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            placeholder="name@mail.mcgill.ca"
            className={errors.email ? 'input-error' : ''}
            required
          />
          {errors.email && <p className="error-text">{errors.email}</p>}

          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            placeholder="Enter your password here"
            className={errors.password ? 'input-error' : ''}
            required
          />
          {errors.password && <p className="error-text">{errors.password}</p>}

          <label htmlFor="confirmPass">Confirm Password</label>
          <input
            type="password"
            id="confirmPass"
            placeholder="Re-enter your password"
            className={errors.confirmPass ? 'input-error' : ''}
            required
          />
          {errors.confirmPass && <p className="error-text">{errors.confirmPass}</p>}

          <button type="submit">Create Account</button>

          <p className="login-link">
            Already have an account?
            <Link to="/login"> Log In</Link>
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

export default SignUp;


