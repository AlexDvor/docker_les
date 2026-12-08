import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { API_PROXY_TARGET, VITE_OIDC_ISSUER, VITE_OIDC_CLIENT_ID, VITE_OIDC_SCOPES } =
    loadEnv(mode, process.cwd(), ['API_', 'VITE_OIDC_']);
  if (mode === 'aws') {
    const issuer = new URL(VITE_OIDC_ISSUER?.trim() || 'https://issuer.example.com');
    if (issuer.protocol !== 'https:' || issuer.hostname === 'issuer.example.com' ||
        !VITE_OIDC_CLIENT_ID?.trim() || !VITE_OIDC_SCOPES?.trim()) {
      throw new Error('Set VITE_OIDC_ISSUER, VITE_OIDC_CLIENT_ID, and VITE_OIDC_SCOPES before building for AWS.');
    }
  }
  const proxy = { '/api': API_PROXY_TARGET || 'http://127.0.0.1:3000' };

  return {
    plugins: [react()],
    server: { host: '127.0.0.1', strictPort: true, proxy },
    preview: { host: '127.0.0.1', strictPort: true, proxy },
  };
});
