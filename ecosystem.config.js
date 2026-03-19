module.exports = {
  apps: [
    {
      name: 'armp-scraper',
      script: 'src/index.js',
      cwd: '/var/www/html/webscraping',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '200M',
      env: {
        NODE_ENV: 'production',
      },
      // Logs
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      error_file: '/var/www/html/webscraping/data/error.log',
      out_file: '/var/www/html/webscraping/data/app.log',
      merge_logs: true,
    },
  ],
};
