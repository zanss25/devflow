import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  FolderKanban,
  Users,
  LogOut,
  Menu,
  X,
  Code2,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { resetMockDb, USE_MOCK_DATA } from '../services/api';
import { ROLE_META } from '../utils/constants';
import { getInitials } from '../utils/format';
import Badge from './Badge';

export default function MainLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['admin', 'pm', 'developer'],
    },
    {
      to: '/clients',
      label: 'Klien',
      icon: Building2,
      roles: ['admin', 'pm', 'developer'],
    },
    {
      to: '/projects',
      label: 'Proyek',
      icon: FolderKanban,
      roles: ['admin', 'pm', 'developer'],
    },
    {
      to: '/users',
      label: 'Pengguna',
      icon: Users,
      roles: ['admin'],
    },
  ].filter((item) => item.roles.includes(user?.role));

  const roleMeta = ROLE_META[user?.role] || {
    label: user?.role || 'User',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-500',
  };

  const handleLogout = () => {
    logout();
    toast.info('Anda telah keluar dari sistem.');
    navigate('/login', { replace: true });
  };

  const handleResetDemo = () => {
    resetMockDb();
    toast.success('Data demo berhasil direset ke kondisi awal.');
    window.location.reload();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-950/50">
            <Code2 className="w-5 h-5 text-white" />
          </div>
          <div className="leading-tight">
            <span className="font-bold text-base tracking-tight text-white block">DevFlow</span>
            <span className="text-[11px] text-slate-400 font-medium block">
              Nusantara Digital Studio
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Menu Utama
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-950/40'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>

      {/* Mode Info & Reset Demo */}
      <div className="p-3 border-t border-slate-800 space-y-2">
        {USE_MOCK_DATA && (
          <div className="rounded-xl bg-slate-800/70 border border-slate-700/80 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                Mode Demo Lokal
              </span>
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-white px-2 py-1 rounded-lg bg-slate-700/70 hover:bg-slate-700 transition-colors"
                title="Kembalikan data dummy ke kondisi awal"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
              Perubahan tersimpan di browser. Siap dihubungkan ke Express API.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/10 hover:text-rose-200 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Keluar (Logout)</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-50">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-slate-500">Workspace Internal</p>
              <h1 className="text-sm font-semibold text-slate-900">Nusantara Digital Studio</h1>
            </div>
          </div>

          {/* User Info & Role Badge */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-semibold text-xs flex items-center justify-center border border-indigo-200">
                {getInitials(user?.name)}
              </div>
              <div className="text-right sm:text-left">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900 truncate max-w-[140px] sm:max-w-none">
                    {user?.name}
                  </span>
                  <Badge
                    label={roleMeta.label}
                    className={roleMeta.badgeClass}
                    dotClass={roleMeta.dotClass}
                  />
                </div>
                <p className="text-xs text-slate-500 hidden sm:block">{user?.email}</p>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 border border-slate-200 hover:border-rose-200 transition-colors"
              title="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

