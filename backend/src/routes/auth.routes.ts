import { FastifyPluginAsync } from 'fastify';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { supabase } from '../db/supabase';
import { success, sendError, logActivity } from '../utils/helpers';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';

const loginSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6),
});

const changePasswordSchema = z.object({
  current_password: z.string().min(6),
  new_password: z.string().min(8),
});

const authRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /api/v1/auth/login
  fastify.post('/login', async (request, reply) => {
    const parse = loginSchema.safeParse(request.body);
    if (!parse.success) {
      return sendError(reply, 'VALIDATION_ERROR', 'بيانات غير صحيحة');
    }

    const { username, password } = parse.data;
    const ip = request.ip;

    const { data: user, error: dbError } = await supabase
      .from('users')
      .select('*')
      .or(`username.eq.${username},email.eq.${username}`)
      .single();

    if (dbError || !user) {
      return sendError(reply, 'INVALID_CREDENTIALS', 'اسم المستخدم أو كلمة المرور غير صحيحة', 401);
    }

    // Check if locked
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return sendError(reply, 'ACCOUNT_LOCKED', 'الحساب مقفل مؤقتاً بسبب محاولات دخول فاشلة', 423);
    }

    if (user.status !== 'active') {
      return sendError(reply, 'ACCOUNT_DISABLED', 'الحساب معطل، يرجى التواصل مع المدير', 403);
    }

    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      const newAttempts = (user.failed_login_attempts || 0) + 1;
      const updates: any = { failed_login_attempts: newAttempts };
      if (newAttempts >= 5) {
        updates.locked_until = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      }
      await supabase.from('users').update(updates).eq('id', user.id);
      return sendError(reply, 'INVALID_CREDENTIALS', 'اسم المستخدم أو كلمة المرور غير صحيحة', 401);
    }

    // Reset attempts and update last login
    await supabase
      .from('users')
      .update({
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: new Date().toISOString(),
        last_login_ip: ip,
      })
      .eq('id', user.id);

    const token = fastify.jwt.sign({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    });

    await logActivity(user.id, 'LOGIN', 'user', user.id, null, null, ip, request.headers['user-agent']);

    return reply.send(
      success({
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          avatar_url: user.avatar_url,
          must_change_password: user.must_change_password,
        },
      })
    );
  });

  // GET /api/v1/auth/me
  fastify.get('/me', { preHandler: authenticate }, async (request: AuthenticatedRequest, reply) => {
    const { data: user, error: dbError } = await supabase
      .from('users')
      .select('id, username, email, full_name, phone, role, avatar_url, last_login_at, must_change_password, created_at')
      .eq('id', request.user!.id)
      .single();

    if (dbError || !user) return sendError(reply, 'USER_NOT_FOUND', 'المستخدم غير موجود', 404);
    return reply.send(success(user));
  });

  // POST /api/v1/auth/change-password
  fastify.post('/change-password', { preHandler: authenticate }, async (request: AuthenticatedRequest, reply) => {
    const parse = changePasswordSchema.safeParse(request.body);
    if (!parse.success) {
      return sendError(reply, 'VALIDATION_ERROR', 'بيانات غير صحيحة');
    }

    const { current_password, new_password } = parse.data;

    const { data: user, error: dbError } = await supabase
      .from('users')
      .select('password_hash')
      .eq('id', request.user!.id)
      .single();

    if (dbError || !user) return sendError(reply, 'USER_NOT_FOUND', 'المستخدم غير موجود', 404);

    const isValid = await bcrypt.compare(current_password, user.password_hash);
    if (!isValid) return sendError(reply, 'INVALID_PASSWORD', 'كلمة المرور الحالية غير صحيحة');

    const newHash = await bcrypt.hash(new_password, 10);
    await supabase
      .from('users')
      .update({ password_hash: newHash, must_change_password: false })
      .eq('id', request.user!.id);

    await logActivity(request.user!.id, 'CHANGE_PASSWORD', 'user', request.user!.id);

    return reply.send(success({ message: 'تم تغيير كلمة المرور بنجاح' }));
  });

  // POST /api/v1/auth/logout
  fastify.post('/logout', { preHandler: authenticate }, async (request: AuthenticatedRequest, reply) => {
    await logActivity(request.user!.id, 'LOGOUT', 'user', request.user!.id);
    return reply.send(success({ message: 'تم تسجيل الخروج بنجاح' }));
  });
};

export default authRoutes;
