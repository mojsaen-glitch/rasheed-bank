import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { supabase } from '../db/supabase';
import { success, sendError, logActivity } from '../utils/helpers';
import { authenticate, requireEditor, AuthenticatedRequest } from '../middleware/auth';

const bannerSchema = z.object({
  title_ar: z.string().min(2),
  title_en: z.string().optional(),
  subtitle_ar: z.string().optional(),
  subtitle_en: z.string().optional(),
  image_url: z.string(),
  mobile_image_url: z.string().optional(),
  link_url: z.string().optional(),
  button_text_ar: z.string().optional(),
  button_text_en: z.string().optional(),
  position: z.enum(['hero_slider', 'top_banner', 'middle_banner', 'sidebar', 'popup']),
  display_order: z.number().default(0),
  is_active: z.boolean().default(true),
  starts_at: z.string().optional().nullable(),
  ends_at: z.string().optional().nullable(),
});

const bannersRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async (request, reply) => {
    const query = request.query as any;
    let q = supabase.from('banners').select('*');
    if (!query.admin) {
      q = q.eq('is_active', true);
      const now = new Date().toISOString();
      q = q.or(`starts_at.is.null,starts_at.lte.${now}`);
      q = q.or(`ends_at.is.null,ends_at.gte.${now}`);
    }
    if (query.position) q = q.eq('position', query.position);
    q = q.order('display_order');
    const { data, error: dbError } = await q;
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.send(success(data));
  });

  fastify.post('/', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const parse = bannerSchema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const { data, error: dbError } = await supabase.from('banners').insert(parse.data).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'CREATE_BANNER', 'banner', data.id);
    return reply.status(201).send(success(data));
  });

  fastify.put('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const parse = bannerSchema.partial().safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const { data, error: dbError } = await supabase.from('banners').update(parse.data).eq('id', id).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'UPDATE_BANNER', 'banner', id);
    return reply.send(success(data));
  });

  fastify.delete('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const { error: dbError } = await supabase.from('banners').delete().eq('id', id);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'DELETE_BANNER', 'banner', id);
    return reply.send(success({ message: 'تم الحذف' }));
  });
};

export default bannersRoutes;
