import { useEffect, useState } from "react";
import { Pie } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import api from "../api/axios";
import { Navbar } from "../components/Navbar";
import { PageTransition } from "../components/PageTransition";

ChartJS.register(ArcElement, Tooltip, Legend);

interface Employee {
    department: string;
}

const COLORS = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"];

export function Reports() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/employees')
            .then(res => setEmployees(res.data))
            .catch(err => console.error('Failed to fetch employees:', err))
            .finally(() => setLoading(false));
    }, []);

    const departmentCounts = employees.reduce<Record<string, number>>((acc, emp) => {
        acc[emp.department] = (acc[emp.department] || 0) + 1;
        return acc;
    }, {});

    const labels = Object.keys(departmentCounts);
    const data = {
        labels,
        datasets: [{
            data: Object.values(departmentCounts),
            backgroundColor: COLORS.slice(0, labels.length),
            borderWidth: 2,
            borderColor: "var(--bg-surface)",
        }],
    };

    return (
        <>
            <Navbar />
            <PageTransition>
                <div className="reports-container">
                    <h2>Reports</h2>
                    <div className="chart-card">
                        <h3 className="section-title">Employees by Department</h3>
                        {loading ? (
                            <div className="loading-container">
                                <div className="loading-spinner" />
                                <span className="loading-text">Loading chart...</span>
                            </div>
                        ) : labels.length === 0 ? (
                            <p className="empty-state">No data available</p>
                        ) : (
                            <div className="pie-wrapper">
                                <Pie data={data} options={{
                                    plugins: {
                                        legend: {
                                            position: "bottom",
                                            labels: {
                                                padding: 16,
                                                usePointStyle: true,
                                                pointStyle: 'circle',
                                            }
                                        }
                                    }
                                }} />
                            </div>
                        )}
                    </div>
                </div>
            </PageTransition>
        </>
    );
}
