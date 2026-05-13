import { FastifyPluginAsync } from 'fastify';
import { supabase } from '../db/supabase';
import { success, sendError } from '../utils/helpers';
import { authenticate, requireEditor, AuthenticatedRequest } from '../middleware/auth';

const statsRoutes: FastifyPluginAsync = async (fastify) => {
  // Main dashboard stats
  fastify.get('/dashboard', { preHandler: [authenticate, requireEditor] }, async (request, reply) => {
    try {
      const [news, services, branches, requests, contacts, users] = await Promise.all([
        supabase.from('news').select('id', { count: 'exact', head: true }),
        supabase.from('services').select('id', { count: 'exact', head: true }),
        supabase.from('branches').select('id', { count: 'exact', head: true }),
        supabase.from('requests').select('id', { count: 'exact', head: true }),
        supabase.from('contact_messages').select('id', { count: 'exact', head: true }),
        supabase.from('users').select('id', { count: 'exact', head: true }),
      ]);

      const [pendingRequests, newContacts, publishedNews] = await Promise.all([
        supabase.from('requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'new'),
        supabase.from('news').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      ]);

      return reply.send(success({
        total: {
          news: news.count || 0,
          services: services.count || 0,
          branches: branches.count || 0,
          requests: requests.count || 0,
          contacts: contacts.count || 0,
          users: users.count || 0,
        },
        pending: {
          requests: pendingRequests.count || 0,
          contacts: newContacts.count || 0,
          publishedNews: publishedNews.count || 0,
        },
      }));
    } catch (e: any) {
      return sendError(reply, 'STATS_ERROR', e.message, 500);
    }
  });

  // Requests by status
  fastify.get('/requests-by-status', { preHandler: [authenticate, requireEditor] }, async (request, reply) => {
    const { data, error: dbError } = await supabase.from('requests').select('status');
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    const counts: Record<string, number> = {};
    (data || []).forEach((r: any) => { counts[r.status] = (counts[r.status] || 0) + 1; });
    return reply.send(success(counts));
  });

  // Requests by month (last 12)
  fastify.get('/requests-timeline', { preHandler: [authenticate, requireEditor] }, async (request, reply) => {
    const since = new Date();
    since.setMonth(since.getMonth() - 12);
    const { data, error: dbError } = await supabase
      .from('requests')
      .select('submitted_at')
      .gte('submitted_at', since.toISOString());
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    const months: Record<string, number> = {};
    (data || []).forEach((r: any) => {
      const m = r.submitted_at.substring(0, 7);
      months[m] = (months[m] || 0) + 1;
    });
    return reply.send(success(months));
  });

  // Popular pages
  fastify.get('/popular-pages', { preHandler: [authenticate, requireEditor] }, async (request, reply) => {
    const since = new Date();
    since.setDate(since.getDate() - 30);
    const { data, error: dbError } = await supabase
      .from('page_views')
      .select('page_path, page_title')
      .gte('viewed_at', since.toISOString())
      .limit(1000);
    if (dbError) return sendError(reply, 'DB_ERROR', dbError.message, 500);
    const counts: Record<string, { count: number; title: string }> = {};
    (data || []).forEach((v: any) => {
      if (!counts[v.page_path]) counts[v.page_path] = { count: 0, title: v.page_title || v.page_path };
      counts[v.page_path].count++;
    });
    const sorted = Object.entries(counts)
      .map(([path, info]) => ({ path, ...info }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    return reply.send(success(sorted));
  });

  // Track page view (public)
  fastify.post('/track-view', async (request, reply) => {
    const body = request.body as any;
    if (!body.page_path) return sendError(reply, 'INVALID', 'بيانات ناقصة');
    await supabase.from('page_views').insert({
      page_path: body.page_path,
      page_title: body.page_title,
      referrer: body.referrer,
      ip_address: request.ip,
      user_agent: request.headers['user-agent'],
      session_id: body.session_id,
      device_type: body.device_type,
      browser: body.browser,
    });
    return reply.send(success({ tracked: true }));
  });
};

export default statsRoutes;
