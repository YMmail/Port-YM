// ===== JAVASCRIPT =====
// GET /api/works          → งานทั้งหมดที่ไม่ซ่อน เรียงตาม sort_order
// GET /api/works?slug=xxx → งานเดียวตาม slug

import { getSql, sendError } from '../lib/db.js';

// --- 1. ตั้งค่า ---
const SLUG_PATTERN = /^[a-z0-9-]{1,100}$/;      // slug ใช้ได้แค่ a-z 0-9 และ -
const CACHE_HEADER = 's-maxage=60, stale-while-revalidate=300'; // แก้งานแล้วเห็นผลภายใน ~1 นาที

// --- 2. handler ---
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendError(res, 405, 'Method not allowed');
  }

  const slug = typeof req.query.slug === 'string' ? req.query.slug.trim() : '';

  try {
    const sql = getSql();

    // 2.1 ของานเดียว
    if (slug) {
      if (!SLUG_PATTERN.test(slug)) return sendError(res, 400, 'Invalid slug');

      const rows = await sql`
        SELECT id, slug, title_th, title_en, desc_th, desc_en, category, year, tools,
               cover_url, turntable_url, model_url, model_poster_url,
               wireframe_url, render_url, gallery, featured, sort_order
        FROM works
        WHERE slug = ${slug} AND hidden = false
        LIMIT 1`;

      if (rows.length === 0) return sendError(res, 404, 'Work not found');

      res.setHeader('Cache-Control', CACHE_HEADER);
      return res.status(200).json(rows[0]);
    }

    // 2.2 ขอทั้งหมด (ไม่ส่ง gallery / desc เพื่อให้ไฟล์เล็ก)
    const rows = await sql`
      SELECT id, slug, title_th, title_en, category, year, tools,
             cover_url, turntable_url, featured, sort_order
      FROM works
      WHERE hidden = false
      ORDER BY sort_order ASC, id ASC`;

    res.setHeader('Cache-Control', CACHE_HEADER);
    return res.status(200).json(rows);
  } catch (error) {
    console.error('api/works:', error);
    return sendError(res, 500, 'Server error');
  }
}
