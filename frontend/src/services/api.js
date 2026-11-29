import axios from 'axios';
import { INITIAL_MOCK_DB } from './mockData';

/**
 * Toggle mode mock untuk demo/presentasi 1 hari tanpa backend aktif.
 * Ubah ke `false` ketika Express REST API sudah berjalan.
 */
export const USE_MOCK_DATA = true;

export const TOKEN_STORAGE_KEY = 'devflow_token';
export const USER_STORAGE_KEY = 'devflow_user';
const MOCK_DB_STORAGE_KEY = 'devflow_mock_db_v1';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request interceptor: sisipkan header Authorization: Bearer <token>
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: tangani error 401 dan 403 secara otomatis
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const backendMessage = error?.response?.data?.message;

    if (status === 401) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(
        new CustomEvent('devflow:auth-error', {
          detail: {
            status: 401,
            message: backendMessage || 'Sesi Anda telah berakhir. Silakan login kembali.',
          },
        })
      );
    } else if (status === 403) {
      window.dispatchEvent(
        new CustomEvent('devflow:forbidden', {
          detail: {
            status: 403,
            message: backendMessage || 'Anda tidak memiliki izin untuk melakukan aksi ini.',
          },
        })
      );
    }

    return Promise.reject(error);
  }
);

export function extractErrorMessage(error, fallback = 'Terjadi kesalahan pada server.') {
  if (error?.response?.data?.errors && Array.isArray(error.response.data.errors)) {
    return error.response.data.errors.map((e) => e.msg || e.message).join(', ');
  }
  return error?.response?.data?.message || error?.message || fallback;
}

// ============================================================================
// MOCK DATABASE ENGINE (digunakan saat USE_MOCK_DATA = true)
// ============================================================================

function cloneData(data) {
  return JSON.parse(JSON.stringify(data));
}

function loadMockDb() {
  try {
    const raw = localStorage.getItem(MOCK_DB_STORAGE_KEY);
    if (!raw) {
      const seeded = cloneData(INITIAL_MOCK_DB);
      localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw);
  } catch {
    return cloneData(INITIAL_MOCK_DB);
  }
}

function saveMockDb(db) {
  try {
    localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Abaikan jika storage penuh
  }
}

export function resetMockDb() {
  const seeded = cloneData(INITIAL_MOCK_DB);
  saveMockDb(seeded);
  return seeded;
}

function delay(ms = 120) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createApiError(status, message) {
  const err = new Error(message);
  err.response = {
    status,
    data: { message },
  };
  return err;
}

function getCurrentMockUser(db) {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!token) {
    window.dispatchEvent(
      new CustomEvent('devflow:auth-error', {
        detail: { status: 401, message: 'Token autentikasi tidak ditemukan.' },
      })
    );
    throw createApiError(401, 'Unauthorized: silakan login terlebih dahulu.');
  }
  const rawUser = localStorage.getItem(USER_STORAGE_KEY);
  const parsed = rawUser ? JSON.parse(rawUser) : null;
  const user = db.users.find((u) => u.id === parsed?.id);
  if (!user || !user.is_active) {
    window.dispatchEvent(
      new CustomEvent('devflow:auth-error', {
        detail: { status: 401, message: 'Sesi tidak valid atau akun dinonaktifkan.' },
      })
    );
    throw createApiError(401, 'Sesi tidak valid atau akun dinonaktifkan.');
  }
  return user;
}

function enrichProject(project, db) {
  const client = db.clients.find((c) => c.id === Number(project.client_id)) || null;
  const pm = db.users.find((u) => u.id === Number(project.pm_id)) || null;
  const members = (project.member_ids || [])
    .map((uid) => db.users.find((u) => u.id === Number(uid)))
    .filter(Boolean)
    .map(({ id, name, email, role }) => ({ id, name, email, role }));
  const tasks = db.tasks.filter((t) => t.project_id === project.id);
  const doneCount = tasks.filter((t) => t.status === 'done').length;

  return {
    ...project,
    budget: Number(project.budget),
    client: client
      ? { id: client.id, company_name: client.company_name, contact_name: client.contact_name, status: client.status }
      : null,
    pm: pm ? { id: pm.id, name: pm.name, email: pm.email } : null,
    members,
    task_stats: {
      total: tasks.length,
      done: doneCount,
      progress: tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0,
    },
  };
}

