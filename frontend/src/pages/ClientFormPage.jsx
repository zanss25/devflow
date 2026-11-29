import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { clientService, extractErrorMessage } from '../services/api';

export default function ClientFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    company_name: '',
    contact_name: '',
    email: '',
    phone: '',
    address: '',
    status: 'aktif',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    const fetchClient = async () => {
      setLoading(true);
      try {
        const data = await clientService.getById(id);
        setForm({
          company_name: data.company_name || '',
          contact_name: data.contact_name || '',
          email: data.email || '',
          phone: data.phone || '',
          address: data.address || '',
          status: data.status || 'aktif',
        });
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Data klien tidak ditemukan.'));
        navigate('/clients', { replace: true });
      } finally {
        setLoading(false);
      }
    };
    fetchClient();
  }, [id, isEdit]);

  const validate = () => {
    const next = {};
    if (!form.company_name.trim()) next.company_name = 'Nama perusahaan wajib diisi.';
    if (!form.contact_name.trim()) next.contact_name = 'Nama kontak utama wajib diisi.';
    if (!form.email.trim()) {
      next.email = 'Email kontak wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Format email tidak valid.';
    }
    if (!form.phone.trim()) next.phone = 'Nomor telepon wajib diisi.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (isEdit) {
        await clientService.update(id, form);
        toast.success('Data klien berhasil diperbarui.');
      } else {
        await clientService.create(form);
        toast.success('Klien baru berhasil ditambahkan.');
      }
      navigate('/clients');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal menyimpan data klien.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 animate-pulse h-96" />
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link
          to="/clients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Klien</span>
        </Link>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          {isEdit ? 'Ubah Data Klien' : 'Tambah Klien Baru'}
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Lengkapi informasi perusahaan klien untuk kebutuhan kontrak proyek.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5"
        noValidate
      >
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Nama Perusahaan <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={form.company_name}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, company_name: e.target.value }));
              if (errors.company_name) setErrors((prev) => ({ ...prev, company_name: '' }));
            }}
            placeholder="Contoh: PT Maju Retail"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
          {errors.company_name && (
            <p className="mt-1 text-xs text-rose-600">{errors.company_name}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Nama Kontak Utama <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.contact_name}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, contact_name: e.target.value }));
                if (errors.contact_name) setErrors((prev) => ({ ...prev, contact_name: '' }));
              }}
              placeholder="Contoh: Budi Santoso"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
            {errors.contact_name && (
              <p className="mt-1 text-xs text-rose-600">{errors.contact_name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Status Klien</label>
            <select
              value={form.status}
              onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            >
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Email <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, email: e.target.value }));
                if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
              }}
              placeholder="kontak@perusahaan.co.id"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Telepon <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, phone: e.target.value }));
                if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
              }}
              placeholder="0812-3456-7890"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
            {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Alamat</label>
          <textarea
            rows={3}
            value={form.address}
            onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
            placeholder="Alamat lengkap kantor klien (opsional)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <Link
            to="/clients"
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
            <span>{saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Klien'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

