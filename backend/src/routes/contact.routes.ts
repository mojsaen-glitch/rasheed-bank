import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { supabase } from '../db/supabase';
import { success, sendError, paginate, logActivity } from '../utils/helpers';
import { authenticate, requireAdmin, requireEditor, AuthenticatedRequest } from '../middleware/auth';

const contactSchema = z.object({
  full_name: z.string().min(2),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  subject: z.string().min(3),
  message: z.string().min(10),
});

const contactRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post('/', async (request, reply) => {
    const parse = contactSchema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const { data, error: dbError } = await supabase
      .from('contact_messages')
      .insert({ ...parse.data, ip_address: request.ip })
      .select()
      .single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.status(201).send(success({ message: 'تم استلام رسالتك، سنرد عليك قريباً', id: data.id }));
  });

  fastify.get('/', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const query = request.query as any;
    const { page, limit, offset } = paginate(parseInt(query.page) || 1, parseInt(query.limit) || 20);
    let q = supabase.from('contact_messages').select('*', { count: 'exact' });
    if (query.status) q = q.eq('status', query.status);
    q = q.order('created_at', { ascending: false }).range(offset, offset + limit - 1);
    const { data, error: dbError, count } = await q;
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.send(success(data, { page, limit, total: count || 0 }));
  });

  fastify.patch('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const schema = z.object({
      status: z.enum(['new', 'in_progress', 'resolved', 'closed']).optional(),
      response: z.string().optional(),
    });
    const parse = schema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', 'بيانات غير صحيحة');
    const updateData: any = { ...parse.data };
    if (parse.data.response) updateData.responded_at = new Date().toISOString();
    const { data, error: dbError } = await supabase.from('contact_messages').update(updateData).eq('id', id).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'UPDATE_CONTACT', 'contact', id);
    return reply.send(success(data));
  });
};

export default contactRoutes;
