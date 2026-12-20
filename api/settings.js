// ===== JAVASCRIPT =====
// GET /api/settings → ลิงก์ติดต่อที่แสดงบนหน้าเว็บ
// 🚨 ส่งกลับเฉพาะ key ใน PUBLIC_KEYS เท่านั้น ค่าอื่นในตาราง settings ห้ามหลุดออกไป

import { getSql, sendError } from '../lib/db.js';

// --- 1. ตั้งค่า ---
const PUBLIC_KEYS = ['email', 'line', 'instagram'];
const CACHE_HEADER = 's-maxage=60, stale-while-revalidate=300';

// --- 2. handler ---
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendError(res, 405, 'Method not allowed');
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT key, value FROM settings WHERE key = ANY(${PUBLIC_KEYS})`;

    // แปลงเป็น { email: '...', line: '...', instagram: '...' }
    const settings = {};
    for (const row of rows) settings[row.key] = row.value || '';

    res.setHeader('Cache-Control', CACHE_HEADER);
    return res.status(200).json(settings);
  } catch (error) {
    console.error('api/settings:', error);
    return sendError(res, 500, 'Server error');
  }
}
