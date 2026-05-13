import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { supabase } from '../db/supabase';
import { success, sendError, logActivity } from '../utils/helpers';
import { authenticate, requireAdmin, AuthenticatedRequest } from '../middleware/auth';

const settingsRoutes: FastifyPluginAsync = async (fastify) => {
  // Public settings (no auth)
  fastify.get('/public', async (request, reply) => {
    const { data, error: dbError } = await supabase.from('settings').select('setting_key, setting_value, setting_type, category').eq('is_public', true);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    const grouped: Record<string, any> = {};
    (data || []).forEach((s: any) => {
      grouped[s.setting_key] = s.setting_value;
    });
    return reply.send(success(grouped));
  });

  // All settings (admin)
  fastify.get('/', { preHandler: [authenticate, requireAdmin] }, async (request, reply) => {
    const { data, error: dbError } = await supabase.from('settings').select('*').order('category').order('setting_key');
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    return reply.send(success(data));
  });

  // Update setting
  fastify.put('/:key', { preHandler: [authenticate, requireAdmin] }, async (request: AuthenticatedRequest, reply) => {
    const { key } = request.params as { key: string };
    const schema = z.object({ setting_value: z.string() });
    const parse = schema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', 'بيانات غير صحيحة');
    const { data, error: dbError } = await supabase
      .from('settings')
      .update({ setting_value: parse.data.setting_value, updated_by: request.user!.id })
      .eq('setting_key', key)
      .select()
      .single();
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    await logActivity(request.user!.id, 'UPDATE_SETTING', 'setting', data.id);
    return reply.send(success(data));
  });

  // Bulk update
  fastify.post('/bulk-update', { preHandler: [authenticate, requireAdmin] }, async (request: AuthenticatedRequest, reply) => {
    const schema = z.object({ settings: z.record(z.string()) });
    const parse = schema.safeParse(request.body);
    if (!parse.success) return sendError(reply, 'VALIDATION_ERROR', 'بيانات غير صحيحة');
    for (const [key, value] of Object.entries(parse.data.settings)) {
      await supabase.from('settings').update({ setting_value: value, updated_by: request.user!.id }).eq('setting_key', key);
    }
    await logActivity(request.user!.id, 'BULK_UPDATE_SETTINGS', 'settings');
    return reply.send(success({ message: 'تم تحديث الإعدادات بنجاح' }));
  });
};

export default settingsRoutes;
