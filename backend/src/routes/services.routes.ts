import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { supabase } from '../db/supabase';
import { success, sendError, slugify, logActivity } from '../utils/helpers';
import { authenticate, requireEditor, AuthenticatedRequest } from '../middleware/auth';

const serviceSchema = z.object({
  type: z.enum(['loan', 'account', 'card', 'transfer', 'investment', 'other']),
  name_ar: z.string().min(2),
  name_en: z.string().optional(),
  short_description_ar: z.string().optional(),
  description_ar: z.string(),
  description_en: z.string().optional(),
  features: z.array(z.string()).optional(),
  requirements: z.array(z.string()).optional(),
  benefits: z.array(z.string()).optional(),
  min_amount: z.number().optional().nullable(),
  max_amount: z.number().optional().nullable(),
  interest_rate: z.number().optional().nullable(),
  max_duration_months: z.number().optional().nullable(),
  interest_type: z.string().optional(),
  icon: z.string().optional(),
  image: z.string().optional(),
  display_order: z.number().default(0),
  is_active: z.boolean().default(true),
  is_featured: z.boolean().default(false),
});

const servicesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async (request, reply) => {
    const query = request.query as any;
    let q = supabase.from('services').select('*');
    if (!query.admin) q = q.eq('is_active', true);
    if (query.type) q = q.eq('type', query.type);
    if (query.is_featured === 'true') q = q.eq('is_featured', true);
    q = q.order('display_order').order('name_ar');
    const { data, error: dbError } = await q;
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.send(success(data));
  });

  fastify.get('/:slug', async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const { data, error: dbError } = await supabase.from('services').select('*').eq('slug', slug).single();
    if (dbError || !data) return sendError(reply, 'NOT_FOUND', 'الخدمة غير موجودة', 404);
    return reply.send(success(data));
  });

  fastify.post('/', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const parse = serviceSchema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const slug = slugify(parse.data.name_ar) + '-' + Date.now();
    const { data, error: dbError } = await supabase.from('services').insert({ ...parse.data, slug }).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'CREATE_SERVICE', 'service', data.id, null, data);
    return reply.status(201).send(success(data));
  });

  fastify.put('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const parse = serviceSchema.partial().safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const { data, error: dbError } = await supabase.from('services').update(parse.data).eq('id', id).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'UPDATE_SERVICE', 'service', id, null, data);
    return reply.send(success(data));
  });

  fastify.delete('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const { error: dbError } = await supabase.from('services').delete().eq('id', id);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'DELETE_SERVICE', 'service', id);
    return reply.send(success({ message: 'تم الحذف بنجاح' }));
  });

  // Loan calculator endpoint
  fastify.post('/calculate-loan', async (request, reply) => {
    const schema = z.object({
      amount: z.number().positive(),
      duration_months: z.number().positive(),
      interest_rate: z.number().positive(),
      interest_type: z.enum(['fixed', 'decreasing']).default('decreasing'),
    });
    const parse = schema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const { amount, duration_months, interest_rate, interest_type } = parse.data;
    const monthlyRate = interest_rate / 100 / 12;
    let monthly: number, total: number, interest: number;
    if (interest_type === 'fixed') {
      const totalInterest = amount * (interest_rate / 100) * (duration_months / 12);
      total = amount + totalInterest;
      monthly = total / duration_months;
      interest = totalInterest;
    } else {
      monthly = (amount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -duration_months));
      total = monthly * duration_months;
      interest = total - amount;
    }
    return reply.send(success({
      amount, duration_months, interest_rate, interest_type,
      monthly_payment: Math.round(monthly),
      total_payment: Math.round(total),
      total_interest: Math.round(interest),
    }));
  });
};

export default servicesRoutes;
