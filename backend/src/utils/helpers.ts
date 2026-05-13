import { FastifyReply } from 'fastify';
import { supabase } from '../db/supabase';

export const success = <T>(data: T, meta?: Record<string, any>) => ({
  success: true,
  data,
  ...(meta && { meta }),
});

export const error = (code: string, message: string, statusCode = 400) => ({
  success: false,
  error: { code, message, statusCode },
});

export const sendError = (
  reply: FastifyReply,
  code: string,
  message: string,
  statusCode = 400
) => {
  return reply.status(statusCode).send(error(code, message, statusCode));
};

export const slugify = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-\u0600-\u06FF]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

export async function logActivity(
  userId: string | null,
  action: string,
  entityType?: string,
  entityId?: string,
  oldValues?: any,
  newValues?: any,
  ip?: string,
  userAgent?: string
) {
  try {
    await supabase.from('activity_logs').insert({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      old_values: oldValues,
      new_values: newValues,
      ip_address: ip,
      user_agent: userAgent,
    });
  } catch (err) {
    console.error('Failed to log activity:', err);
  }
}

export const paginate = (page: number = 1, limit: number = 10) => {
  const safePage = Math.max(1, Math.floor(page));
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
  return {
    page: safePage,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  };
};
