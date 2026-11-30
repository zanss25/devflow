import axios from 'axios';

// ─── Constants ────────────────────────────────────────────────────────────────
export const TOKEN_STORAGE_KEY = 'devflow_token';
export const USER_STORAGE_KEY  = 'devflow_user';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ─── Axios instance ───────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global response error handler
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─── Error helper ─────────────────────────────────────────────────────────────
export function extractErrorMessage(err, fallback = 'Terjadi kesalahan') {
  if (err?.response?.data?.errors?.length) {
    return err.response.data.errors.map((e) => e.message).join(', ');
  }
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

// ─── Normalizers (backend camelCase → frontend snake_case) ───────────────────
function normalizeClient(c) {
  if (!c) return c;
  return {
    ...c,
    company_name: c.companyName  ?? c.company_name,
    contact_name: c.contactName  ?? c.contact_name,
  };
}

function normalizeTask(t) {
  if (!t) return t;
  return {
    ...t,
    due_date:    t.dueDate    ?? t.due_date,
    assigned_to: t.assignedTo ?? t.assigned_to,
    project_id:  t.projectId  ?? t.project_id,
  };
}

function normalizeProject(p) {
  if (!p) return p;
  const rawMembers = p.members || [];
  const normalizedMembers = rawMembers.map((m) => {
    if (m.user) {
      return {
        id: m.user.id ?? m.userId ?? m.id,
        name: m.user.name || '',
        email: m.user.email || '',
        role: m.user.role || '',
      };
    }
    return m;
  });

  return {
    ...p,
    pm_id:      p.pmId     ?? p.pm_id,
    client_id:  p.clientId ?? p.client_id,
    start_date: p.startDate ?? p.start_date,
    member_ids: rawMembers.map((m) => m.user?.id ?? m.userId ?? m.id),
    members:    normalizedMembers,
    client:     p.client ? normalizeClient(p.client) : null,
    task_stats: {
      total:    p.totalTasks          ?? 0,
      done:     p.doneTasks           ?? 0,
      progress: p.progressPercentage  ?? 0,
    },
    tasks: (p.tasks || []).map(normalizeTask),
  };
}

function normalizeUser(u) {
  if (!u) return u;
  return { ...u, is_active: u.isActive ?? u.is_active };
}

// ─── Payload denormalizers (frontend snake_case → backend camelCase) ──────────
function denormalizeClient(payload) {
  const { company_name, contact_name, ...rest } = payload;
  return {
    ...rest,
    ...(company_name !== undefined && { companyName: company_name }),
    ...(contact_name !== undefined && { contactName: contact_name }),
  };
}

function denormalizeProject(payload) {
  const { client_id, pm_id, start_date, member_ids, ...rest } = payload;
  return {
    ...rest,
    ...(client_id  !== undefined && { clientId:  client_id }),
    ...(pm_id      !== undefined && { pmId:      pm_id }),
    ...(start_date !== undefined && { startDate: start_date }),
    ...(member_ids !== undefined && { memberIds: member_ids }),
  };
}

function denormalizeTask(payload) {
  const { assigned_to, due_date, project_id, ...rest } = payload;
  return {
    ...rest,
    ...(assigned_to !== undefined && { assignedTo: assigned_to }),
    ...(due_date    !== undefined && { dueDate:    due_date }),
    ...(project_id  !== undefined && { projectId:  project_id }),
  };
}

function denormalizeUser(payload) {
  const { is_active, ...rest } = payload;
  return {
    ...rest,
    ...(is_active !== undefined && { isActive: is_active }),
  };
}

// ─── Auth Service ─────────────────────────────────────────────────────────────
export const authService = {
  async login(credentialsOrEmail, maybePassword) {
    const payload =
      typeof credentialsOrEmail === 'object' && credentialsOrEmail !== null
        ? credentialsOrEmail
        : { email: credentialsOrEmail, password: maybePassword };
    const res = await api.post('/auth/login', payload);
    return res.data; // { success, token, user, role }
  },
};

// ─── Dashboard Service ────────────────────────────────────────────────────────
export const dashboardService = {
  async getSummary() {
    const [summaryRes, chartsRes, projectsRes] = await Promise.all([
      api.get('/dashboard/summary'),
      api.get('/dashboard/charts'),
      api.get('/projects?limit=5&sort=updatedAt&order=desc').catch(() => ({ data: { data: [] } })),
    ]);

    const s = summaryRes.data.data || summaryRes.data;
    const c = chartsRes.data.data  || chartsRes.data;
    const recentProjects = (projectsRes.data.data || []).map(normalizeProject);

    return {
      stats: {
        activeProjectsCount:    s.activeProjects    ?? 0,
        totalProjectsCount:     s.totalProjects     ?? 0,
        completedTasksCount:    s.completedTasks    ?? 0,
        totalTasksCount:        s.totalTasks        ?? 0,
        totalContractValue:     s.totalContractValue ?? 0,
        pendingInvoicesAmount:  s.pendingInvoicesAmount ?? 0,
      },
      projectsByStatus: c.projectsByStatus ?? [],
      tasksByStatus:    c.tasksByStatus    ?? [],
      recentProjects,
      upcomingTasks:    c.upcomingTasks    ?? [],
    };
  },
};

// ─── Client Service ───────────────────────────────────────────────────────────
export const clientService = {
  async getAll(search = '') {
    const params = search ? { search } : {};
    const res = await api.get('/clients', { params });
    return (res.data.data || []).map(normalizeClient);
  },

  async getById(id) {
    const res = await api.get(`/clients/${id}`);
    return normalizeClient(res.data.data);
  },

  async create(payload) {
    const res = await api.post('/clients', denormalizeClient(payload));
    return normalizeClient(res.data.data);
  },

  async update(id, payload) {
    const res = await api.put(`/clients/${id}`, denormalizeClient(payload));
    return normalizeClient(res.data.data);
  },

  async remove(id) {
    const res = await api.delete(`/clients/${id}`);
    return res.data;
  },
};

// ─── Project Service ──────────────────────────────────────────────────────────
export const projectService = {
  async getAll({ status, search } = {}) {
    const params = {};
    if (status) params.status = status;
    if (search)  params.search  = search;
    const res = await api.get('/projects', { params });
    return (res.data.data || []).map(normalizeProject);
  },

  async getById(id) {
    const res = await api.get(`/projects/${id}`);
    return normalizeProject(res.data.data);
  },

  async create(payload) {
    const res = await api.post('/projects', denormalizeProject(payload));
    return normalizeProject(res.data.data);
  },

  async update(id, payload) {
    const res = await api.put(`/projects/${id}`, denormalizeProject(payload));
    return normalizeProject(res.data.data);
  },

  async remove(id) {
    const res = await api.delete(`/projects/${id}`);
    return res.data;
  },

  async getFormOptions() {
    // /users hanya bisa diakses Admin; PM akan dapat 403, tangani gracefully
    const [clientsRes, usersRes] = await Promise.allSettled([
      api.get('/clients'),
      api.get('/users'),
    ]);

    const clients = clientsRes.status === 'fulfilled'
      ? (clientsRes.value.data.data || []).map(normalizeClient)
      : [];

    const allUsers = usersRes.status === 'fulfilled'
      ? (usersRes.value.data.data || []).map(normalizeUser)
      : [];

    const pms         = allUsers.filter((u) => u.role === 'pm' || u.role === 'admin');
    const developers  = allUsers.filter((u) => u.role === 'developer' || u.role === 'dev');

    return { clients, pms, developers, users: allUsers };
  },
};

// ─── Task Service ─────────────────────────────────────────────────────────────
export const taskService = {
  async getByProject(projectId) {
    const res = await api.get(`/tasks/project/${projectId}`);
    return (res.data.data || []).map(normalizeTask);
  },

  async create(projectId, payload) {
    const body = denormalizeTask({ ...payload, project_id: projectId });
    const res = await api.post('/tasks', body);
    return normalizeTask(res.data.data);
  },

  async update(taskId, payload) {
    const res = await api.put(`/tasks/${taskId}`, denormalizeTask(payload));
    return normalizeTask(res.data.data);
  },

  async updateStatus(taskId, status) {
    const res = await api.patch(`/tasks/${taskId}/status`, { status });
    return normalizeTask(res.data.data);
  },

  async remove(taskId) {
    const res = await api.delete(`/tasks/${taskId}`);
    return res.data;
  },
};

// ─── User Service ─────────────────────────────────────────────────────────────
export const userService = {
  async getAll() {
    const res = await api.get('/users');
    return (res.data.data || []).map(normalizeUser);
  },

  async create(payload) {
    const res = await api.post('/users', denormalizeUser(payload));
    return normalizeUser(res.data.data);
  },

  async update(id, payload) {
    const res = await api.put(`/users/${id}`, denormalizeUser(payload));
    return normalizeUser(res.data.data);
  },
};

// ─── Invoice Service ──────────────────────────────────────────────────────────
export const invoiceService = {
  async getAll({ status, search } = {}) {
    const params = {};
    if (status) params.status = status;
    if (search)  params.search  = search;
    const res = await api.get('/invoices', { params });
    return res.data.data || [];
  },

  async getById(id) {
    const res = await api.get(`/invoices/${id}`);
    return res.data.data;
  },

  async create(payload) {
    const res = await api.post('/invoices', payload);
    return res.data.data;
  },

  async update(id, payload) {
    const res = await api.put(`/invoices/${id}`, payload);
    return res.data.data;
  },

  async updateStatus(id, status) {
    const res = await api.patch(`/invoices/${id}/status`, { status });
    return res.data.data;
  },

  async remove(id) {
    const res = await api.delete(`/invoices/${id}`);
    return res.data;
  },
};

export default api;
