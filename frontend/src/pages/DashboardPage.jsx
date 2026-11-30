import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  FolderKanban,
  CheckCircle2,
  Wallet,
  ArrowRight,
  Clock,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dashboardService, extractErrorMessage } from '../services/api';
import { formatDate, formatRupiah } from '../utils/format';
import {
  PROJECT_STATUS_META,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
} from '../utils/constants';
import Badge from '../components/Badge';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchDashboard = async () => {
      setLoading(true);
      try {
        const res = await dashboardService.getSummary();
        if (active) setData(res);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Gagal memuat ringkasan dashboard.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchDashboard();
    return () => {
      active = false;
    };
  }, []);

  const scopeDescription =
    user?.role === 'admin'
      ? 'Ringkasan seluruh proyek, task, dan nilai kontrak Rangkai Digital Nusantara.'
      : user?.role === 'pm'
      ? 'Ringkasan proyek yang Anda kelola beserta progres tim.'
      : 'Ringkasan proyek yang ditugaskan dan status task milik Anda.';

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 bg-slate-200 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          <div className="h-80 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  const stats = data?.stats || {
    activeProjectsCount: 0,
    totalProjectsCount: 0,
    completedTasksCount: 0,
    totalTasksCount: 0,
    totalContractValue: 0,
  };

  const projectsByStatus = data?.projectsByStatus || {
    planning: 0,
    on_progress: 0,
    done: 0,
  };

  const tasksByStatus = data?.tasksByStatus || {
    todo: 0,
    in_progress: 0,
    done: 0,
  };

  const projectBarData = {
    labels: ['Planning', 'On Progress', 'Done'],
    datasets: [
      {
        label: 'Jumlah Proyek',
        data: [
          projectsByStatus.planning,
          projectsByStatus.on_progress,
          projectsByStatus.done,
        ],
        backgroundColor: [
          PROJECT_STATUS_META.planning.chartColor,
          PROJECT_STATUS_META.on_progress.chartColor,
          PROJECT_STATUS_META.done.chartColor,
        ],
        borderRadius: 8,
        barThickness: 42,
      },
    ],
  };

  const projectBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0f172a',
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { stepSize: 1, precision: 0, color: '#64748b' },
        grid: { color: '#f1f5f9' },
      },
      x: {
        ticks: { color: '#334155', font: { weight: '500' } },
        grid: { display: false },
      },
    },
  };

  const taskDoughnutData = {
    labels: ['To Do', 'In Progress', 'Done'],
    datasets: [
      {
        data: [tasksByStatus.todo, tasksByStatus.in_progress, tasksByStatus.done],
        backgroundColor: [
          TASK_STATUS_META.todo.chartColor,
          TASK_STATUS_META.in_progress.chartColor,
          TASK_STATUS_META.done.chartColor,
        ],
        borderWidth: 2,
        borderColor: '#ffffff',
        hoverOffset: 6,
      },
    ],
  };

  const taskDoughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '64%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          padding: 18,
          color: '#334155',
          font: { size: 12, weight: '500' },
        },
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Dashboard</h2>
          <p className="text-sm text-slate-500 mt-1">{scopeDescription}</p>
        </div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition-colors self-start sm:self-auto"
        >
          <span>Lihat Semua Proyek</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">Jumlah Proyek Aktif</p>
            <p className="text-3xl font-bold text-slate-900 mt-2">{stats.activeProjectsCount}</p>
            <p className="text-xs text-slate-500 mt-1.5">
              Dari total {stats.totalProjectsCount} proyek dalam ruang lingkup Anda
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <FolderKanban className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">Jumlah Task Selesai</p>
            <p className="text-3xl font-bold text-slate-900 mt-2">{stats.completedTasksCount}</p>
            <p className="text-xs text-slate-500 mt-1.5">
              Dari total {stats.totalTasksCount} task ({stats.totalTasksCount > 0
                ? Math.round((stats.completedTasksCount / stats.totalTasksCount) * 100)
                : 0}
              % selesai)
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">Total Nilai Kontrak</p>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              {formatRupiah(stats.totalContractValue)}
            </p>
            <p className="text-xs text-slate-500 mt-1.5">
              Akumulasi budget proyek pada ruang lingkup Anda
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Proyek per Status</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribusi status Planning, On Progress, dan Done
            </p>
          </div>
          <div className="h-64">
            <Bar data={projectBarData} options={projectBarOptions} />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Task per Status</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {user?.role === 'developer'
                ? 'Proporsi status task yang ditugaskan kepada Anda'
                : 'Proporsi status To Do, In Progress, dan Done'}
            </p>
          </div>
          <div className="h-64 flex items-center justify-center">
            {stats.totalTasksCount === 0 ? (
              <p className="text-sm text-slate-400">Belum ada data task untuk ditampilkan.</p>
            ) : (
              <Doughnut data={taskDoughnutData} options={taskDoughnutOptions} />
            )}
          </div>
        </div>
      </div>

      {/* Bottom Overview Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Projects List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Ringkasan Proyek</h3>
            <Link
              to="/projects"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Kelola Proyek
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.recentProjects || []).length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">Belum ada proyek.</p>
            ) : (
              data.recentProjects.map((project) => {
                const statusMeta = PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.planning;
                return (
                  <Link
                    key={project.id}
                    to={`/projects/${project.id}`}
                    className="block px-6 py-4 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {project.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {project.client?.company_name || '-'} · PM: {project.pm?.name || '-'}
                        </p>
                      </div>
                      <Badge
                        label={statusMeta.label}
                        className={statusMeta.badgeClass}
                        dotClass={statusMeta.dotClass}
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-4 text-xs text-slate-500">
                      <div className="flex-1 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-indigo-600 h-full rounded-full transition-all"
                          style={{ width: `${project.task_stats?.progress || 0}%` }}
                        />
                      </div>
                      <span className="font-medium text-slate-700 shrink-0">
                        {project.task_stats?.done || 0}/{project.task_stats?.total || 0} task
                      </span>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {/* Upcoming Tasks */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              {user?.role === 'developer' ? 'Task Anda' : 'Daftar Task Terbaru'}
            </h3>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Berdasarkan due date
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.upcomingTasks || []).length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">Belum ada task.</p>
            ) : (
              data.upcomingTasks.map((task) => {
                const statusMeta = TASK_STATUS_META[task.status] || TASK_STATUS_META.todo;
                const priorityMeta = TASK_PRIORITY_META[task.priority] || TASK_PRIORITY_META.medium;
                return (
                  <Link
                    key={task.id}
                    to={`/projects/${task.project_id}`}
                    className="block px-6 py-3.5 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{task.title}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                          <span>{task.project_name}</span>
                          <span>·</span>
                          <span>{task.assignee?.name || 'Belum ditugaskan'}</span>
                          {task.due_date && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {formatDate(task.due_date)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge label={priorityMeta.label} className={priorityMeta.badgeClass} />
                        <Badge label={statusMeta.label} className={statusMeta.badgeClass} />
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

