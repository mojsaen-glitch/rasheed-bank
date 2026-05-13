import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { supabase } from '../db/supabase';
import { success, sendError, logActivity } from '../utils/helpers';
import { authenticate, requireEditor, AuthenticatedRequest } from '../middleware/auth';

const branchSchema = z.object({
  branch_code: z.string().min(2),
  name_ar: z.string().min(2),
  name_en: z.string().optional(),
  governorate: z.string(),
  city: z.string().optional(),
  district: z.string().optional(),
  address_ar: z.string(),
  address_en: z.string().optional(),
  phone: z.string().optional(),
  phone2: z.string().optional(),
  fax: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  manager_name: z.string().optional(),
  working_hours: z.string().optional(),
  services: z.array(z.string()).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  has_atm: z.boolean().default(false),
  has_currency_exchange: z.boolean().default(false),
  is_main_branch: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

const branchesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async (request, reply) => {
    const query = request.query as any;
    let q = supabase.from('branches').select('*');
    if (!query.admin) q = q.eq('is_active', true);
    if (query.governorate) q = q.eq('governorate', query.governorate);
    if (query.has_atm === 'true') q = q.eq('has_atm', true);
    q = q.order('is_main_branch', { ascending: false }).order('governorate').order('name_ar');
    const { data, error: dbError } = await q;
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.send(success(data));
  });

  fastify.get('/governorates', async (request, reply) => {
    const { data, error: dbError } = await supabase.from('branches').select('governorate').eq('is_active', true);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    const unique = Array.from(new Set((data || []).map((b: any) => b.governorate))).sort();
    return reply.send(success(unique));
  });

  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const { data, error: dbError } = await supabase.from('branches').select('*').eq('id', id).single();
    if (dbError || !data) return sendError(reply, 'NOT_FOUND', 'الفرع غير موجود', 404);
    return reply.send(success(data));
  });

  fastify.post('/', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const parse = branchSchema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const { data, error: dbError } = await supabase.from('branches').insert(parse.data).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'CREATE_BRANCH', 'branch', data.id, null, data);
    return reply.status(201).send(success(data));
  });

  fastify.put('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const parse = branchSchema.partial().safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const { data, error: dbError } = await supabase.from('branches').update(parse.data).eq('id', id).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'UPDATE_BRANCH', 'branch', id, null, data);
    return reply.send(success(data));
  });

  fastify.delete('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const { error: dbError } = await supabase.from('branches').delete().eq('id', id);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'DELETE_BRANCH', 'branch', id);
    return reply.send(success({ message: 'تم الحذف بنجاح' }));
  });
};

export default branchesRoutes;
