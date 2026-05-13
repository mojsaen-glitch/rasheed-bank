import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { supabase } from '../db/supabase';
import { success, sendError, paginate, slugify, logActivity } from '../utils/helpers';
import { authenticate, requireEditor, AuthenticatedRequest } from '../middleware/auth';

const newsSchema = z.object({
  type: z.enum(['news', 'announcement', 'circular', 'press_release']).default('news'),
  title_ar: z.string().min(3),
  title_en: z.string().optional(),
  excerpt_ar: z.string().optional(),
  excerpt_en: z.string().optional(),
  content_ar: z.string().min(10),
  content_en: z.string().optional(),
  featured_image: z.string().optional(),
  gallery: z.array(z.string()).optional(),
  attachments: z.array(z.any()).optional(),
  category_id: z.string().uuid().optional().nullable(),
  tags: z.array(z.string()).optional(),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  is_featured: z.boolean().default(false),
  is_breaking: z.boolean().default(false),
  published_at: z.string().optional(),
  meta_title: z.string().optional(),
  meta_description: z.string().optional(),
});

const newsRoutes: FastifyPluginAsync = async (fastify) => {
  // GET /api/v1/news - List with filters
  fastify.get('/', async (request, reply) => {
    const query = request.query as any;
    const { page, limit, offset } = paginate(parseInt(query.page) || 1, parseInt(query.limit) || 10);

    let queryBuilder = supabase
      .from('news')
      .select('*, categories(id, name_ar, slug)', { count: 'exact' });

    // Public requests only see published
    if (!query.admin) queryBuilder = queryBuilder.eq('status', 'published');

    if (query.type) queryBuilder = queryBuilder.eq('type', query.type);
    if (query.category_id) queryBuilder = queryBuilder.eq('category_id', query.category_id);
    if (query.is_featured === 'true') queryBuilder = queryBuilder.eq('is_featured', true);
    if (query.search) {
      queryBuilder = queryBuilder.or(`title_ar.ilike.%${query.search}%,content_ar.ilike.%${query.search}%`);
    }

    queryBuilder = queryBuilder.order('published_at', { ascending: false, nullsFirst: false });
    queryBuilder = queryBuilder.range(offset, offset + limit - 1);

    const { data, error: dbError, count } = await queryBuilder;
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);

    return reply.send(success(data, { page, limit, total: count || 0, pages: Math.ceil((count || 0) / limit) }));
  });

  // GET /api/v1/news/:slug
  fastify.get('/:slug', async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const { data, error: dbError } = await supabase
      .from('news')
      .select('*, categories(id, name_ar, slug)')
      .eq('slug', slug)
      .single();

    if (dbError || !data) return sendError(reply, 'NOT_FOUND', 'الخبر غير موجود', 404);

    // Increment views
    await supabase.from('news').update({ views_count: (data.views_count || 0) + 1 }).eq('id', data.id);

    return reply.send(success(data));
  });

  // POST /api/v1/news - Create
  fastify.post('/', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const parse = newsSchema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);

    const slug = slugify(parse.data.title_ar) + '-' + Date.now();
    const insertData: any = {
      ...parse.data,
      slug,
      author_id: request.user!.id,
    };

    if (parse.data.status === 'published' && !parse.data.published_at) {
      insertData.published_at = new Date().toISOString();
    }

    const { data, error: dbError } = await supabase.from('news').insert(insertData).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);

    await logActivity(request.user!.id, 'CREATE_NEWS', 'news', data.id, null, data);
    return reply.status(201).send(success(data));
  });

  // PUT /api/v1/news/:id - Update
  fastify.put('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const parse = newsSchema.partial().safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);

    const { data: oldData } = await supabase.from('news').select('*').eq('id', id).single();
    if (!oldData) return sendError(reply, 'NOT_FOUND', 'الخبر غير موجود', 404);

    const updateData: any = { ...parse.data };
    if (parse.data.status === 'published' && !oldData.published_at) {
      updateData.published_at = new Date().toISOString();
    }

    const { data, error: dbError } = await supabase
      .from('news')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);

    await logActivity(request.user!.id, 'UPDATE_NEWS', 'news', id, oldData, data);
    return reply.send(success(data));
  });

  // DELETE /api/v1/news/:id
  fastify.delete('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const { data: oldData } = await supabase.from('news').select('*').eq('id', id).single();
    if (!oldData) return sendError(reply, 'NOT_FOUND', 'الخبر غير موجود', 404);

    const { error: dbError } = await supabase.from('news').delete().eq('id', id);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);

    await logActivity(request.user!.id, 'DELETE_NEWS', 'news', id, oldData);
    return reply.send(success({ message: 'تم الحذف بنجاح' }));
  });
};

export default newsRoutes;
