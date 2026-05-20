import { useEffect, useState } from "react";
import { Pie } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import api from "../api/axios";
import { Navbar } from "../components/Navbar";

ChartJS.register(ArcElement, Tooltip, Legend);

interface Employee {
    department: string;
}

const COLORS = ["#056dae", "#da291c", "#2e7d32", "#f59e0b", "#7c3aed", "#06b6d4", "#e11d48", "#84cc16"];

export function Reports() {
    const [employees, setEmployees] = useState<Employee[]>([]);

    useEffect(() => {
        api.get('/employees')
            .then(res => setEmployees(res.data))
            .catch(err => console.error('Failed to fetch employees:', err));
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
            borderWidth: 1,
            borderColor: "#fff",
        }],
    };

    return (
        <>
            <Navbar />
            <div className="reports-container">
                <h2>Reports</h2>
                <div className="chart-card">
                    <h3 className="section-title">Employees by Department</h3>
                    {labels.length === 0 ? (
                        <p className="empty-state">No data available</p>
                    ) : (
                        <div className="pie-wrapper">
                            <Pie data={data} options={{ plugins: { legend: { position: "bottom" } } }} />
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
