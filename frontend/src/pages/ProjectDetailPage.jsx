import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { projectService, taskService, extractErrorMessage } from '../services/api';
import {
  PROJECT_STATUS_META,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
} from '../utils/constants';
import { formatDate, formatRupiah, getInitials, isOverdue } from '../utils/format';
import Badge from '../components/Badge';
import TaskModal from '../components/TaskModal';
import ConfirmModal from '../components/ConfirmModal';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [savingTask, setSavingTask] = useState(false);

  const [deleteTaskTarget, setDeleteTaskTarget] = useState(null);
  const [deletingTask, setDeletingTask] = useState(false);
  const [movingTaskId, setMovingTaskId] = useState(null);

  const fetchProjectDetail = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await projectService.getById(id);
      setProject(data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal memuat detail proyek.'));
      navigate('/projects', { replace: true });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-44 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-96 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!project) return null;

  const canManageTasks =
    user?.role === 'admin' || (user?.role === 'pm' && project.pm_id === user?.id);

  const tasks = project.tasks || [];
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.status === 'done').length;
  const progressPercent = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const projectStatusMeta =
    PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.planning;

  const handleOpenCreateTask = () => {
    setEditingTask(null);
    setTaskModalOpen(true);
  };

  const handleOpenEditTask = (task) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const handleSubmitTask = async (payload) => {
    setSavingTask(true);
    try {
      if (editingTask) {
        await taskService.update(editingTask.id, payload);
        toast.success('Task berhasil diperbarui.');
      } else {
        await taskService.create(project.id, payload);
        toast.success('Task baru berhasil ditambahkan.');
      }
      setTaskModalOpen(false);
      setEditingTask(null);
      await fetchProjectDetail(true);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal menyimpan task.'));
    } finally {
      setSavingTask(false);
    }
  };

  const handleMoveStatus = async (task, newStatus) => {
    setMovingTaskId(task.id);
    try {
      await taskService.updateStatus(task.id, newStatus);
      const label = TASK_STATUS_META[newStatus]?.label || newStatus;
      toast.success(`Task "${task.title}" dipindahkan ke ${label}.`);
      await fetchProjectDetail(true);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal memindahkan status task.'));
    } finally {
      setMovingTaskId(null);
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTaskTarget) return;
    setDeletingTask(true);
    try {
      await taskService.remove(deleteTaskTarget.id);
      toast.success(`Task "${deleteTaskTarget.title}" berhasil dihapus.`);
      setDeleteTaskTarget(null);
      await fetchProjectDetail(true);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal menghapus task.'));
    } finally {
      setDeletingTask(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Proyek</span>
        </Link>

        <div className="flex items-center gap-2.5">
          {canManageTasks && (
            <>
              <Link
                to={`/projects/${project.id}/edit`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Proyek</span>
              </Link>
              <button
                type="button"
                onClick={handleOpenCreateTask}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Task</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Project Info Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{project.name}</h2>
              <Badge
                label={projectStatusMeta.label}
                className={projectStatusMeta.badgeClass}
                dotClass={projectStatusMeta.dotClass}
              />
            </div>
            {project.description && (
              <p className="text-sm text-slate-600 leading-relaxed">{project.description}</p>
            )}
          </div>

          {/* Progress Summary Box (FR-11) */}
          <div className="lg:w-72 shrink-0 bg-slate-50 rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
              <span>Progres Penyelesaian</span>
              <span className="text-indigo-700">{progressPercent}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-2">
              <span className="font-semibold text-slate-800">{doneTasks}</span> dari{' '}
              <span className="font-semibold text-slate-800">{totalTasks}</span> task berstatus Done
            </p>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Klien</p>
              <p className="text-sm font-semibold text-slate-900 truncate">
                {project.client?.company_name || '-'}
              </p>
              <p className="text-xs text-slate-500 truncate">{project.client?.contact_name}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Project Manager</p>
              <p className="text-sm font-semibold text-slate-900 truncate">
                {project.pm?.name || '-'}
              </p>
              <p className="text-xs text-slate-500 truncate">{project.pm?.email}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Nilai Kontrak</p>
              <p className="text-sm font-semibold text-slate-900">
                {formatRupiah(project.budget)}
              </p>
              <p className="text-xs text-slate-500">
                Mulai {formatDate(project.start_date)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Deadline &amp; Tim</p>
              <p className="text-sm font-semibold text-slate-900">{formatDate(project.deadline)}</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {(project.members || []).map((m) => (
                  <span
                    key={m.id || m.userId}
                    className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                  >
                    {(m.name || m.user?.name || 'Anggota').split(' ')[0]}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3-Column Task Board (FR-13 & FR-14, without drag-and-drop) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold text-slate-900">Task Board</h3>
          <p className="text-xs text-slate-500">
            Gunakan tombol pindah status pada kartu untuk memperbarui progres task
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {TASK_STATUS_ORDER.map((statusKey, columnIndex) => {
            const colMeta = TASK_STATUS_META[statusKey];
            const columnTasks = tasks.filter((t) => t.status === statusKey);
            const prevStatus = columnIndex > 0 ? TASK_STATUS_ORDER[columnIndex - 1] : null;
            const nextStatus =
              columnIndex < TASK_STATUS_ORDER.length - 1
                ? TASK_STATUS_ORDER[columnIndex + 1]
                : null;

            return (
              <div
                key={statusKey}
                className="bg-slate-100/80 rounded-2xl border border-slate-200/90 flex flex-col min-h-[360px]"
              >
                {/* Column Header */}
                <div
                  className={`px-4 py-3.5 rounded-t-2xl border-b flex items-center justify-between ${colMeta.headerClass}`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${colMeta.dotClass}`} />
                    <h4 className="text-sm font-bold">{colMeta.label}</h4>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-white/80 text-xs font-bold text-slate-700 border border-slate-200/70">
                    {columnTasks.length}
                  </span>
                </div>

                {/* Column Cards */}
                <div className="p-3.5 space-y-3 flex-1">
                  {columnTasks.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-xl bg-white/40">
                      Belum ada task di kolom {colMeta.label}
                    </div>
                  ) : (
                    columnTasks.map((task) => {
                      const priorityMeta =
                        TASK_PRIORITY_META[task.priority] || TASK_PRIORITY_META.medium;
                      const canMoveThisTask =
                        canManageTasks ||
                        (user?.role === 'developer' && task.assigned_to === user?.id);
                      const overdue = isOverdue(task.due_date, task.status);
                      const isMoving = movingTaskId === task.id;

                      return (
                        <div
                          key={task.id}
                          className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:border-indigo-200 transition-colors space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <Badge
                              label={priorityMeta.label}
                              className={priorityMeta.badgeClass}
                            />
                            {canManageTasks && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditTask(task)}
                                  className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                                  title="Edit task"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTaskTarget(task)}
                                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                  title="Hapus task"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          <div>
                            <h5 className="text-sm font-semibold text-slate-900 leading-snug">
                              {task.title}
                            </h5>
                            {task.description && (
                              <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                                {task.description}
                              </p>
                            )}
                          </div>

                          {/* Assignee & Due Date */}
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                                {getInitials(task.assignee?.name || '?')}
                              </div>
                              <span className="text-slate-700 font-medium truncate">
                                {task.assignee?.name || 'Belum ditugaskan'}
                              </span>
                            </div>

                            {task.due_date && (
                              <span
                                className={`inline-flex items-center gap-1 shrink-0 font-medium ${
                                  overdue ? 'text-rose-600' : 'text-slate-500'
                                }`}
                              >
                                <Calendar className="w-3 h-3" />
                                {formatDate(task.due_date)}
                              </span>
                            )}
                          </div>

                          {/* Status Movement Buttons */}
                          {canMoveThisTask ? (
                            <div className="flex items-center justify-between gap-2 pt-1">
                              {prevStatus ? (
                                <button
                                  type="button"
                                  disabled={isMoving}
                                  onClick={() => handleMoveStatus(task, prevStatus)}
                                  className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors disabled:opacity-50"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                  <span>{TASK_STATUS_META[prevStatus].label}</span>
                                </button>
                              ) : (
                                <div className="flex-1" />
                              )}

                              {nextStatus ? (
                                <button
                                  type="button"
                                  disabled={isMoving}
                                  onClick={() => handleMoveStatus(task, nextStatus)}
                                  className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-semibold transition-colors disabled:opacity-50"
                                >
                                  <span>{TASK_STATUS_META[nextStatus].label}</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <div className="flex-1" />
                              )}
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-400 italic pt-1">
                              Ditugaskan ke developer lain
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modals */}
      <TaskModal
        isOpen={taskModalOpen}
        initialTask={editingTask}
        members={project.members || []}
        loading={savingTask}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSubmitTask}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTaskTarget)}
        title="Hapus Task"
        message={`Apakah Anda yakin ingin menghapus task "${deleteTaskTarget?.title}"?`}
        confirmLabel="Ya, Hapus"
        loading={deletingTask}
        onConfirm={handleDeleteTask}
        onCancel={() => setDeleteTaskTarget(null)}
      />
    </div>
  );
}