function enrichTask(task, db) {
  const assignee = task.assigned_to
    ? db.users.find((u) => u.id === Number(task.assigned_to))
    : null;
  const project = db.projects.find((p) => p.id === Number(task.project_id));
  return {
    ...task,
    assignee: assignee ? { id: assignee.id, name: assignee.name, email: assignee.email } : null,
    project_name: project ? project.name : '',
  };
}

function getVisibleProjectsForUser(db, user) {
  if (user.role === 'admin') return db.projects;
  if (user.role === 'pm') return db.projects.filter((p) => p.pm_id === user.id);
  return db.projects.filter((p) => (p.member_ids || []).includes(user.id));
}

function nextId(items) {
  return items.length === 0 ? 1 : Math.max(...items.map((item) => item.id)) + 1;
}

// ============================================================================
// MODULAR API SERVICES (Backend & Mock Parity)
// ============================================================================

export const authService = {
  async login({ email, password }) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.post('/auth/login', { email, password });
      return data;
    }

    await delay(180);
    const db = loadMockDb();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const found = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!found || !password || String(password).length < 4) {
      throw createApiError(401, 'Email atau password tidak valid.');
    }

    if (!found.is_active) {
      throw createApiError(403, 'Akun Anda berstatus nonaktif. Hubungi Admin.');
    }

    return {
      token: `mock-jwt-${found.role}-${found.id}-${Date.now()}`,
      user: {
        id: found.id,
        name: found.name,
        email: found.email,
        role: found.role,
      },
    };
  },
};

export const dashboardService = {
  async getSummary() {
    if (!USE_MOCK_DATA) {
      const { data } = await api.get('/dashboard');
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    const visibleProjects = getVisibleProjectsForUser(db, user);
    const visibleProjectIds = new Set(visibleProjects.map((p) => p.id));

    let scopedTasks = [];
    if (user.role === 'admin') {
      scopedTasks = db.tasks;
    } else if (user.role === 'pm') {
      scopedTasks = db.tasks.filter((t) => visibleProjectIds.has(t.project_id));
    } else {
      scopedTasks = db.tasks.filter((t) => t.assigned_to === user.id);
    }

    const activeProjectsCount = visibleProjects.filter((p) => p.status !== 'done').length;
    const completedTasksCount = scopedTasks.filter((t) => t.status === 'done').length;
    const totalContractValue = visibleProjects.reduce((sum, p) => sum + Number(p.budget || 0), 0);

    const projectsByStatus = {
      planning: visibleProjects.filter((p) => p.status === 'planning').length,
      on_progress: visibleProjects.filter((p) => p.status === 'on_progress').length,
      done: visibleProjects.filter((p) => p.status === 'done').length,
    };

    const tasksByStatus = {
      todo: scopedTasks.filter((t) => t.status === 'todo').length,
      in_progress: scopedTasks.filter((t) => t.status === 'in_progress').length,
      done: scopedTasks.filter((t) => t.status === 'done').length,
    };

    const enrichedProjects = visibleProjects
      .map((p) => enrichProject(p, db))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const recentTasks = scopedTasks
      .map((t) => enrichTask(t, db))
      .sort((a, b) => new Date(a.due_date || '9999-12-31') - new Date(b.due_date || '9999-12-31'))
      .slice(0, 6);

    return {
      stats: {
        activeProjectsCount,
        totalProjectsCount: visibleProjects.length,
        completedTasksCount,
        totalTasksCount: scopedTasks.length,
        totalContractValue,
      },
      projectsByStatus,
      tasksByStatus,
      recentProjects: enrichedProjects,
      upcomingTasks: recentTasks,
    };
  },
};

export const clientService = {
  async getAll(search = '') {
    if (!USE_MOCK_DATA) {
      const { data } = await api.get('/clients', { params: search ? { search } : {} });
      return data;
    }

    await delay();
    const db = loadMockDb();
    getCurrentMockUser(db);
    const q = String(search || '').trim().toLowerCase();

    return db.clients
      .filter((c) => !q || c.company_name.toLowerCase().includes(q))
      .map((c) => ({
        ...c,
        project_count: db.projects.filter((p) => p.client_id === c.id).length,
      }))
      .sort((a, b) => b.id - a.id);
  },

  async getById(id) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.get(`/clients/${id}`);
      return data;
    }

    await delay();
    const db = loadMockDb();
    getCurrentMockUser(db);
    const client = db.clients.find((c) => c.id === Number(id));
    if (!client) throw createApiError(404, 'Data klien tidak ditemukan.');
    return client;
  },

  async create(payload) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.post('/clients', payload);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    if (!['admin', 'pm'].includes(user.role)) {
      throw createApiError(403, 'Hanya Admin dan Project Manager yang dapat menambah klien.');
    }

    const newClient = {
      id: nextId(db.clients),
      company_name: payload.company_name.trim(),
      contact_name: payload.contact_name.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      address: (payload.address || '').trim(),
      status: payload.status || 'aktif',
      created_at: new Date().toISOString(),
    };
    db.clients.push(newClient);
    saveMockDb(db);
    return newClient;
  },

  async update(id, payload) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.put(`/clients/${id}`, payload);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    if (!['admin', 'pm'].includes(user.role)) {
      throw createApiError(403, 'Hanya Admin dan Project Manager yang dapat mengubah data klien.');
    }

    const index = db.clients.findIndex((c) => c.id === Number(id));
    if (index === -1) throw createApiError(404, 'Data klien tidak ditemukan.');

    db.clients[index] = {
      ...db.clients[index],
      company_name: payload.company_name.trim(),
      contact_name: payload.contact_name.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      address: (payload.address || '').trim(),
      status: payload.status || db.clients[index].status,
    };
    saveMockDb(db);
    return db.clients[index];
  },

  async remove(id) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.delete(`/clients/${id}`);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    if (!['admin', 'pm'].includes(user.role)) {
      throw createApiError(403, 'Hanya Admin dan Project Manager yang dapat menghapus klien.');
    }

    const client = db.clients.find((c) => c.id === Number(id));
    if (!client) throw createApiError(404, 'Data klien tidak ditemukan.');

    const linkedProjects = db.projects.filter((p) => p.client_id === Number(id));
    if (linkedProjects.length > 0) {
      throw createApiError(
        400,
        `Klien "${client.company_name}" tidak dapat dihapus karena masih memiliki ${linkedProjects.length} proyek terhubung.`
      );
    }

    db.clients = db.clients.filter((c) => c.id !== Number(id));
    saveMockDb(db);
    return { message: 'Klien berhasil dihapus.' };
  },
};

