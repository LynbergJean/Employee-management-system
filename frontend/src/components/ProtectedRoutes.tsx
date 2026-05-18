import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { JSX } from "react";

export const ProtectedRoutes = ({ children }: { children: JSX.Element }): JSX.Element => {
    const auth = useAuth();

    return auth?.token ? children : <Navigate to="/login" replace />;
};
