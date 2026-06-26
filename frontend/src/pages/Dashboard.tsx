import { useEffect, useState } from "react";
import { Doughnut, Bar } from "react-chartjs-2";
import {
    Chart as ChartJS,
    ArcElement,
    BarElement,
    CategoryScale,
    LinearScale,
    Tooltip,
    Legend,
} from "chart.js";
import api from "../api/axios";
import { Navbar } from "../components/Navbar";
import { PageTransition } from "../components/PageTransition";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

interface Employee {
    employeeID: string;
    name: string;
    email: string;
    department: string;
    role: string;
    status: string;
    createdAt: string;
}

const ACCENT = "#7c3aed";
const SUCCESS = "#10b981";
const DANGER = "#ef4444";

function initials(name: string) {
    return name
        .split(" ")
        .map(p => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
}

export function Dashboard() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/employees')
            .then(res => setEmployees(res.data))
            .catch(err => console.error('Failed to fetch employees:', err))
            .finally(() => setLoading(false));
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

    const statusData = {
        labels: ["Active", "Inactive"],
        datasets: [{
            data: [activeCount, inactiveCount],
            backgroundColor: [SUCCESS, DANGER],
            borderWidth: 0,
            hoverOffset: 6,
        }],
    };

    const deptLabels = Object.keys(departmentCounts);
    const deptData = {
        labels: deptLabels,
        datasets: [{
            label: "Employees",
            data: Object.values(departmentCounts),
            backgroundColor: ACCENT,
            borderRadius: 6,
            maxBarThickness: 38,
        }],
    };

    return (
        <>
            <Navbar />
            <PageTransition>
                <div className="dashboard-container">
                    <h2>Dashboard</h2>

                    {loading ? (
                        <div className="loading-container">
                            <div className="loading-spinner" />
                            <span className="loading-text">Loading dashboard...</span>
                        </div>
                    ) : (
                        <>
                            <div className="stats-grid stagger-in">
                                <div className="stat-card">
                                    <span className="stat-icon">👥</span>
                                    <span className="stat-number">{totalEmployees}</span>
                                    <span className="stat-label">Total Employees</span>
                                </div>
                                <div className="stat-card">
                                    <span className="stat-icon">✅</span>
                                    <span className="stat-number stat-active">{activeCount}</span>
                                    <span className="stat-label">Active</span>
                                </div>
                                <div className="stat-card">
                                    <span className="stat-icon">💤</span>
                                    <span className="stat-number stat-inactive">{inactiveCount}</span>
                                    <span className="stat-label">Inactive</span>
                                </div>
                            </div>

                            <div className="charts-row stagger-in">
                                <div className="chart-panel">
                                    <h3 className="section-title">Workforce Status</h3>
                                    {totalEmployees === 0 ? (
                                        <p className="empty-state">No data yet</p>
                                    ) : (
                                        <div className="doughnut-wrapper">
                                            <Doughnut
                                                data={statusData}
                                                options={{
                                                    cutout: "65%",
                                                    plugins: {
                                                        legend: {
                                                            position: "bottom",
                                                            labels: { padding: 14, usePointStyle: true, pointStyle: "circle" },
                                                        },
                                                    },
                                                }}
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="chart-panel">
                                    <h3 className="section-title">By Department</h3>
                                    {deptLabels.length === 0 ? (
                                        <p className="empty-state">No data yet</p>
                                    ) : (
                                        <div className="bar-wrapper">
                                            <Bar
                                                data={deptData}
                                                options={{
                                                    plugins: { legend: { display: false } },
                                                    scales: {
                                                        x: { grid: { display: false } },
                                                        y: { beginAtZero: true, ticks: { precision: 0 } },
                                                    },
                                                }}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>

                            <h3 className="section-title">Recent Hires</h3>
                            {recentHires.length === 0 ? (
                                <p className="empty-state">No employees yet</p>
                            ) : (
                                <ul className="recent-list stagger-in">
                                    {recentHires.map(emp => (
                                        <li className="recent-item" key={emp.employeeID}>
                                            <div className="recent-info">
                                                <span className="recent-avatar">{initials(emp.name)}</span>
                                                <div>
                                                    <span className="recent-name">{emp.name}</span>
                                                    <span className="recent-dept">{emp.department}</span>
                                                </div>
                                            </div>
                                            <span className="recent-date">{new Date(emp.createdAt).toLocaleDateString()}</span>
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
