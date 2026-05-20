import { useEffect, useState } from "react";
import api from "../api/axios";
import { Navbar } from "../components/Navbar";

interface Employee {
    employeeID: string;
    name: string;
    email: string;
    department: string;
    role: string;
    status: string;
    createdAt: string;
}

export function Dashboard() {
    const [employees, setEmployees] = useState<Employee[]>([]);

    useEffect(() => {
        api.get('/employees')
            .then(res => setEmployees(res.data))
            .catch(err => console.error('Failed to fetch employees:', err));
    }, []);

    const totalEmployees = employees.length;
    const activeCount = employees.filter(e => e.status.toLowerCase() === "active").length;
    const inactiveCount = employees.filter(e => e.status.toLowerCase() === "inactive").length;

    const departmentCounts = employees.reduce<Record<string, number>>((acc, emp) => {
        acc[emp.department] = (acc[emp.department] || 0) + 1;
        return acc;
    }, {});

    const recentHires = [...employees]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5);

    return (
        <>
            <Navbar />
            <div className="dashboard-container">
                <h2>Dashboard</h2>

                <div className="stats-grid">
                    <div className="stat-card">
                        <span className="stat-number">{totalEmployees}</span>
                        <span className="stat-label">Total Employees</span>
                    </div>
                    <div className="stat-card">
                        <span className="stat-number stat-active">{activeCount}</span>
                        <span className="stat-label">Active</span>
                    </div>
                    <div className="stat-card">
                        <span className="stat-number stat-inactive">{inactiveCount}</span>
                        <span className="stat-label">Inactive</span>
                    </div>
                </div>

                <h3 className="section-title">By Department</h3>
                <div className="department-grid">
                    {Object.entries(departmentCounts).map(([dept, count]) => (
                        <div className="department-card" key={dept}>
                            <span className="department-name">{dept}</span>
                            <span className="department-count">{count}</span>
                        </div>
                    ))}
                </div>

                <h3 className="section-title">Recent Hires</h3>
                {recentHires.length === 0 ? (
                    <p className="empty-state">No employees yet</p>
                ) : (
                    <ul className="recent-list">
                        {recentHires.map(emp => (
                            <li className="recent-item" key={emp.employeeID}>
                                <div>
                                    <span className="recent-name">{emp.name}</span>
                                    <span className="recent-dept">{emp.department}</span>
                                </div>
                                <span className="recent-date">{new Date(emp.createdAt).toLocaleDateString()}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}
