const path = require('path')

module.exports = {
  apps: [
    {
      name: 'proxy-everyayah',
      script: 'dist/index.js',
      cwd: path.resolve(__dirname),
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        MEDIA_DIR: path.resolve(__dirname, 'media'),
      },
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '256M',
      error_file: path.resolve(__dirname, 'logs', 'proxy-everyayah', 'error.log'),
      out_file: path.resolve(__dirname, 'logs', 'proxy-everyayah', 'out.log'),
      combine_logs: true,
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    },
  ],
}
