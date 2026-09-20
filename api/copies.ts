import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '',
});

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') {
    try {
      const copies = await redis.get('vgc_copies');
      return res.status(200).json(copies || {});
    } catch (error) {
      console.error('Error fetching copies:', error);
      return res.status(500).json({ error: 'Failed to fetch copies' });
    }
  }

  if (req.method === 'POST') {
    try {
      const copies = req.body;
      await redis.set('vgc_copies', JSON.stringify(copies));
      return res.status(200).json({ ok: true });
    } catch (error) {
      console.error('Error saving copies:', error);
      return res.status(500).json({ error: 'Failed to save copies' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
