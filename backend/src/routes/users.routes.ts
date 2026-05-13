import { FastifyPluginAsync } from 'fastify';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { supabase } from '../db/supabase';
import { success, sendError, paginate, logActivity } from '../utils/helpers';
import { authenticate, requireAdmin, AuthenticatedRequest } from '../middleware/auth';

const userSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(8),
  full_name: z.string().min(3),
  phone: z.string().optional(),
  role: z.enum(['super_admin', 'admin', 'editor', 'viewer']),
});

const usersRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', { preHandler: [authenticate, requireAdmin] }, async (request: AuthenticatedRequest, reply) => {
    const query = request.query as any;
    const { page, limit, offset } = paginate(parseInt(query.page) || 1, parseInt(query.limit) || 20);
    let q = supabase.from('users').select('id, username, email, full_name, phone, role, status, avatar_url, last_login_at, created_at', { count: 'exact' });
    if (query.role) q = q.eq('role', query.role);
    if (query.status) q = q.eq('status', query.status);
    if (query.search) q = q.or(`username.ilike.%${query.search}%,email.ilike.%${query.search}%,full_name.ilike.%${query.search}%`);
    q = q.order('created_at', { ascending: false }).range(offset, offset + limit - 1);
    const { data, error: dbError, count } = await q;
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.send(success(data, { page, limit, total: count || 0 }));
  });

  fastify.post('/', { preHandler: [authenticate, requireAdmin] }, async (request: AuthenticatedRequest, reply) => {
    const parse = userSchema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const { password, ...rest } = parse.data;
    const password_hash = await bcrypt.hash(password, 10);
    const { data, error: dbError } = await supabase
      .from('users')
      .insert({ ...rest, password_hash, created_by: request.user!.id, must_change_password: true })
      .select('id, username, email, full_name, role, status')
      .single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'CREATE_USER', 'user', data.id);
    return reply.status(201).send(success(data));
  });

  fastify.put('/:id', { preHandler: [authenticate, requireAdmin] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const updateSchema = userSchema.partial().omit({ password: true }).extend({
      status: z.enum(['active', 'inactive', 'suspended']).optional(),
    });
    const parse = updateSchema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const { data, error: dbError } = await supabase
      .from('users')
      .update(parse.data)
      .eq('id', id)
      .select('id, username, email, full_name, role, status')
      .single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'UPDATE_USER', 'user', id);
    return reply.send(success(data));
  });

  fastify.post('/:id/reset-password', { preHandler: [authenticate, requireAdmin] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const schema = z.object({ new_password: z.string().min(8) });
    const parse = schema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', 'كلمة المرور قصيرة جداً');
    const password_hash = await bcrypt.hash(parse.data.new_password, 10);
    const { error: dbError } = await supabase
      .from('users')
      .update({ password_hash, must_change_password: true, failed_login_attempts: 0, locked_until: null })
      .eq('id', id);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'RESET_USER_PASSWORD', 'user', id);
    return reply.send(success({ message: 'تم إعادة تعيين كلمة المرور بنجاح' }));
  });

  fastify.delete('/:id', { preHandler: [authenticate, requireAdmin] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    if (id === request.user!.id) return sendError(reply, 'CANNOT_DELETE_SELF', 'لا يمكنك حذف حسابك');
    const { error: dbError } = await supabase.from('users').delete().eq('id', id);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'DELETE_USER', 'user', id);
    return reply.send(success({ message: 'تم الحذف' }));
  });

  // Activity log
  fastify.get('/activity-log', { preHandler: [authenticate, requireAdmin] }, async (request: AuthenticatedRequest, reply) => {
    const query = request.query as any;
    const { page, limit, offset } = paginate(parseInt(query.page) || 1, parseInt(query.limit) || 50);
    let q = supabase.from('activity_logs').select('*, users(full_name, username)', { count: 'exact' });
    if (query.user_id) q = q.eq('user_id', query.user_id);
    if (query.action) q = q.eq('action', query.action);
    q = q.order('created_at', { ascending: false }).range(offset, offset + limit - 1);
    const { data, error: dbError, count } = await q;
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.send(success(data, { page, limit, total: count || 0 }));
  });
};

export default usersRoutes;
