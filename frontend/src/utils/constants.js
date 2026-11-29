export const ROLE_META = {
  admin: {
    label: 'Admin',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-600',
  },
  pm: {
    label: 'Project Manager',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-600',
  },
  developer: {
    label: 'Developer',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
};

export const CLIENT_STATUS_META = {
  aktif: {
    label: 'Aktif',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  nonaktif: {
    label: 'Nonaktif',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
  },
};

export const PROJECT_STATUS_META = {
  planning: {
    label: 'Planning',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    chartColor: '#f59e0b',
  },
  on_progress: {
    label: 'On Progress',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-600',
    chartColor: '#4f46e5',
  },
  done: {
    label: 'Done',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
    chartColor: '#10b981',
  },
};

export const TASK_STATUS_META = {
  todo: {
    label: 'To Do',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    headerClass: 'bg-slate-100/90 border-slate-200 text-slate-700',
    dotClass: 'bg-slate-500',
    chartColor: '#64748b',
  },
  in_progress: {
    label: 'In Progress',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    headerClass: 'bg-indigo-50/90 border-indigo-200 text-indigo-800',
    dotClass: 'bg-indigo-600',
    chartColor: '#6366f1',
  },
  done: {
    label: 'Done',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    headerClass: 'bg-emerald-50/90 border-emerald-200 text-emerald-800',
    dotClass: 'bg-emerald-600',
    chartColor: '#10b981',
  },
};

export const TASK_STATUS_ORDER = ['todo', 'in_progress', 'done'];

export const TASK_PRIORITY_META = {
  low: {
    label: 'Low',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  medium: {
    label: 'Medium',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  high: {
    label: 'High',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
};

