import {Link} from 'react-router-dom';
import './Login.css';
import Footer from '../../components/Footer';
import SHA256 from 'crypto-js/sha256';

async function sendForm(e) {
	e.preventDefault();
	const email = document.getElementById('email').value;
	const password = document.getElementById('pass').value;
	const passwordhash = SHA256(password).toString();
	console.log({email,passwordhash});
	try {
		const response = await fetch('http://localhost:3000/api/login',
			{method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: JSON.stringify({email, passwordhash})}
		);
		const data = await response.json();
		if (!response.ok) {
			alert(data.error);
			return;
		}
		if (!data.ticket) {
			alert('No ticket received.');
			return;
		}
		localStorage.setItem('ticket',data.ticket);
		window.location.href = '/browse';
	} catch(error) {
		console.error(error);
		alert('Cannot connect to server.');
	}
}

function Login() {
	return (
		<div className="c1">
		<div className="c2">
			<h1>WeNoted</h1>
			<h2>Log In</h2>
			<form onSubmit={sendForm}>
				<label htmlFor="email">Email</label>
				<input type="email" id="email" placeholder="Enter your email" required/>
				<label htmlFor="pass">Password</label>
				<input type="password" id="pass" placeholder="Enter your password" required/>
				<button type="submit">Log In</button>
			</form>
		</div>
		</div>
	);
}

export default Login;
