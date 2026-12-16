import { Redis } from '@upstash/redis';
import { requireUser, type AuthRequest, type AuthResponse } from './_auth';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '',
});

const LEGACY_OWNER = 'mauricegss';
const keyFor = (username: string) => `vgc_my_teams:${username}:copies`;

async function readCopies(username: string) {
  const key = keyFor(username);
  const current = await redis.get(key);
  if (current !== null && current !== undefined) return current;

  // Migração única do registro legado para a conta do dono do Hub.
  if (username === LEGACY_OWNER) {
    const legacy = await redis.get('vgc_copies');
    if (legacy !== null && legacy !== undefined) {
      await redis.set(key, JSON.stringify(legacy));
      return legacy;
    }
  }
  return null;
}

export default async function handler(req: AuthRequest, res: AuthResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    try {
      const copies = await readCopies(user.username);
      return res.status(200).json(copies || {});
    } catch (error) {
      console.error('Error fetching copies:', error);
      return res.status(500).json({ error: 'Failed to fetch copies' });
    }
  }

  try {
    const copies = req.body;
    await redis.set(keyFor(user.username), JSON.stringify(copies));
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Error saving copies:', error);
    return res.status(500).json({ error: 'Failed to save copies' });
  }
}
