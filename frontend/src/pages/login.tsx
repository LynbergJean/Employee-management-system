import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from '../api/axios';
import { useAuth } from "../context/AuthContext";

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
        <form onSubmit={handleSubmit}>
            <h2>Login</h2>
            <label>
                Email
                <input
                    type="email"
                    placeholder="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
            </label>
            <label>
                Password
                <input
                    type="password"
                    placeholder="password"
                    value= {password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </label>
            <button type="submit">Login</button>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            <p>No account? <a href="/register">Register</a></p>
        </form>
    )
}
