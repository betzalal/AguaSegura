/**
 * ============================================================================
 * ARCHIVO: ecosystem.config.js
 * PROPOSITO: Configuracion de PM2 para ejecutar Agua Segura (Mapa, Ranking y
 *            API REST) en la VPS Ubuntu con reinicio automatico, control de
 *            memoria y archivos de log.
 * USO EN VPS:
 *   pm2 start ecosystem.config.js --env production
 *   pm2 save
 *   pm2 startup
 * ============================================================================
 */

module.exports = {
  apps: [
    {
      name: 'agua-segura-mapa',
      script: './src/server.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '350M',
      kill_timeout: 10000,
      wait_ready: false,
      out_file: './logs/pm2-out.log',
      error_file: './logs/pm2-error.log',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    }
  ]
};
