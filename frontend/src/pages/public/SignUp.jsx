import {Link} from 'react-router-dom';
import './SignUp.css'
import Footer from '../../components/Footer';
import SHA256 from 'crypto-js/sha256';

async function sendForm(e) {
	e.preventDefault();
	const firstname = document.getElementById('name').value;
	const surname = document.getElementById('surname').value;
	const email = document.getElementById('email').value;
	const password = document.getElementById('password').value;
	const password2 = document.getElementById('confirmPass').value;
	if (password !== password2) {
		alert('Passwords do not match');
		return;
	}
	const passwordhash = SHA256(password).toString();
	console.log({firstname, surname, email, passwordhash});
	try {
		const response = await fetch('http://localhost:3000/api/signup',{
			method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: JSON.stringify({email, passwordhash, firstname, surname})
			}
		);
		const data = await response.json();
		if (!response.ok) {
			alert(data.error);
			return;
		}
		alert('Account created. Please log in.');
		window.location.href = '/login';
	} catch(error) {
		console.error(error);
		alert('couldn't connect to server');
	}
}


function SignUp(){

    return(
	<div className="c1">
	<div className="c2">
		<h1>WeNoted</h1>
		<h2>Create Account</h2>
		<form onSubmit={sendForm}>
			<label htmlFor="name">First Name</label>
			<input type="text" id="name" placeholder="Enter your first name here" required/>
			<label htmlFor="surname">Surname</label>	
			<input type="text" id="surname" placeholder="Enter your surname here" required/>
			<label htmlFor="email">Email</label>
			<input type="email" id="email" placeholder="Enter your email here" required/> 
			<label htmlFor="password">Password</label>
			<input type="password" id="password" placeholder="Enter your password here" required/> 
			<button type="submit">Create Account</button>
			<label htmlFor="confirmPass"> Confirm Password </label>
			<input type="password" id="confirmPass" placeholder="Re-enter your password" required/>
			<p className="login-link">Already have an account?
				<Link to="/login"> Log In</Link> 
			</p>
		</form>
        </div></div>

    );
}


export default SignUp;
