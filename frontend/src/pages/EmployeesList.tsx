import { useEffect, useState } from "react";
import api from '../api/axios';
import { Navbar } from "../components/Navbar";
import { PageTransition } from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";

interface Employee {
    employeeID: string;
    name: string;
    email: string;
    department: string;
    role: string;
    status: string;
    createdAt: string;
}

export function EmployeesList() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterName, setFilterName] = useState("");
    const [filterDepartment, setFilterDepartment] = useState("");
    const [editing, setEditing] = useState<string | null>(null);
    const [editForm, setEditForm] = useState<Partial<Employee>>({});
    const [showAddForm, setShowAddForm] = useState(false);
    const [addForm, setAddForm] = useState({ employeeID: "", name: "", email: "", department: "", role: "", status: "Active" });
    const [addError, setAddError] = useState("");
    const auth = useAuth();
    const isAdmin = auth?.role === "admin";

    useEffect(() => {
        fetchEmployees();
    }, []);

    const fetchEmployees = () => {
        setLoading(true);
        api.get('/employees')
            .then(res => setEmployees(res.data))
            .catch(err => console.error('Failed to fetch employees:', err))
            .finally(() => setLoading(false));
    };

    const filteredEmployees = employees.filter(emp =>
        emp.name.toLowerCase().startsWith(filterName.toLowerCase()) &&
        emp.department.toLowerCase().includes(filterDepartment.toLowerCase())
    );

    const handleDelete = async (employeeID: string) => {
        await api.delete(`/employees/${employeeID}`);
        fetchEmployees();
    };

    const handleEdit = (emp: Employee) => {
        setEditing(emp.employeeID);
        setEditForm({ name: emp.name, email: emp.email, department: emp.department, role: emp.role, status: emp.status });
    };

    const handleSave = async () => {
        if (!editing) return;
        await api.put(`/employees/${editing}`, editForm);
        setEditing(null);
        fetchEmployees();
    };

    const handleCancel = () => {
        setEditing(null);
        setEditForm({});
    };

    const handleAdd = async () => {
        setAddError("");
        try {
            await api.post('/employees', addForm);
            setShowAddForm(false);
            setAddForm({ employeeID: "", name: "", email: "", department: "", role: "", status: "Active" });
            fetchEmployees();
        } catch (err: any) {
            if (err.response?.status === 401) {
                setAddError("Session expired. Please login again.");
                return;
            }
            const detail = err.response?.data?.detail;
            if (detail) {
                if (Array.isArray(detail)) {
                    setAddError(detail.map((d: any) => d.msg).join(', '));
                } else {
                    setAddError(detail);
                }
            } else {
                setAddError("Failed to add employee");
            }
        }
    };

    return (
        <>
            <Navbar />
            <PageTransition>
                <div className="employees-container">
                    <h2>Employees</h2>

                    {isAdmin && (
                        <button className="btn-add" onClick={() => setShowAddForm(!showAddForm)}>
                            {showAddForm ? "Cancel" : "+ Add Employee"}
                        </button>
                    )}

                    {showAddForm && (
                        <div className="add-form">
                            {addError && <p className="error-message">{addError}</p>}
                            <div className="add-form-grid">
                                <input className="filter-input" placeholder="Employee ID (EMP0000000001)" value={addForm.employeeID} onChange={e => setAddForm({ ...addForm, employeeID: e.target.value })} />
                                <input className="filter-input" placeholder="Name" value={addForm.name} onChange={e => setAddForm({ ...addForm, name: e.target.value })} />
                                <input className="filter-input" placeholder="Email" value={addForm.email} onChange={e => setAddForm({ ...addForm, email: e.target.value })} />
                                <input className="filter-input" placeholder="Department" value={addForm.department} onChange={e => setAddForm({ ...addForm, department: e.target.value })} />
                                <input className="filter-input" placeholder="Role" value={addForm.role} onChange={e => setAddForm({ ...addForm, role: e.target.value })} />
                            </div>
                            <button type="button" className="btn-save" onClick={handleAdd}>Submit</button>
                        </div>
                    )}

                    <div className="filters">
                        <input
                            className="filter-input"
                            placeholder="Filter by name..."
                            value={filterName}
                            onChange={e => setFilterName(e.target.value)}
                        />
                        <input
                            className="filter-input"
                            placeholder="Filter by department..."
                            value={filterDepartment}
                            onChange={e => setFilterDepartment(e.target.value)}
                        />
                    </div>

                    {loading ? (
                        <div className="loading-container">
                            <div className="loading-spinner" />
                            <span className="loading-text">Loading employees...</span>
                        </div>
                    ) : filteredEmployees.length === 0 ? (
                        <p className="empty-state">No employees found</p>
                    ) : (
                        <table className="employees-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Department</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th>Created</th>
                                    {isAdmin && <th>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {filteredEmployees.map(emp => (
                                    <tr key={emp.employeeID}>
                                        <td>{emp.employeeID}</td>
                                        {editing === emp.employeeID ? (
                                            <>
                                                <td><input className="edit-input" value={editForm.name || ""} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></td>
                                                <td><input className="edit-input" value={editForm.email || ""} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></td>
                                                <td><input className="edit-input" value={editForm.department || ""} onChange={e => setEditForm({ ...editForm, department: e.target.value })} /></td>
                                                <td><input className="edit-input" value={editForm.role || ""} onChange={e => setEditForm({ ...editForm, role: e.target.value })} /></td>
                                                <td><input className="edit-input" value={editForm.status || ""} onChange={e => setEditForm({ ...editForm, status: e.target.value })} /></td>
                                                <td>{new Date(emp.createdAt).toLocaleDateString()}</td>
                                                <td>
                                                    <button className="btn-save" onClick={handleSave}>Save</button>
                                                    <button className="btn-cancel" onClick={handleCancel}>Cancel</button>
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td>{emp.name}</td>
                                                <td>{emp.email}</td>
                                                <td>{emp.department}</td>
                                                <td>{emp.role}</td>
                                                <td><span className={`employee-status ${emp.status.toLowerCase()}`}>{emp.status}</span></td>
                                                <td>{new Date(emp.createdAt).toLocaleDateString()}</td>
                                                {isAdmin && (
                                                    <td>
                                                        <button className="btn-edit" onClick={() => handleEdit(emp)}>Edit</button>
                                                        <button className="btn-delete" onClick={() => handleDelete(emp.employeeID)}>Delete</button>
                                                    </td>
                                                )}
                                            </>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </PageTransition>
        </>
    );
}

export default EmployeesList;
