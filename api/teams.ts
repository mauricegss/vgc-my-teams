import { Redis } from '@upstash/redis';

// Inicializa a conexão com o banco Upstash Redis (Vercel KV/Redis integration)
// O Redis vai automaticamente pegar as variáveis de ambiente UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN
// Se estiver usando o Vercel KV antigo, pode usar KV_REST_API_URL e KV_REST_API_TOKEN
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '',
});

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') {
    try {
      const teams = await redis.get('vgc_teams');
      return res.status(200).json(teams || []);
    } catch (error) {
      console.error('Error fetching teams:', error);
      return res.status(500).json({ error: 'Failed to fetch teams' });
    }
  }

  if (req.method === 'POST') {
    try {
      const teams = req.body;
      if (!Array.isArray(teams)) {
        return res.status(400).json({ error: 'Payload must be an array.' });
      }
      
      // Salva os times no banco
      await redis.set('vgc_teams', JSON.stringify(teams));
      return res.status(200).json({ ok: true });
    } catch (error) {
      console.error('Error saving teams:', error);
      return res.status(500).json({ error: 'Failed to save teams' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
