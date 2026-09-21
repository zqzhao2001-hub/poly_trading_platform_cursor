module.exports = {
  apps: [
    {
      name: 'polyhub-api',
      script: 'npx',
      args: 'tsx src/index.ts',
      cwd: './apps/api',
      env: {
        NODE_ENV: 'production',
        NODE_OPTIONS: '--dns-result-order=ipv4first',
      },
      max_restarts: 10,
      restart_delay: 3000,
    },
    {
      name: 'polyhub-web',
      script: 'npx',
      args: 'next start --port 3000 --hostname 0.0.0.0',
      cwd: './apps/web',
      env: {
        NODE_ENV: 'production',
      },
      max_restarts: 10,
      restart_delay: 3000,
    },
    {
      name: 'polyhub-translate',
      script: 'npx',
      args: 'tsx src/scripts/translate-worker.ts',
      cwd: './apps/api',
      cron_restart: '*/2 * * * *',
      autorestart: false,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
