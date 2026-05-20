import { createContext, useContext, useState } from "react";

interface AuthContextType {
    token: string | null;
    role: string | null;
    login: (token: string) => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

function decodeToken(token: string): { role: string } | null {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return { role: payload.role };
    } catch {
        return null;
    }
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [token, setToken] = useState(localStorage.getItem("token"));
    const [role, setRole] = useState<string | null>(() => {
        const t = localStorage.getItem("token");
        return t ? decodeToken(t)?.role ?? null : null;
    });

    const login = (newToken: string) => {
        localStorage.setItem("token", newToken);
        setToken(newToken);
        setRole(decodeToken(newToken)?.role ?? null);
    }

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setRole(null);
    }

    return (
        <AuthContext.Provider value={{ token, role, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
