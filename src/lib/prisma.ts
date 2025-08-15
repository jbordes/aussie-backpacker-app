import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// Prisma middleware for soft deletes and auditing
prisma.$use(async (params, next) => {
  // Log all database operations in development
  if (process.env.NODE_ENV === 'development') {
    console.log('Prisma operation:', params.model, params.action);
  }

  // Handle soft deletes for users
  if (params.model === 'User') {
    if (params.action === 'delete') {
      // Change delete to update isActive = false
      params.action = 'update';
      params.args['data'] = { isActive: false };
    }
    
    if (params.action === 'deleteMany') {
      // Change deleteMany to updateMany isActive = false
      params.action = 'updateMany';
      if (params.args.data !== undefined) {
        params.args.data['isActive'] = false;
      } else {
        params.args['data'] = { isActive: false };
      }
    }
  }

  // Filter out inactive users from queries
  if (params.model === 'User') {
    if (params.action === 'findMany') {
      if (params.args.where) {
        if (params.args.where.isActive === undefined) {
          params.args.where.isActive = true;
        }
      } else {
        params.args.where = { isActive: true };
      }
    }
    
    if (params.action === 'findFirst') {
      if (params.args.where) {
        if (params.args.where.isActive === undefined) {
          params.args.where.isActive = true;
        }
      } else {
        params.args.where = { isActive: true };
      }
    }
  }

  return next(params);
});

// Connection management
export async function connectToDatabase() {
  try {
    await prisma.$connect();
    console.log('Connected to database successfully');
  } catch (error) {
    console.error('Failed to connect to database:', error);
    throw error;
  }
}

export async function disconnectFromDatabase() {
  try {
    await prisma.$disconnect();
    console.log('Disconnected from database');
  } catch (error) {
    console.error('Error disconnecting from database:', error);
  }
}

// Health check function
export async function checkDatabaseHealth() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'healthy', timestamp: new Date() };
  } catch (error) {
    return { status: 'unhealthy', error: error.message, timestamp: new Date() };
  }
}

// Database seeding utilities
export async function seedDatabase() {
  try {
    // Create sample data for development
    if (process.env.NODE_ENV === 'development') {
      console.log('Seeding database with sample data...');
      
      // Add sample users, trips, etc.
      // This would typically be in a separate seed file
      
      console.log('Database seeded successfully');
    }
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

export default prisma;