export const projectService = {
  async getAll({ status = 'all', search = '' } = {}) {
    if (!USE_MOCK_DATA) {
      const params = {};
      if (status && status !== 'all') params.status = status;
      if (search) params.search = search;
      const { data } = await api.get('/projects', { params });
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    const q = String(search || '').trim().toLowerCase();

    return getVisibleProjectsForUser(db, user)
      .filter((p) => (status === 'all' || !status ? true : p.status === status))
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .map((p) => enrichProject(p, db))
      .sort((a, b) => b.id - a.id);
  },

  async getById(id) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.get(`/projects/${id}`);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    const project = db.projects.find((p) => p.id === Number(id));
    if (!project) throw createApiError(404, 'Proyek tidak ditemukan.');

    const isAllowed =
      user.role === 'admin' ||
      (user.role === 'pm' && project.pm_id === user.id) ||
      (user.role === 'developer' && (project.member_ids || []).includes(user.id));

    if (!isAllowed) {
      throw createApiError(403, 'Anda tidak memiliki akses ke proyek ini.');
    }

    const enriched = enrichProject(project, db);
    const tasks = db.tasks
      .filter((t) => t.project_id === project.id)
      .map((t) => enrichTask(t, db))
      .sort((a, b) => a.id - b.id);

    return {
      ...enriched,
      tasks,
    };
  },

  async create(payload) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.post('/projects', payload);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    if (!['admin', 'pm'].includes(user.role)) {
      throw createApiError(403, 'Hanya Admin dan Project Manager yang dapat membuat proyek.');
    }

    const pmId = user.role === 'pm' && !payload.pm_id ? user.id : Number(payload.pm_id);

    const newProject = {
      id: nextId(db.projects),
      client_id: Number(payload.client_id),
      pm_id: pmId,
      name: payload.name.trim(),
      description: (payload.description || '').trim(),
      budget: Number(payload.budget || 0),
      start_date: payload.start_date,
      deadline: payload.deadline,
      status: payload.status || 'planning',
      member_ids: Array.isArray(payload.member_ids) ? payload.member_ids.map(Number) : [],
      created_at: new Date().toISOString(),
    };
    db.projects.push(newProject);
    saveMockDb(db);
    return enrichProject(newProject, db);
  },

  async update(id, payload) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.put(`/projects/${id}`, payload);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    const index = db.projects.findIndex((p) => p.id === Number(id));
    if (index === -1) throw createApiError(404, 'Proyek tidak ditemukan.');

    const existing = db.projects[index];
    const canEdit =
      user.role === 'admin' || (user.role === 'pm' && existing.pm_id === user.id);
    if (!canEdit) {
      throw createApiError(403, 'Anda tidak berwenang mengubah proyek ini.');
    }

    db.projects[index] = {
      ...existing,
      client_id: Number(payload.client_id),
      pm_id: Number(payload.pm_id),
      name: payload.name.trim(),
      description: (payload.description || '').trim(),
      budget: Number(payload.budget || 0),
      start_date: payload.start_date,
      deadline: payload.deadline,
      status: payload.status || existing.status,
      member_ids: Array.isArray(payload.member_ids) ? payload.member_ids.map(Number) : [],
    };
    saveMockDb(db);
    return enrichProject(db.projects[index], db);
  },

  async remove(id) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.delete(`/projects/${id}`);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    if (user.role !== 'admin') {
      throw createApiError(403, 'Hanya Admin yang dapat menghapus proyek.');
    }

    const exists = db.projects.some((p) => p.id === Number(id));
    if (!exists) throw createApiError(404, 'Proyek tidak ditemukan.');

    db.projects = db.projects.filter((p) => p.id !== Number(id));
    db.tasks = db.tasks.filter((t) => t.project_id !== Number(id));
    saveMockDb(db);
    return { message: 'Proyek berhasil dihapus.' };
  },

  async getFormOptions() {
    if (!USE_MOCK_DATA) {
      const [clientsRes, usersRes] = await Promise.all([
        api.get('/clients'),
        api.get('/users'),
      ]);
      const users = usersRes.data || [];
      return {
        clients: clientsRes.data || [],
        pms: users.filter((u) => u.role === 'pm' && u.is_active),
        developers: users.filter((u) => u.role === 'developer' && u.is_active),
      };
    }

    await delay(80);
    const db = loadMockDb();
    getCurrentMockUser(db);
    return {
      clients: db.clients,
      pms: db.users
        .filter((u) => u.role === 'pm' && u.is_active)
        .map(({ id, name, email, role }) => ({ id, name, email, role })),
      developers: db.users
        .filter((u) => u.role === 'developer' && u.is_active)
        .map(({ id, name, email, role }) => ({ id, name, email, role })),
    };
  },
};

