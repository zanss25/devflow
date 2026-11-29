const prisma = require('../config/prisma');

const dashboardService = {
  getSummary: async (user = {}) => {
    const role = user.role || 'developer';

    if (role === 'admin') {
      // Ringkasan seluruh sistem (FR-15, FR-17)
      const [
        totalProjects,
        activeProjects,
        completedTasks,
        totalTasks,
        totalClients,
        totalUsers,
        budgetAggregate,
      ] = await Promise.all([
        prisma.project.count(),
        prisma.project.count({
          where: { status: { in: ['planning', 'on_progress'] } },
        }),
        prisma.task.count({ where: { status: 'done' } }),
        prisma.task.count(),
        prisma.client.count({ where: { status: 'aktif' } }),
        prisma.user.count({ where: { isActive: true } }),
        prisma.project.aggregate({
          _sum: { budget: true },
        }),
      ]);

      return {
        success: true,
        role: 'admin',
        data: {
          activeProjects,
          totalProjects,
          completedTasks,
          totalTasks,
          totalClients,
          totalUsers,
          totalContractValue: Number(budgetAggregate._sum.budget || 0),
        },
      };
    }

    if (role === 'pm') {
      // Ringkasan proyek yang dikelola PM ini
      const [
        totalProjects,
        activeProjects,
        budgetAggregate,
        pmProjects,
      ] = await Promise.all([
        prisma.project.count({ where: { pmId: user.id } }),
        prisma.project.count({
          where: {
            pmId: user.id,
            status: { in: ['planning', 'on_progress'] },
          },
        }),
        prisma.project.aggregate({
          where: { pmId: user.id },
          _sum: { budget: true },
        }),
        prisma.project.findMany({
          where: { pmId: user.id },
          select: { id: true },
        }),
      ]);

      const projectIds = pmProjects.map((p) => p.id);

      const [completedTasks, totalTasks] = await Promise.all([
        prisma.task.count({
          where: {
            projectId: { in: projectIds },
            status: 'done',
          },
        }),
        prisma.task.count({
          where: {
            projectId: { in: projectIds },
          },
        }),
      ]);

      return {
        success: true,
        role: 'pm',
        data: {
          activeProjects,
          totalProjects,
          completedTasks,
          totalTasks,
          totalContractValue: Number(budgetAggregate._sum.budget || 0),
        },
      };
    }

    // Role: Developer (Ringkasan task miliknya & proyek yang ditugaskan)
    const [
      assignedProjectsCount,
      completedTasks,
      inProgressTasks,
      todoTasks,
      totalTasks,
    ] = await Promise.all([
      prisma.project.count({
        where: {
          members: { some: { userId: user.id } },
          status: { in: ['planning', 'on_progress'] },
        },
      }),
      prisma.task.count({
        where: { assignedTo: user.id, status: 'done' },
      }),
      prisma.task.count({
        where: { assignedTo: user.id, status: 'in_progress' },
      }),
      prisma.task.count({
        where: { assignedTo: user.id, status: 'todo' },
      }),
      prisma.task.count({
        where: { assignedTo: user.id },
      }),
    ]);

    return {
      success: true,
      role: 'developer',
      data: {
        activeProjects: assignedProjectsCount,
        completedTasks,
        inProgressTasks,
        todoTasks,
        totalTasks,
      },
    };
  },

  getCharts: async (user = {}) => {
    const role = user.role || 'developer';

    if (role === 'admin') {
      const [
        planningProjects,
        onProgressProjects,
        doneProjects,
        todoTasks,
        inProgressTasks,
        doneTasks,
      ] = await Promise.all([
        prisma.project.count({ where: { status: 'planning' } }),
        prisma.project.count({ where: { status: 'on_progress' } }),
        prisma.project.count({ where: { status: 'done' } }),
        prisma.task.count({ where: { status: 'todo' } }),
        prisma.task.count({ where: { status: 'in_progress' } }),
        prisma.task.count({ where: { status: 'done' } }),
      ]);

      return {
        success: true,
        role: 'admin',
        data: {
          projectsByStatus: {
            planning: planningProjects,
            on_progress: onProgressProjects,
            done: doneProjects,
          },
          tasksByStatus: {
            todo: todoTasks,
            in_progress: inProgressTasks,
            done: doneTasks,
          },
        },
      };
    }

    if (role === 'pm') {
      const pmProjects = await prisma.project.findMany({
        where: { pmId: user.id },
        select: { id: true, status: true },
      });

      const projectIds = pmProjects.map((p) => p.id);

      const [todoTasks, inProgressTasks, doneTasks] = await Promise.all([
        prisma.task.count({ where: { projectId: { in: projectIds }, status: 'todo' } }),
        prisma.task.count({ where: { projectId: { in: projectIds }, status: 'in_progress' } }),
        prisma.task.count({ where: { projectId: { in: projectIds }, status: 'done' } }),
      ]);

      return {
        success: true,
        role: 'pm',
        data: {
          projectsByStatus: {
            planning: pmProjects.filter((p) => p.status === 'planning').length,
            on_progress: pmProjects.filter((p) => p.status === 'on_progress').length,
            done: pmProjects.filter((p) => p.status === 'done').length,
          },
          tasksByStatus: {
            todo: todoTasks,
            in_progress: inProgressTasks,
            done: doneTasks,
          },
        },
      };
    }

    // Role: Developer
    const [todoTasks, inProgressTasks, doneTasks] = await Promise.all([
      prisma.task.count({ where: { assignedTo: user.id, status: 'todo' } }),
      prisma.task.count({ where: { assignedTo: user.id, status: 'in_progress' } }),
      prisma.task.count({ where: { assignedTo: user.id, status: 'done' } }),
    ]);

    return {
      success: true,
      role: 'developer',
      data: {
        tasksByStatus: {
          todo: todoTasks,
          in_progress: inProgressTasks,
          done: doneTasks,
        },
      },
    };
  },
};

module.exports = dashboardService;
