import { useEffect, useState } from "react";
import api from "../api/axios";
import { Navbar } from "../components/Navbar";
import { PageTransition } from "../components/PageTransition";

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
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get('/auth/me')
            .then(res => setProfile(res.data))
            .catch(() => setError("Failed to load profile"))
            .finally(() => setLoading(false));
    }, []);

    return (
        <>
            <Navbar />
            <PageTransition>
                <div className="profile-container">
                    <h2>My Profile</h2>

                    {loading ? (
                        <div className="loading-container">
                            <div className="loading-spinner" />
                            <span className="loading-text">Loading profile...</span>
                        </div>
                    ) : error ? (
                        <div className="vibrant-error-panel">{error}</div>
                    ) : profile && (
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
                                <ul className="activity-list stagger-in">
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
            </PageTransition>
        </>
    );
}
