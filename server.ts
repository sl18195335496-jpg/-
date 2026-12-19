import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { askDragonSpirit } from './server/dragonSpiritService';
import type { AudienceMode } from './src/types/game';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      app: '梅山龙宫·寻龙纪',
      aiConfigured: Boolean(
        (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim() &&
          process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
    });
  });

  app.post('/api/dragon-spirit', async (req, res) => {
    try {
      const { question, audience } = req.body as {
        question?: string;
        audience?: AudienceMode;
      };
      if (!question || !String(question).trim()) {
        res.status(400).json({ error: '请输入你想向 AI 龙灵提问的内容。' });
        return;
      }
      if (String(question).length > 300) {
        res.status(400).json({ error: '提问内容请控制在 300 字以内。' });
        return;
      }
      const mode: AudienceMode = audience === 'child' ? 'child' : 'youth';
      const result = await askDragonSpirit(String(question), mode);
      res.json({ ok: true, ...result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI 龙灵讲解请求失败';
      const status =
        msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')
          ? 403
          : msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : msg.includes('未配置服务端 AI 密钥')
          ? 503
          : 500;
      res.status(status).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`梅山龙宫·寻龙纪 running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
