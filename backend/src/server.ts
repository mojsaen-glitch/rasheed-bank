import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import path from 'path';

// Routes
import authRoutes from './routes/auth.routes';
import newsRoutes from './routes/news.routes';
import servicesRoutes from './routes/services.routes';
import branchesRoutes from './routes/branches.routes';
import currenciesRoutes from './routes/currencies.routes';
import requestsRoutes from './routes/requests.routes';
import faqsRoutes from './routes/faqs.routes';
import bannersRoutes from './routes/banners.routes';
import pagesRoutes from './routes/pages.routes';
import contactRoutes from './routes/contact.routes';
import settingsRoutes from './routes/settings.routes';
import usersRoutes from './routes/users.routes';
import statsRoutes from './routes/stats.routes';
import uploadsRoutes from './routes/uploads.routes';
import publicRoutes from './routes/public.routes';

const fastify = Fastify({
  logger: {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss',
        ignore: 'pid,hostname',
      },
    },
  },
  trustProxy: true,
  bodyLimit: 10 * 1024 * 1024, // 10MB
});

async function start() {
  try {
    // Security
    await fastify.register(helmet, {
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    });

    // CORS
    const allowedOrigins = (process.env.ALLOWED_ORIGINS || '*').split(',');
    await fastify.register(cors, {
      origin: allowedOrigins.includes('*') ? true : allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    });

    // Rate Limiting
    await fastify.register(rateLimit, {
      max: 100,
      timeWindow: '1 minute',
      cache: 10000,
    });

    // JWT
    await fastify.register(jwt, {
      secret: process.env.JWT_SECRET || 'change_me_in_production',
      sign: { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
    });

    // Multipart (uploads)
    await fastify.register(multipart, {
      limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'),
      },
    });

    // Static files
    await fastify.register(fastifyStatic, {
      root: path.join(process.cwd(), 'uploads'),
      prefix: '/uploads/',
      decorateReply: false,
    });

    // Health check
    fastify.get('/', async () => ({
      status: 'ok',
      service: 'Rasheed Bank API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    }));

    fastify.get('/health', async () => ({ status: 'healthy' }));

    // API Routes
    await fastify.register(publicRoutes, { prefix: '/api/v1/public' });
    await fastify.register(authRoutes, { prefix: '/api/v1/auth' });
    await fastify.register(newsRoutes, { prefix: '/api/v1/news' });
    await fastify.register(servicesRoutes, { prefix: '/api/v1/services' });
    await fastify.register(branchesRoutes, { prefix: '/api/v1/branches' });
    await fastify.register(currenciesRoutes, { prefix: '/api/v1/currencies' });
    await fastify.register(requestsRoutes, { prefix: '/api/v1/requests' });
    await fastify.register(faqsRoutes, { prefix: '/api/v1/faqs' });
    await fastify.register(bannersRoutes, { prefix: '/api/v1/banners' });
    await fastify.register(pagesRoutes, { prefix: '/api/v1/pages' });
    await fastify.register(contactRoutes, { prefix: '/api/v1/contact' });
    await fastify.register(settingsRoutes, { prefix: '/api/v1/settings' });
    await fastify.register(usersRoutes, { prefix: '/api/v1/users' });
    await fastify.register(statsRoutes, { prefix: '/api/v1/stats' });
    await fastify.register(uploadsRoutes, { prefix: '/api/v1/uploads' });

    // Error handler
    fastify.setErrorHandler((error, request, reply) => {
      request.log.error(error);
      const statusCode = error.statusCode || 500;
      reply.status(statusCode).send({
        success: false,
        error: {
          code: error.code || 'INTERNAL_ERROR',
          message: error.message || 'حدث خطأ غير متوقع',
          statusCode,
        },
      });
    });

    // 404
    fastify.setNotFoundHandler((request, reply) => {
      reply.status(404).send({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'المسار المطلوب غير موجود',
          path: request.url,
        },
      });
    });

    const port = parseInt(process.env.PORT || '3000');
    const host = process.env.HOST || '0.0.0.0';

    await fastify.listen({ port, host });
    fastify.log.info(`🚀 Rasheed Bank API running on http://${host}:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
