import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from '../api/axios';

export function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        try {
            await api.post('/auth/register', { name, email, password });
            navigate('/login');
        } catch (err: any) {
            const detail = err.response?.data?.detail;
            if (detail) {
                setError(typeof detail === 'string' ? detail : JSON.stringify(detail));
            } else {
                setError("Registration failed");
            }
        }
    }

    return (
        <div className="login-container">
            <h2>Register</h2>
            {error && <div className="vibrant-error-panel">{error}</div>}
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="name">Full Name</label>
                    <input
                        id="name"
                        type="text"
                        placeholder="Enter Full Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                </div>
                <div className="form-group">
                    <label htmlFor="email">Email</label>
                    <input
                        id="email"
                        type="email"
                        placeholder="Enter Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>
                <div className="form-group">
                    <label htmlFor="password">Password</label>
                    <input
                        id="password"
                        type="password"
                        placeholder="Enter Password (min 6 chars)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>
                <button className="btn-submit" type="submit">Register</button>
            </form>
            <div className="login-footer">
                Already have an account? <Link to="/login">Login</Link>
            </div>
        </div>
    )
}
