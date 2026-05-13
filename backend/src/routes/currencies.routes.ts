import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { supabase } from '../db/supabase';
import { success, sendError, logActivity } from '../utils/helpers';
import { authenticate, requireEditor, AuthenticatedRequest } from '../middleware/auth';

const currencySchema = z.object({
  code: z.string().min(2).max(10),
  name_ar: z.string().min(2),
  name_en: z.string().optional(),
  symbol: z.string().optional(),
  flag_url: z.string().optional(),
  buy_rate: z.number().positive(),
  sell_rate: z.number().positive(),
  is_active: z.boolean().default(true),
  display_order: z.number().default(0),
});

const currenciesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async (request, reply) => {
    const query = request.query as any;
    let q = supabase.from('currencies').select('*');
    if (!query.admin) q = q.eq('is_active', true);
    q = q.order('display_order').order('code');
    const { data, error: dbError } = await q;
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.send(success(data));
  });

  fastify.get('/:code/history', async (request, reply) => {
    const { code } = request.params as { code: string };
    const { data: currency } = await supabase.from('currencies').select('id').eq('code', code).single();
    if (!currency) return sendError(reply, 'NOT_FOUND', 'العملة غير موجودة', 404);
    const { data, error: dbError } = await supabase
      .from('currency_history')
      .select('*')
      .eq('currency_id', currency.id)
      .order('recorded_at', { ascending: false })
      .limit(30);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.send(success(data));
  });

  fastify.post('/', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const parse = currencySchema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);
    const { data, error: dbError } = await supabase.from('currencies').insert(parse.data).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'CREATE_CURRENCY', 'currency', data.id, null, data);
    return reply.status(201).send(success(data));
  });

  fastify.put('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const parse = currencySchema.partial().safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', parse.error.errors[0].message);

    const { data: old } = await supabase.from('currencies').select('*').eq('id', id).single();
    const { data, error: dbError } = await supabase.from('currencies').update(parse.data).eq('id', id).select().single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);

    // Save history
    if (parse.data.buy_rate || parse.data.sell_rate) {
      await supabase.from('currency_history').insert({
        currency_id: id,
        buy_rate: data.buy_rate,
        sell_rate: data.sell_rate,
        updated_by: request.user!.id,
      });
    }

    await logActivity(request.user!.id, 'UPDATE_CURRENCY', 'currency', id, old, data);
    return reply.send(success(data));
  });

  fastify.delete('/:id', { preHandler: [authenticate, requireEditor] }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const { error: dbError } = await supabase.from('currencies').delete().eq('id', id);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'DELETE_CURRENCY', 'currency', id);
    return reply.send(success({ message: 'تم الحذف بنجاح' }));
  });

  // Currency converter
  fastify.post('/convert', async (request, reply) => {
    const schema = z.object({
      from: z.string(),
      to: z.string(),
      amount: z.number().positive(),
    });
    const parse = schema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', 'بيانات غير صحيحة');

    const { from, to, amount } = parse.data;
    if (from === to) return reply.send(success({ from, to, amount, result: amount }));

    let result = amount;
    if (from === 'IQD') {
      const { data: target } = await supabase.from('currencies').select('sell_rate').eq('code', to).single();
      if (!target) return sendError(reply, 'NOT_FOUND', 'العملة غير موجودة', 404);
      result = amount / target.sell_rate;
    } else if (to === 'IQD') {
      const { data: source } = await supabase.from('currencies').select('buy_rate').eq('code', from).single();
      if (!source) return sendError(reply, 'NOT_FOUND', 'العملة غير موجودة', 404);
      result = amount * source.buy_rate;
    } else {
      const { data: src } = await supabase.from('currencies').select('buy_rate').eq('code', from).single();
      const { data: tgt } = await supabase.from('currencies').select('sell_rate').eq('code', to).single();
      if (!src || !tgt) return sendError(reply, 'NOT_FOUND', 'العملة غير موجودة', 404);
      const inIQD = amount * src.buy_rate;
      result = inIQD / tgt.sell_rate;
    }

    return reply.send(success({ from, to, amount, result: Math.round(result * 100) / 100 }));
  });
};

export default currenciesRoutes;
