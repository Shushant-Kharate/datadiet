import { defineConfig } from 'vitest/config';

/** Serve the Vercel function at /api/form during `vite dev`, so link fetching works locally. */
const formApi = {
  name: 'datadiet-form-api',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/api/form', async (req, res, next) => {
      try {
        // Connect strips the mount path from req.url; the handler reads only the query.
        const { default: handler } = await server.ssrLoadModule('/api/form.js');
        await handler(req, res);
      } catch (err) {
        next(err);
      }
    });
  },
};

export default defineConfig({
  plugins: [formApi],
  build: { target: 'es2022', outDir: 'dist' },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
