import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Serves /api/* during `npm run dev`, the same way Vercel does in production. Keys go in .env.local. */
const api = (): Plugin => ({
  name: 'local-api',
  configureServer(server) {
    Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ''));
    server.middlewares.use('/api/', async (req, res) => {
      const name = (req.url ?? '').split('?')[0].replace(/^\/+/, '').replace(/[^a-z-]/g, '');
      try {
        const mod = await server.ssrLoadModule(`/api/${name}.ts`);
        const r: Response = await mod.GET(new Request(`http://localhost/api/${name}${(req.url ?? '').slice((req.url ?? '').indexOf('?') >= 0 ? (req.url ?? '').indexOf('?') : (req.url ?? '').length)}`));
        res.statusCode = r.status;
        r.headers.forEach((v, k) => res.setHeader(k, v));
        res.end(await r.text());
      } catch (e) {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: String(e) }));
      }
    });
  },
});

export default defineConfig({
  plugins: [react(), api()],
  test: { environment: 'node' },
} as never);
