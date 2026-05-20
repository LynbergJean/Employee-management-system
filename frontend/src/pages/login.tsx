import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from '../api/axios';
import { useAuth } from "../context/AuthContext";
import "../App.css"; // Ensure this import is here

export function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const auth = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const { data } = await api.post('/auth/login', { email, password })
            auth?.login(data.access_token)
            navigate('/employees')
        } catch {
            setError("Invalid email or password")
        }
    }

    return (
        <div className="login-container">
            <h2>Login</h2>
            
            {error && (
                <div className="vibrant-error-panel">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit}>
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
                        placeholder="Enter Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>

                <button type="submit" className="btn-submit">
                    Login
                </button>
                
            </form>

            <div className="login-footer">
                No account? <Link to="/register">Register</Link>
            </div>
        </div>
    )
}