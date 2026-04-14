import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LoginForm } from '@/components/auth/LoginForm';
import { useCRM } from '@/context/hooks';

export default function Login() {
  const { isAuthenticated } = useCRM();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isAuthenticated) {
      // Prefer restoring exact path saved by focus recovery
      try {
        const key = 'focusRestorePath';
        const stored = sessionStorage.getItem(key);
        if (stored) {
          sessionStorage.removeItem(key);
          navigate(stored, { replace: true });
          return;
        }
      } catch {}

      // Fallback to router state 'from'
      const fromState = (location.state as any)?.from?.pathname as string | undefined;
      if (fromState && fromState !== '/login') {
        navigate(fromState, { replace: true });
        return;
      }

      // Default fallback
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate, location.state]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md bg-white p-8 rounded-lg shadow-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            BW-Lead Gen
          </h1>
          <p className="text-gray-600 mt-2">
            Lead Generation and Customer Management System
          </p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
