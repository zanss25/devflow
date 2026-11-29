import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { projectService, extractErrorMessage } from '../services/api';
import { toInputDate } from '../utils/format';

export default function ProjectFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [options, setOptions] = useState({ clients: [], pms: [], developers: [] });
  const [form, setForm] = useState({
    name: '',
    description: '',
    client_id: '',
    pm_id: user?.role === 'pm' ? String(user.id) : '',
    member_ids: [],
    budget: '',
    start_date: '',
    deadline: '',
    status: 'planning',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const opts = await projectService.getFormOptions();
        setOptions(opts);

        if (isEdit) {
          const project = await projectService.getById(id);
          setForm({
            name: project.name || '',
            description: project.description || '',
            client_id: project.client_id ? String(project.client_id) : '',
            pm_id: project.pm_id ? String(project.pm_id) : '',
            member_ids: (project.member_ids || []).map(Number),
            budget: project.budget !== undefined ? String(project.budget) : '',
            start_date: toInputDate(project.start_date),
            deadline: toInputDate(project.deadline),
            status: project.status || 'planning',
          });
        } else {
          setForm((prev) => ({
            ...prev,
            client_id: opts.clients[0]?.id ? String(opts.clients[0].id) : '',
            pm_id:
              user?.role === 'pm'
                ? String(user.id)
                : opts.pms[0]?.id
                ? String(opts.pms[0].id)
                : '',
          }));
        }
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Gagal memuat data form proyek.'));
        navigate('/projects', { replace: true });
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id, isEdit]);

  const toggleDeveloper = (devId) => {
    const numId = Number(devId);
    setForm((prev) => {
      const exists = prev.member_ids.includes(numId);
      return {
        ...prev,
        member_ids: exists
          ? prev.member_ids.filter((m) => m !== numId)
          : [...prev.member_ids, numId],
      };
    });
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Nama proyek wajib diisi.';
    if (!form.client_id) next.client_id = 'Pilih klien pemilik proyek.';
    if (!form.pm_id) next.pm_id = 'Pilih Project Manager.';
    if (form.budget === '' || Number(form.budget) < 0) {
      next.budget = 'Nilai kontrak (budget) harus berupa angka positif.';
    }
    if (!form.start_date) next.start_date = 'Tanggal mulai wajib diisi.';
    if (!form.deadline) next.deadline = 'Deadline wajib diisi.';
    if (form.start_date && form.deadline && form.deadline < form.start_date) {
      next.deadline = 'Deadline tidak boleh lebih awal dari tanggal mulai.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        client_id: Number(form.client_id),
        pm_id: Number(form.pm_id),
        budget: Number(form.budget),
      };

      if (isEdit) {
        await projectService.update(id, payload);
        toast.success('Data proyek berhasil diperbarui.');
        navigate(`/projects/${id}`);
      } else {
        const created = await projectService.create(payload);
        toast.success('Proyek baru berhasil dibuat.');
        navigate(`/projects/${created.id}`);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal menyimpan proyek.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 animate-pulse h-[500px]" />
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Proyek</span>
        </Link>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          {isEdit ? 'Ubah Proyek' : 'Tambah Proyek Baru'}
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Tetapkan klien, Project Manager, anggota tim developer, anggaran, dan tenggat waktu.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5"
        noValidate
      >
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Nama Proyek <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, name: e.target.value }));
              if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
            }}
            placeholder="Contoh: Aplikasi Kasir Web"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
          {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Deskripsi Proyek
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Ringkasan ruang lingkup dan tujuan proyek..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Klien <span className="text-rose-500">*</span>
            </label>
            <select
              value={form.client_id}
              onChange={(e) => setForm((prev) => ({ ...prev, client_id: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            >
              <option value="">-- Pilih Klien --</option>
              {options.clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.company_name} {client.status === 'nonaktif' ? '(Nonaktif)' : ''}
                </option>
              ))}
            </select>
            {errors.client_id && <p className="mt-1 text-xs text-rose-600">{errors.client_id}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Project Manager (PM) <span className="text-rose-500">*</span>
            </label>
            <select
              value={form.pm_id}
              disabled={user?.role === 'pm'}
              onChange={(e) => setForm((prev) => ({ ...prev, pm_id: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            >
              <option value="">-- Pilih PM --</option>
              {options.pms.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.name}
                </option>
              ))}
            </select>
            {errors.pm_id && <p className="mt-1 text-xs text-rose-600">{errors.pm_id}</p>}
          </div>
        </div>

        {/* Multi-select Developers */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Anggota Tim (Developer)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {options.developers.map((dev) => {
              const selected = form.member_ids.includes(dev.id);
              return (
                <button
                  key={dev.id}
                  type="button"
                  onClick={() => toggleDeveloper(dev.id)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left text-sm transition-all ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900 font-medium shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-xs font-semibold">{dev.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{dev.email}</p>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                      selected
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Dipilih: {form.member_ids.length} developer
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Nilai Kontrak / Budget (Rp) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              step="500000"
              value={form.budget}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, budget: e.target.value }));
                if (errors.budget) setErrors((prev) => ({ ...prev, budget: '' }));
              }}
              placeholder="45000000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
            {errors.budget && <p className="mt-1 text-xs text-rose-600">{errors.budget}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Status Proyek</label>
            <select
              value={form.status}
              onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            >
              <option value="planning">Planning</option>
              <option value="on_progress">On Progress</option>
              <option value="done">Done</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Tanggal Mulai <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={form.start_date}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, start_date: e.target.value }));
                if (errors.start_date) setErrors((prev) => ({ ...prev, start_date: '' }));
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
            {errors.start_date && (
              <p className="mt-1 text-xs text-rose-600">{errors.start_date}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Deadline <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, deadline: e.target.value }));
                if (errors.deadline) setErrors((prev) => ({ ...prev, deadline: '' }));
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
            {errors.deadline && <p className="mt-1 text-xs text-rose-600">{errors.deadline}</p>}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <Link
            to="/projects"
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-colors"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Proyek'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

