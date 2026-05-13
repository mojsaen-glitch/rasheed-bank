import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { supabase } from '../db/supabase';
import { success, sendError, paginate, logActivity } from '../utils/helpers';
import { authenticate, requireEditor, AuthenticatedRequest } from '../middleware/auth';

const requestSchema = z.object({
  type: z.enum(['loan', 'account_opening', 'card', 'complaint', 'inquiry', 'other']),
  service_id: z.string().uuid().optional().nullable(),
  full_name: z.string().min(3),
  national_id: z.string().optional(),
  phone: z.string().min(10),
  email: z.string().email().optional().or(z.literal('')),
  governorate: z.string().optional(),
  address: z.string().optional(),
  date_of_birth: z.string().optional(),
  request_details: z.record(z.any()).optional(),
  attachments: z.array(z.any()).optional(),
  notes: z.string().optional(),
});

const requestsRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /api/v1/requests - Submit (public)
  fastify.post('/', async (request, reply) => {
    const parse = requestSchema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);

    const { data, error: dbError } = await supabase
      .from('requests')
      .insert({
        ...parse.data,
        ip_address: request.ip,
        user_agent: request.headers['user-agent'],
      })
      .select()
      .single();

    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.status(201).send(success({
      request_number: data.request_number,
      message: 'تم استلام طلبك بنجاح، احتفظ برقم الطلب لمتابعته',
    }));
  });

  // GET /api/v1/requests/track/:number - Track public
  fastify.get('/track/:number', async (request, reply) => {
    const { number } = request.params as { number: string };
    const { data, error: dbError } = await supabase
      .from('requests')
      .select('request_number, type, status, submitted_at, reviewed_at, completed_at, full_name')
      .eq('request_number', number)
      .single();
    if (dbError || !data) return sendError(reply, 'NOT_FOUND', 'رقم الطلب غير موجود', 404);
    return reply.send(success(data));
  });

  // GET /api/v1/requests - List (admin)
  fastify.get('/', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const query = request.query as any;
    const { page, limit, offset } = paginate(parseInt(query.page) || 1, parseInt(query.limit) || 20);

    let q = supabase.from('requests').select('*, services(name_ar), users:assigned_to(full_name)', { count: 'exact' });

    if (query.status) q = q.eq('status', query.status);
    if (query.type) q = q.eq('type', query.type);
    if (query.search) q = q.or(`request_number.ilike.%${query.search}%,full_name.ilike.%${query.search}%,phone.ilike.%${query.search}%`);

    q = q.order('submitted_at', { ascending: false }).range(offset, offset + limit - 1);
    const { data, error: dbError, count } = await q;
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);

    return reply.send(success(data, { page, limit, total: count || 0, pages: Math.ceil((count || 0) / limit) }));
  });

  // GET /api/v1/requests/:id - Details (admin)
  fastify.get('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const { data, error: dbError } = await supabase
      .from('requests')
      .select('*, services(name_ar), users:assigned_to(full_name)')
      .eq('id', id)
      .single();
    if (dbError || !data) return sendError(reply, 'NOT_FOUND', 'الطلب غير موجود', 404);
    return reply.send(success(data));
  });

  // PATCH /api/v1/requests/:id - Update status (admin)
  fastify.patch('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const updateSchema = z.object({
      status: z.enum(['pending', 'in_review', 'approved', 'rejected', 'completed', 'cancelled']).optional(),
      assigned_to: z.string().uuid().optional().nullable(),
      admin_notes: z.string().optional(),
      rejection_reason: z.string().optional(),
    });
    const parse = updateSchema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);

    const updateData: any = { ...parse.data };
    if (parse.data.status === 'in_review' || parse.data.status === 'approved' || parse.data.status === 'rejected') {
      updateData.reviewed_at = new Date().toISOString();
    }
    if (parse.data.status === 'completed') {
      updateData.completed_at = new Date().toISOString();
    }

    const { data, error: dbError } = await supabase.from('requests').update(updateData).eq('id', id).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);

    await logActivity(request.user!.id, 'UPDATE_REQUEST', 'request', id, null, data);
    return reply.send(success(data));
  });
};

export default requestsRoutes;
