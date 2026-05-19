import { useEffect, useState } from "react";
import api from '../api/axios';

interface Employee {
    employeeID: string;
    name: string;
    email: string;
    department: string;
    role: string;
    status: string;
}

export function EmployeesList() {
    const [employees, setEmployees] = useState<Employee[]>([]);

    useEffect(() => {
        api.get('/employees').then(res => setEmployees(res.data));
    }, []);

    return (
        <div>
            <h2>Employees List</h2>
            <ul>
                {employees.map(emp => (
                    <li key={emp.employeeID}>
                        {emp.name} - {emp.email}
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default EmployeesList;
