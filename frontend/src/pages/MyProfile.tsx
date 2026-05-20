import { useEffect, useState } from "react";
import api from "../api/axios";
import { Navbar } from "../components/Navbar";

interface ActivityLog {
    action: string;
    detail: string;
}

interface UserProfile {
    id: string;
    email: string;
    role: string;
    activity_logs: ActivityLog[];
}

export function MyProfile() {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get('/auth/me')
            .then(res => setProfile(res.data))
            .catch(() => setError("Failed to load profile"));
    }, []);

    return (
        <>
            <Navbar />
            <div className="profile-container">
                <h2>My Profile</h2>
                {error && <p className="error-message">{error}</p>}
                {profile && (
                    <>
                        <div className="profile-card">
                            <div className="profile-row">
                                <span className="profile-label">Email</span>
                                <span className="profile-value">{profile.email}</span>
                            </div>
                            <div className="profile-row">
                                <span className="profile-label">Role</span>
                                <span className="profile-value">{profile.role}</span>
                            </div>
                        </div>

                        <h3 className="section-title">Activity Logs</h3>
                        {profile.activity_logs.length === 0 ? (
                            <p className="empty-state">No activity yet</p>
                        ) : (
                            <ul className="activity-list">
                                {profile.activity_logs.map((log, i) => (
                                    <li className="activity-item" key={i}>
                                        <span className="activity-action">{log.action}</span>
                                        <span className="activity-detail">{log.detail}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </>
                )}
            </div>
        </>
    );
}
