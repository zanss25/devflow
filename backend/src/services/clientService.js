const prisma = require('../config/prisma');

const clientService = {
  getAllClients: async ({ search, status } = {}) => {
    const where = {};

    if (search && search.trim() !== '') {
      where.OR = [
        { companyName: { contains: search.trim(), mode: 'insensitive' } },
        { contactName: { contains: search.trim(), mode: 'insensitive' } },
        { email: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }

    if (status && ['aktif', 'nonaktif'].includes(status.toLowerCase())) {
      where.status = status.toLowerCase();
    }

    const clients = await prisma.client.findMany({
      where,
      include: {
        _count: {
          select: { projects: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      total: clients.length,
      data: clients,
    };
  },

  getClientById: async (id) => {
    const clientId = Number(id);
    if (isNaN(clientId)) {
      const error = new Error('ID klien tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const client = await prisma.client.findUnique({
      where: { id: clientId },
      include: {
        projects: {
          select: {
            id: true,
            name: true,
            budget: true,
            status: true,
            startDate: true,
            deadline: true,
            pm: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!client) {
      const error = new Error('Data klien tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    return {
      success: true,
      data: client,
    };
  },

  createClient: async ({ companyName, contactName, email, phone, address, status }) => {
    if (!companyName || !contactName || !email || !phone) {
      const error = new Error('Nama perusahaan, kontak person, email, dan telepon wajib diisi');
      error.statusCode = 400;
      throw error;
    }

    const validStatus = ['aktif', 'nonaktif'];
    const clientStatus = status && validStatus.includes(status.toLowerCase())
      ? status.toLowerCase()
      : 'aktif';

    const newClient = await prisma.client.create({
      data: {
        companyName: companyName.trim(),
        contactName: contactName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        address: address ? address.trim() : null,
        status: clientStatus,
      },
    });

    return {
      success: true,
      message: 'Klien baru berhasil ditambahkan',
      data: newClient,
    };
  },

  updateClient: async (id, { companyName, contactName, email, phone, address, status }) => {
    const clientId = Number(id);
    if (isNaN(clientId)) {
      const error = new Error('ID klien tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const existingClient = await prisma.client.findUnique({
      where: { id: clientId },
    });

    if (!existingClient) {
      const error = new Error('Data klien tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    const updateData = {};
    if (companyName) updateData.companyName = companyName.trim();
    if (contactName) updateData.contactName = contactName.trim();
    if (email) updateData.email = email.trim().toLowerCase();
    if (phone) updateData.phone = phone.trim();
    if (address !== undefined) updateData.address = address ? address.trim() : null;

    if (status) {
      const validStatus = ['aktif', 'nonaktif'];
      if (!validStatus.includes(status.toLowerCase())) {
        const error = new Error('Status klien harus "aktif" atau "nonaktif"');
        error.statusCode = 400;
        throw error;
      }
      updateData.status = status.toLowerCase();
    }

    const updatedClient = await prisma.client.update({
      where: { id: clientId },
      data: updateData,
    });

    return {
      success: true,
      message: 'Data klien berhasil diperbarui',
      data: updatedClient,
    };
  },

  deleteClient: async (id) => {
    const clientId = Number(id);
    if (isNaN(clientId)) {
      const error = new Error('ID klien tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const existingClient = await prisma.client.findUnique({
      where: { id: clientId },
    });

    if (!existingClient) {
      const error = new Error('Data klien tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    // FR-07: Klien yang masih memiliki proyek tidak dapat dihapus; sistem menampilkan peringatan.
    const projectCount = await prisma.project.count({
      where: { clientId },
    });

    if (projectCount > 0) {
      const error = new Error(
        `Klien tidak dapat dihapus karena masih memiliki ${projectCount} proyek aktif terkait`
      );
      error.statusCode = 400;
      throw error;
    }

    await prisma.client.delete({
      where: { id: clientId },
    });

    return {
      success: true,
      message: 'Klien berhasil dihapus',
    };
  },
};

module.exports = clientService;
