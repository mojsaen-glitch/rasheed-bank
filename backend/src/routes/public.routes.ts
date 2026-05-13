import { FastifyPluginAsync } from 'fastify';
import { supabase } from '../db/supabase';
import { success } from '../utils/helpers';

const publicRoutes: FastifyPluginAsync = async (fastify) => {
  // GET /api/v1/public/homepage - All data for homepage in one call
  fastify.get('/homepage', async (request, reply) => {
    const now = new Date().toISOString();

    const [bannersRes, newsRes, servicesRes, currenciesRes, statsRes] = await Promise.all([
      supabase.from('banners').select('*').eq('is_active', true).eq('position', 'hero_slider').order('display_order'),
      supabase.from('news').select('id, slug, title_ar, excerpt_ar, featured_image, published_at, type').eq('status', 'published').order('published_at', { ascending: false }).limit(6),
      supabase.from('services').select('*').eq('is_active', true).eq('is_featured', true).order('display_order').limit(8),
      supabase.from('currencies').select('*').eq('is_active', true).order('display_order'),
      supabase.from('branches').select('id', { count: 'exact', head: true }).eq('is_active', true),
    ]);

    return reply.send(success({
      banners: bannersRes.data || [],
      latestNews: newsRes.data || [],
      featuredServices: servicesRes.data || [],
      currencies: currenciesRes.data || [],
      totalBranches: statsRes.count || 0,
    }));
  });

  // Search across content
  fastify.get('/search', async (request, reply) => {
    const { q } = request.query as { q?: string };
    if (!q || q.length < 2) return reply.send(success({ news: [], services: [], pages: [] }));

    const [newsRes, servicesRes, pagesRes] = await Promise.all([
      supabase.from('news').select('id, slug, title_ar, excerpt_ar, type, published_at').eq('status', 'published').or(`title_ar.ilike.%${q}%,content_ar.ilike.%${q}%`).limit(10),
      supabase.from('services').select('id, slug, name_ar, short_description_ar, type').eq('is_active', true).or(`name_ar.ilike.%${q}%,description_ar.ilike.%${q}%`).limit(10),
      supabase.from('pages').select('id, slug, title_ar').eq('is_published', true).or(`title_ar.ilike.%${q}%,content_ar.ilike.%${q}%`).limit(10),
    ]);

    return reply.send(success({
      news: newsRes.data || [],
      services: servicesRes.data || [],
      pages: pagesRes.data || [],
    }));
  });
};

export default publicRoutes;
