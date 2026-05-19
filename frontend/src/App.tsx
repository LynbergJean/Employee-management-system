import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './App.css';
import { ProtectedRoutes } from './components/ProtectedRoutes';
import { AuthProvider } from './context/AuthContext';
import EmployeesList from './pages/EmployeesList';
import { Login } from './pages/login';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/employees" element={ <ProtectedRoutes> < EmployeesList /> </ProtectedRoutes>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
