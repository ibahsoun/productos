// PM2 process definition for the ProductOS NestJS API.
//
// Matches the box convention (other apis run under pm2). The API reads its config
// from /opt/productos/server/.env via Nest's ConfigModule (dotenv), so env values are
// loaded from that file at boot — we also start pm2 with the env sourced so DATABASE_URL
// et al. are present in process.env regardless.
//
// Start:   cd /opt/productos && pm2 start deploy/ecosystem.config.cjs && pm2 save
module.exports = {
  apps: [
    {
      name: 'productos-api',
      cwd: '/opt/productos/server',
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