export const taskService = {
  async getByProject(projectId) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.get(`/projects/${projectId}/tasks`);
      return data;
    }

    await delay();
    const db = loadMockDb();
    getCurrentMockUser(db);
    return db.tasks
      .filter((t) => t.project_id === Number(projectId))
      .map((t) => enrichTask(t, db));
  },

  async create(projectId, payload) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.post(`/projects/${projectId}/tasks`, payload);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    const project = db.projects.find((p) => p.id === Number(projectId));
    if (!project) throw createApiError(404, 'Proyek tidak ditemukan.');

    const canManage =
      user.role === 'admin' || (user.role === 'pm' && project.pm_id === user.id);
    if (!canManage) {
      throw createApiError(403, 'Hanya Admin atau PM proyek yang dapat menambah task.');
    }

    const newTask = {
      id: nextId(db.tasks),
      project_id: Number(projectId),
      assigned_to: payload.assigned_to ? Number(payload.assigned_to) : null,
      title: payload.title.trim(),
      description: (payload.description || '').trim(),
      priority: payload.priority || 'medium',
      status: payload.status || 'todo',
      due_date: payload.due_date || '',
      created_at: new Date().toISOString(),
    };
    db.tasks.push(newTask);
    saveMockDb(db);
    return enrichTask(newTask, db);
  },

  async update(taskId, payload) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.put(`/tasks/${taskId}`, payload);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    const index = db.tasks.findIndex((t) => t.id === Number(taskId));
    if (index === -1) throw createApiError(404, 'Task tidak ditemukan.');

    const task = db.tasks[index];
    const project = db.projects.find((p) => p.id === task.project_id);
    const canManage =
      user.role === 'admin' || (user.role === 'pm' && project?.pm_id === user.id);
    if (!canManage) {
      throw createApiError(403, 'Hanya Admin atau PM proyek yang dapat mengubah detail task.');
    }

    db.tasks[index] = {
      ...task,
      assigned_to: payload.assigned_to ? Number(payload.assigned_to) : null,
      title: payload.title.trim(),
      description: (payload.description || '').trim(),
      priority: payload.priority || task.priority,
      status: payload.status || task.status,
      due_date: payload.due_date || '',
    };
    saveMockDb(db);
    return enrichTask(db.tasks[index], db);
  },

  async updateStatus(taskId, status) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.patch(`/tasks/${taskId}/status`, { status });
      return data;
    }

    await delay(80);
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    const index = db.tasks.findIndex((t) => t.id === Number(taskId));
    if (index === -1) throw createApiError(404, 'Task tidak ditemukan.');

    const task = db.tasks[index];
    const project = db.projects.find((p) => p.id === task.project_id);

    const isAllowed =
      user.role === 'admin' ||
      (user.role === 'pm' && project?.pm_id === user.id) ||
      (user.role === 'developer' && task.assigned_to === user.id);

    if (!isAllowed) {
      throw createApiError(403, 'Anda hanya dapat mengubah status task yang ditugaskan kepada Anda.');
    }

    db.tasks[index] = { ...task, status };
    saveMockDb(db);
    return enrichTask(db.tasks[index], db);
  },

  async remove(taskId) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.delete(`/tasks/${taskId}`);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    const task = db.tasks.find((t) => t.id === Number(taskId));
    if (!task) throw createApiError(404, 'Task tidak ditemukan.');

    const project = db.projects.find((p) => p.id === task.project_id);
    const canManage =
      user.role === 'admin' || (user.role === 'pm' && project?.pm_id === user.id);
    if (!canManage) {
      throw createApiError(403, 'Hanya Admin atau PM proyek yang dapat menghapus task.');
    }

    db.tasks = db.tasks.filter((t) => t.id !== Number(taskId));
    saveMockDb(db);
    return { message: 'Task berhasil dihapus.' };
  },
};

