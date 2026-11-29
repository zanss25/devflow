const prisma = require('../config/prisma');

const invoiceService = {
  getInvoicesByProject: async (projectId) => {
    const pId = Number(projectId);
    if (isNaN(pId)) {
      const error = new Error('ID proyek tidak valid');
      error.statusCode = 400;
      throw error;
    }

    const invoices = await prisma.invoice.findMany({
      where: { projectId: pId },
      orderBy: { issuedDate: 'desc' },
    });

    return {
      success: true,
      total: invoices.length,
      data: invoices,
    };
  },

  createInvoice: async ({ projectId, invoiceNumber, amount, status, issuedDate }) => {
    if (!projectId || !invoiceNumber || amount === undefined) {
      const error = new Error('ID proyek, nomor invoice, dan nominal tagihan wajib diisi');
      error.statusCode = 400;
      throw error;
    }

    const pId = Number(projectId);
    const project = await prisma.project.findUnique({
      where: { id: pId },
    });

    if (!project) {
      const error = new Error('Proyek tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    const cleanInvoiceNumber = invoiceNumber.trim().toUpperCase();
    const existing = await prisma.invoice.findUnique({
      where: { invoiceNumber: cleanInvoiceNumber },
    });

    if (existing) {
      const error = new Error('Nomor invoice sudah terdaftar sebelumnya');
      error.statusCode = 409;
      throw error;
    }

    const validStatus = ['belum_lunas', 'lunas'];
    const invoiceStatus = status && validStatus.includes(status.toLowerCase())
      ? status.toLowerCase()
      : 'belum_lunas';

    const newInvoice = await prisma.invoice.create({
      data: {
        projectId: pId,
        invoiceNumber: cleanInvoiceNumber,
        amount: Number(amount),
        status: invoiceStatus,
        issuedDate: issuedDate ? new Date(issuedDate) : new Date(),
      },
    });

    return {
      success: true,
      message: 'Invoice berhasil dibuat',
      data: newInvoice,
    };
  },

  updateInvoiceStatus: async (id, status) => {
    const invoiceId = Number(id);
    if (isNaN(invoiceId) || !status) {
      const error = new Error('ID invoice dan status wajib diisi');
      error.statusCode = 400;
      throw error;
    }

    const validStatus = ['belum_lunas', 'lunas'];
    const targetStatus = status.toLowerCase();
    if (!validStatus.includes(targetStatus)) {
      const error = new Error('Status invoice harus "belum_lunas" atau "lunas"');
      error.statusCode = 400;
      throw error;
    }

    const existing = await prisma.invoice.findUnique({
      where: { id: invoiceId },
    });

    if (!existing) {
      const error = new Error('Invoice tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    const updated = await prisma.invoice.update({
      where: { id: invoiceId },
      data: { status: targetStatus },
    });

    return {
      success: true,
      message: `Status invoice berhasil diubah menjadi '${targetStatus}'`,
      data: updated,
    };
  },
};

module.exports = invoiceService;
