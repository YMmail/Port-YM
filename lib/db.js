// ===== JAVASCRIPT =====
// ตัวเชื่อมฐานข้อมูล Neon ใช้ร่วมกันทุก API
// 💡 อยู่นอกโฟลเดอร์ /api เพื่อไม่ให้ Vercel นับเป็น function (แผนฟรีได้ 12 ตัวต่อ deploy)

import { neon } from '@neondatabase/serverless';

// --- 1. สร้างตัวเชื่อม (สร้างครั้งเดียวแล้วใช้ซ้ำ) ---
let sqlClient = null;

export function getSql() {
  // 🚨 DATABASE_URL มาจาก Vercel → Storage → neon-purple-candle → Connect Project
  //    ห้ามเขียน connection string ลงโค้ด
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }
  if (!sqlClient) {
    sqlClient = neon(connectionString);
  }
  return sqlClient;
}

// --- 2. ตอบ error แบบเดียวกันทุก API ---
export function sendError(res, status, message) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json({ error: message });
}