export const userService = {
  async getAll() {
    if (!USE_MOCK_DATA) {
      const { data } = await api.get('/users');
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    if (user.role !== 'admin') {
      throw createApiError(403, 'Hanya Admin yang dapat mengakses manajemen pengguna.');
    }

    return db.users.map((u) => ({ ...u })).sort((a, b) => a.id - b.id);
  },

  async create(payload) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.post('/users', payload);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const user = getCurrentMockUser(db);
    if (user.role !== 'admin') {
      throw createApiError(403, 'Hanya Admin yang dapat menambahkan akun pengguna.');
    }

    const normalizedEmail = payload.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw createApiError(400, 'Email sudah terdaftar pada sistem.');
    }

    const newUser = {
      id: nextId(db.users),
      name: payload.name.trim(),
      email: normalizedEmail,
      role: payload.role || 'developer',
      is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : true,
      created_at: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveMockDb(db);
    return newUser;
  },

  async update(id, payload) {
    if (!USE_MOCK_DATA) {
      const { data } = await api.put(`/users/${id}`, payload);
      return data;
    }

    await delay();
    const db = loadMockDb();
    const currentUser = getCurrentMockUser(db);
    if (currentUser.role !== 'admin') {
      throw createApiError(403, 'Hanya Admin yang dapat mengubah data pengguna.');
    }

    const index = db.users.findIndex((u) => u.id === Number(id));
    if (index === -1) throw createApiError(404, 'Pengguna tidak ditemukan.');

    if (Number(id) === currentUser.id && payload.is_active === false) {
      throw createApiError(400, 'Anda tidak dapat menonaktifkan akun Anda sendiri.');
    }

    db.users[index] = {
      ...db.users[index],
      name: payload.name !== undefined ? payload.name.trim() : db.users[index].name,
      email: payload.email !== undefined ? payload.email.trim().toLowerCase() : db.users[index].email,
      role: payload.role !== undefined ? payload.role : db.users[index].role,
      is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : db.users[index].is_active,
    };
    saveMockDb(db);
    return db.users[index];
  },
};

export default api;

