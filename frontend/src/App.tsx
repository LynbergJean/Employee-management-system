import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import './App.css';
import { ProtectedRoutes } from './components/ProtectedRoutes';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import EmployeesList from './pages/EmployeesList';
import { Login } from './pages/login';
import { Register } from './pages/Register';
import { MyProfile } from './pages/MyProfile';
import { Dashboard } from './pages/Dashboard';
import { Reports } from './pages/Reports';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/employees" element={<ProtectedRoutes><EmployeesList /></ProtectedRoutes>} />
        <Route path="/profile" element={<ProtectedRoutes><MyProfile /></ProtectedRoutes>} />
        <Route path="/dashboard" element={<ProtectedRoutes><Dashboard /></ProtectedRoutes>} />
        <Route path="/reports" element={<ProtectedRoutes><Reports /></ProtectedRoutes>} />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AnimatedRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
