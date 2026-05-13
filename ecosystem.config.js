// PM2 Ecosystem Config for Rasheed Bank Backend
// Usage:
//   npm install -g pm2
//   pm2 start ecosystem.config.js
//   pm2 save
//   pm2 startup

module.exports = {
  apps: [
    {
      name: 'rasheed-bank-api',
      cwd: './backend',
      script: 'npm',
      args: 'start',
      instances: 'max',  // أو رقم معين مثل 2
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      max_memory_restart: '500M',
      autorestart: true,
      watch: false,
    },
  ],
};
