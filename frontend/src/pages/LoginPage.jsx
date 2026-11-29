import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Code2, Mail, Lock, LogIn, ShieldCheck, Briefcase, Terminal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';

const QUICK_DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    name: 'Dewi Anggraini',
    email: 'dewi@nusantaradigital.id',
    desc: 'Akses penuh semua modul & kelola user',
    icon: ShieldCheck,
    accent: 'border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/80 text-indigo-900',
    iconColor: 'text-indigo-600',
  },
  {
    label: 'PM',
    name: 'Raka Pratama',
    email: 'raka@nusantaradigital.id',
    desc: 'Kelola klien, proyeknya & assign task',
    icon: Briefcase,
    accent: 'border-sky-200 bg-sky-50/70 hover:bg-sky-100/80 text-sky-900',
    iconColor: 'text-sky-600',
  },
  {
    label: 'Developer',
    name: 'Bagas Saputra',
    email: 'bagas@nusantaradigital.id',
    desc: 'Lihat proyek ditugaskan & ubah status task',
    icon: Terminal,
    accent: 'border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-900',
    iconColor: 'text-emerald-600',
  },
];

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

  const performLogin = async (loginEmail, loginPassword) => {
    setSubmitError('');
    try {
      const loggedUser = await login({ email: loginEmail, password: loginPassword });
      toast.success(`Selamat datang, ${loggedUser.name}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = extractErrorMessage(err, 'Login gagal. Periksa kembali kredensial Anda.');
      setSubmitError(msg);
      toast.error(msg);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    await performLogin(email, password);
  };

  const handleQuickLogin = async (demoEmail) => {
    setEmail(demoEmail);
    setPassword('devflow123');
    setErrors({});
    await performLogin(demoEmail, 'devflow123');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Subtle Background Decoration */}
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
                <span className="text-xs text-slate-400 block">Nusantara Digital Studio</span>
              </div>
            </div>

            <h2 className="mt-8 text-2xl font-bold leading-snug text-white">
              Sistem Manajemen Proyek &amp; Klien Terpadu
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Pantau progres proyek, kelola klien, dan distribusikan task tim developer dalam satu
              workspace yang rapi dan terstruktur.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-800 space-y-2 text-xs text-slate-400">
            <p className="font-semibold text-slate-200">Kredensial Demo Manual:</p>
            <p>
              Password semua akun:{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 font-mono">
                devflow123
              </code>
            </p>
            <p className="text-slate-500">
              Email lain: sinta@nusantaradigital.id (PM), citra@nusantaradigital.id (Dev),
              dimas@nusantaradigital.id (Dev)
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10">
          <div className="mb-6">
            <h1 className="text-xl font-bold text-slate-900">Masuk ke Akun Anda</h1>
            <p className="text-sm text-slate-500 mt-1">
              Masukkan email dan password internal Nusantara Digital Studio.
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
                  placeholder="nama@nusantaradigital.id"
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

          {/* Quick Login Demo */}
          <div className="mt-7 pt-6 border-t border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Quick Login Demo (1 Klik)
              </span>
              <span className="text-[11px] text-slate-400">Untuk presentasi &amp; uji RBAC</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {QUICK_DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickLogin(acc.email)}
                    className={`text-left p-3 rounded-xl border transition-all disabled:opacity-50 ${acc.accent}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold uppercase tracking-wide">{acc.label}</span>
                      <Icon className={`w-4 h-4 ${acc.iconColor}`} />
                    </div>
                    <p className="text-xs font-semibold truncate">{acc.name}</p>
                    <p className="text-[11px] opacity-80 mt-0.5 leading-snug">{acc.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

