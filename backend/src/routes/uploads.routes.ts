import { FastifyPluginAsync } from 'fastify';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { success, sendError } from '../utils/helpers';
import { authenticate, requireEditor, AuthenticatedRequest } from '../middleware/auth';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

const uploadsRoutes: FastifyPluginAsync = async (fastify) => {
  // Ensure upload directories
  for (const dir of ['images', 'documents', 'banners', 'news']) {
    await fs.mkdir(path.join(UPLOAD_DIR, dir), { recursive: true }).catch(() => {});
  }

  fastify.post('/', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const data = await request.file();
    if (!data) return sendError(reply, 'NO_FILE', 'لم يتم إرفاق ملف');
    if (!ALLOWED_TYPES.includes(data.mimetype)) return sendError(reply, 'INVALID_TYPE', 'نوع الملف غير مسموح');

    const ext = path.extname(data.filename) || '';
    const filename = crypto.randomBytes(16).toString('hex') + ext;
    const folder = data.mimetype.startsWith('image/') ? 'images' : 'documents';
    const filepath = path.join(UPLOAD_DIR, folder, filename);

    const buffer = await data.toBuffer();
    await fs.writeFile(filepath, buffer);

    return reply.send(success({
      url: `/uploads/${folder}/${filename}`,
      filename,
      size: buffer.length,
      mimetype: data.mimetype,
    }));
  });
};

export default uploadsRoutes;
