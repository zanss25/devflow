import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Code2, Mail, Lock, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';

export default function LoginPage() {
  const { login, isAuthenticated, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const validate = () => {
    const nextErrors = {};
    if (!email.trim()) {
      nextErrors.email = 'Email wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Format email tidak valid.';
    }
    if (!password) {
      nextErrors.password = 'Password wajib diisi.';
    } else if (password.length < 4) {
      nextErrors.password = 'Password minimal 4 karakter.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitError('');
    try {
      const loggedUser = await login({ email: email.trim(), password });
      toast.success(`Selamat datang, ${loggedUser.name}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = extractErrorMessage(err) || 'Login gagal. Periksa kembali kredensial Anda.';
      setSubmitError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(79,70,229,0.22),_transparent_45%),radial-gradient(circle_at_bottom_left,_rgba(14,165,233,0.16),_transparent_45%)] pointer-events-none" />

      <div className="relative w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200/80">

        {/* Left Branding Panel */}
        <div className="lg:col-span-5 bg-slate-900 text-white p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-900/60">
                <Code2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight block">DevFlow</span>
                <span className="text-xs text-slate-400 block">Rangkai Digital Nusantara</span>
              </div>
            </div>

            <h2 className="mt-8 text-2xl font-bold leading-snug text-white">
              Sistem Manajemen Proyek &amp; Klien Terpadu
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Pantau progres proyek, kelola klien, dan distribusikan task tim developer
              dalam satu workspace yang rapi dan terstruktur.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-800 space-y-1.5 text-xs text-slate-500">
            <p>Gunakan akun internal yang telah diberikan oleh administrator sistem.</p>
            <p>Hubungi admin jika mengalami kendala akses.</p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h1 className="text-xl font-bold text-slate-900">Masuk ke Akun Anda</h1>
            <p className="text-sm text-slate-500 mt-1">
              Masukkan email dan password internal Rangkai Digital Nusantara.
            </p>
          </div>

          {submitError && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-medium">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  placeholder="nama@perusahaan.com"
                  autoComplete="email"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition-colors ${
                    errors.email
                      ? 'border-rose-400 focus:ring-rose-500/30'
                      : 'border-slate-300 focus:ring-indigo-500/30 focus:border-indigo-500'
                  }`}
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition-colors ${
                    errors.password
                      ? 'border-rose-400 focus:ring-rose-500/30'
                      : 'border-slate-300 focus:ring-indigo-500/30 focus:border-indigo-500'
                  }`}
                />
              </div>
              {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              {loading ? 'Memproses...' : 'Masuk ke DevFlow'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
