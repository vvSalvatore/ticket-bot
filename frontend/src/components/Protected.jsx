import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center text-slate-400" dir="rtl">جاري التحميل...</div>
  );
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
