import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { supabase } from '../db/supabase';
import { success, sendError, slugify, logActivity } from '../utils/helpers';
import { authenticate, requireEditor, AuthenticatedRequest } from '../middleware/auth';

const pageSchema = z.object({
  title_ar: z.string().min(3),
  title_en: z.string().optional(),
  content_ar: z.string(),
  content_en: z.string().optional(),
  meta_title: z.string().optional(),
  meta_description: z.string().optional(),
  is_published: z.boolean().default(true),
  show_in_menu: z.boolean().default(false),
  menu_order: z.number().default(0),
});

const pagesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async (request, reply) => {
    const query = request.query as any;
    let q = supabase.from('pages').select('*');
    if (!query.admin) q = q.eq('is_published', true);
    if (query.in_menu === 'true') q = q.eq('show_in_menu', true);
    q = q.order('menu_order');
    const { data, error: dbError } = await q;
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.send(success(data));
  });

  fastify.get('/:slug', async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const { data, error: dbError } = await supabase.from('pages').select('*').eq('slug', slug).single();
    if (dbError || !data) return sendError(reply, 'NOT_FOUND', 'الصفحة غير موجودة', 404);
    return reply.send(success(data));
  });

  fastify.post('/', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const parse = pageSchema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const slug = slugify(parse.data.title_ar) + '-' + Date.now();
    const { data, error: dbError } = await supabase.from('pages').insert({ ...parse.data, slug, updated_by: request.user!.id }).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'CREATE_PAGE', 'page', data.id);
    return reply.status(201).send(success(data));
  });

  fastify.put('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const parse = pageSchema.partial().safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const { data, error: dbError } = await supabase.from('pages').update({ ...parse.data, updated_by: request.user!.id }).eq('id', id).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'UPDATE_PAGE', 'page', id);
    return reply.send(success(data));
  });

  fastify.delete('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const { error: dbError } = await supabase.from('pages').delete().eq('id', id);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'DELETE_PAGE', 'page', id);
    return reply.send(success({ message: 'تم الحذف' }));
  });
};

export default pagesRoutes;
