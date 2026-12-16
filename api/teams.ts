import { Redis } from '@upstash/redis';
import { requireUser, type AuthRequest, type AuthResponse } from './_auth';

// Inicializa a conexão com o banco Upstash Redis (Vercel KV/Redis integration).
// O Hub entrega as variáveis já isoladas pelo banner de ambiente do my-teams.
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '',
});

const LEGACY_OWNER = 'mauricegss';
const keyFor = (username: string) => `vgc_my_teams:${username}:teams`;

async function readTeams(username: string) {
  const key = keyFor(username);
  const current = await redis.get(key);
  if (current !== null && current !== undefined) return current;

  // Migração única: os dados que já existiam antes do login pertencem à conta
  // do dono do Hub (mauricegss) e passam a viver na chave dele.
  if (username === LEGACY_OWNER) {
    const legacy = await redis.get('vgc_teams');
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
      const teams = await readTeams(user.username);
      return res.status(200).json(teams || []);
    } catch (error) {
      console.error('Error fetching teams:', error);
      return res.status(500).json({ error: 'Failed to fetch teams' });
    }
  }

  try {
    const teams = req.body;
    if (!Array.isArray(teams)) {
      return res.status(400).json({ error: 'Payload must be an array.' });
    }

    // Salva os times na chave da conta autenticada.
    await redis.set(keyFor(user.username), JSON.stringify(teams));
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Error saving teams:', error);
    return res.status(500).json({ error: 'Failed to save teams' });
  }
}
