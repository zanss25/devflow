import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Building2,
  Mail,
  Phone,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { clientService, extractErrorMessage } from '../services/api';
import { CLIENT_STATUS_META } from '../utils/constants';
import Badge from '../components/Badge';
import ConfirmModal from '../components/ConfirmModal';

export default function ClientsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const canManage = ['admin', 'pm'].includes(user?.role);

  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [warningBanner, setWarningBanner] = useState('');

  const fetchClients = async (keyword = '') => {
    setLoading(true);
    try {
      const data = await clientService.getAll(keyword);
      setClients(data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gagal memuat data klien.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClients(search);
    }, 180);
    return () => clearTimeout(timer);
  }, [search]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setWarningBanner('');
    try {
      await clientService.remove(deleteTarget.id);
      toast.success(`Klien "${deleteTarget.company_name}" berhasil dihapus.`);
      setDeleteTarget(null);
      fetchClients(search);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Gagal menghapus klien.');
      setWarningBanner(msg);
      toast.warning(msg);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Daftar Klien</h2>
          <p className="text-sm text-slate-500 mt-1">
            {canManage
              ? 'Kelola data perusahaan klien dan kontak utama.'
              : 'Daftar perusahaan klien Nusantara Digital Studio (mode lihat).'}
          </p>
        </div>
        {canManage && (
          <Link
            to="/clients/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Klien</span>
          </Link>
        )}
      </div>

      {/* Warning Banner FR-07 */}
      {warningBanner && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Tidak Dapat Menghapus Klien</p>
              <p className="text-sm text-amber-800 mt-0.5">{warningBanner}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWarningBanner('')}
            className="p-1 rounded-lg text-amber-700 hover:bg-amber-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama perusahaan klien..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-5">Perusahaan</th>
                <th className="py-3.5 px-5">Kontak Utama</th>
                <th className="py-3.5 px-5">Email &amp; Telepon</th>
                <th className="py-3.5 px-5">Proyek</th>
                <th className="py-3.5 px-5">Status</th>
                {canManage && <th className="py-3.5 px-5 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="py-12 text-center text-slate-400">
                    Memuat data klien...
                  </td>
                </tr>
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="py-12 text-center text-slate-500">
                    <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-medium">Tidak ada klien ditemukan</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Coba ubah kata kunci pencarian atau tambah klien baru.
                    </p>
                  </td>
                </tr>
              ) : (
                clients.map((client) => {
                  const statusMeta =
                    CLIENT_STATUS_META[client.status] || CLIENT_STATUS_META.aktif;
                  return (
                    <tr key={client.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5">
                        <p className="font-semibold text-slate-900">{client.company_name}</p>
                        {client.address && (
                          <p className="text-xs text-slate-500 mt-0.5 max-w-xs truncate">
                            {client.address}
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-5 font-medium text-slate-800">
                        {client.contact_name}
                      </td>
                      <td className="py-4 px-5">
                        <div className="space-y-1 text-xs text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            <span>{client.email}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{client.phone}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                          {client._count.projects ?? 0} proyek
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        <Badge
                          label={statusMeta.label}
                          className={statusMeta.badgeClass}
                          dotClass={statusMeta.dotClass}
                        />
                      </td>
                      {canManage && (
                        <td className="py-4 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/clients/${client.id}/edit`}
                              className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                              title="Edit klien"
                            >
                              <Pencil className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(client)}
                              className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Hapus klien"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Data Klien"
        message={`Apakah Anda yakin ingin menghapus klien "${deleteTarget?.company_name}"? Klien yang masih memiliki proyek terhubung tidak dapat dihapus.`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

