import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  FolderKanban,
  Calendar,
  Wallet,
  Users as UsersIcon,
  Pencil,
  Trash2,
  ArrowRight,
  Building2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { projectService, extractErrorMessage } from '../services/api';
import { PROJECT_STATUS_META } from '../utils/constants';
import { formatDate, formatRupiah, getInitials } from '../utils/format';
import Badge from '../components/Badge';
import ConfirmModal from '../components/ConfirmModal';

const STATUS_TABS = [
  { key: 'all', label: 'Semua' },
  { key: 'planning', label: 'Planning' },
  { key: 'on_progress', label: 'On Progress' },
  { key: 'done', label: 'Done' },
];

export default function ProjectsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const canCreateOrEdit = ['admin', 'pm'].includes(user?.role);
  const canDelete = user?.role === 'admin';

  const [projects, setProjects] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProjects = async (status = statusFilter, keyword = search) => {
    setLoading(true);
    try {
      const data = await projectService.getAll({ status, search: keyword });
      setProjects(data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal memuat daftar proyek.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProjects(statusFilter, search);
    }, 180);
    return () => clearTimeout(timer);
  }, [statusFilter, search]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await projectService.remove(deleteTarget.id);
      toast.success(`Proyek "${deleteTarget.name}" berhasil dihapus.`);
      setDeleteTarget(null);
      fetchProjects(statusFilter, search);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal menghapus proyek.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Daftar Proyek</h2>
          <p className="text-sm text-slate-500 mt-1">
            {user?.role === 'admin'
              ? 'Seluruh proyek aktif dan selesai di Nusantara Digital Studio.'
              : user?.role === 'pm'
              ? 'Daftar proyek yang Anda kelola sebagai Project Manager.'
              : 'Proyek yang ditugaskan kepada Anda.'}
          </p>
        </div>

        {canCreateOrEdit && (
          <Link
            to="/projects/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Proyek</span>
          </Link>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama proyek..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <FolderKanban className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-800">Tidak ada proyek ditemukan</p>
          <p className="text-sm text-slate-500 mt-1">
            Coba ubah filter status atau kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((project) => {
            const statusMeta =
              PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.planning;
            const canEditThisProject =
              user?.role === 'admin' || (user?.role === 'pm' && project.pm_id === user?.id);
            const progress = project.task_stats?.progress || 0;

            return (
              <div
                key={project.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/projects/${project.id}`}
                        className="text-base font-bold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-1"
                      >
                        {project.name}
                      </Link>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{project.client?.company_name || '-'}</span>
                      </div>
                    </div>
                    <Badge
                      label={statusMeta.label}
                      className={statusMeta.badgeClass}
                      dotClass={statusMeta.dotClass}
                    />
                  </div>

                  {project.description && (
                    <p className="text-xs text-slate-600 mt-3 line-clamp-2 leading-relaxed">
                      {project.description}
                    </p>
                  )}

                  {/* Meta Info */}
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <Wallet className="w-3.5 h-3.5" />
                        Nilai Kontrak
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatRupiah(project.budget)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <Calendar className="w-3.5 h-3.5" />
                        Deadline
                      </span>
                      <span className="font-medium text-slate-800">
                        {formatDate(project.deadline)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <UsersIcon className="w-3.5 h-3.5" />
                        Project Manager
                      </span>
                      <span className="font-medium text-slate-800">{project.pm?.name || '-'}</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-500 font-medium">Progres Task</span>
                      <span className="font-semibold text-slate-800">
                        {progress}% ({project.task_stats?.done || 0}/{project.task_stats?.total || 0})
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  {/* Team Avatars */}
                  <div className="flex items-center -space-x-2">
                    {(project.members || []).slice(0, 4).map((member) => (
                      <div
                        key={member.id}
                        title={member.name}
                        className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 border-2 border-white text-[10px] font-bold flex items-center justify-center"
                      >
                        {getInitials(member.name)}
                      </div>
                    ))}
                    {(project.members || []).length === 0 && (
                      <span className="text-[11px] text-slate-400">Belum ada tim</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {canEditThisProject && (
                      <Link
                        to={`/projects/${project.id}/edit`}
                        className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        title="Edit proyek"
                      >
                        <Pencil className="w-4 h-4" />
                      </Link>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(project)}
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Hapus proyek"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <Link
                      to={`/projects/${project.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-medium transition-colors"
                    >
                      <span>Task Board</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Proyek"
        message={`Apakah Anda yakin ingin menghapus proyek "${deleteTarget?.name}" beserta seluruh task di dalamnya? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Hapus Proyek"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

