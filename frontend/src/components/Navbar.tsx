import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Navbar() {
    const auth = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        auth?.logout();
        navigate("/login");
    };

    return (
        <nav className="navbar">
            <span className="navbar-title">Employee Management System</span>
            <div className="navbar-links">
                <Link to="/employees" className="nav-link">Home</Link>
                <Link to="/dashboard" className="nav-link">Dashboard</Link>
                <Link to="/reports" className="nav-link">Reports</Link>
                <Link to="/profile" className="nav-link">My Profile</Link>
            </div>
            <button className="btn-logout" onClick={handleLogout}>Logout</button>
        </nav>
    );
}
