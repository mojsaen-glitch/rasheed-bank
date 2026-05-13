import { FastifyRequest, FastifyReply } from 'fastify';
import { supabase } from '../db/supabase';

export interface AuthenticatedRequest extends FastifyRequest {
  user?: {
    id: string;
    username: string;
    email: string;
    role: string;
    full_name: string;
  };
}

export async function authenticate(request: AuthenticatedRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
    const payload = request.user as any;

    // Verify user still exists and is active
    const { data: user, error } = await supabase
      .from('users')
      .select('id, username, email, role, full_name, status')
      .eq('id', payload.id)
      .single();

    if (error || !user) {
      return reply.status(401).send({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'المستخدم غير موجود' },
      });
    }

    if (user.status !== 'active') {
      return reply.status(403).send({
        success: false,
        error: { code: 'ACCOUNT_DISABLED', message: 'الحساب معطل' },
      });
    }

    request.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
    };
  } catch (err) {
    return reply.status(401).send({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'رمز المصادقة غير صالح أو منتهي' },
    });
  }
}

export function requireRole(...roles: string[]) {
  return async (request: AuthenticatedRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'غير مصرح' },
      });
    }

    if (!roles.includes(request.user.role)) {
      return reply.status(403).send({
        success: false,
        error: { code: 'FORBIDDEN', message: 'صلاحياتك لا تسمح بهذا الإجراء' },
      });
    }
  };
}

export const requireAdmin = requireRole('super_admin', 'admin');
export const requireEditor = requireRole('super_admin', 'admin', 'editor');
