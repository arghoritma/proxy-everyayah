const home = process.env.HOME || `/home/${process.env.USER}`

module.exports = {
  apps: [
    {
      name: 'proxy-everyayah',
      script: 'dist/index.js',
      cwd: `${home}/projek`,
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        MEDIA_DIR: `${home}/media`,
      },
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '256M',
      error_file: `${home}/logs/proxy-everyayah/error.log`,
      out_file: `${home}/logs/proxy-everyayah/out.log`,
      combine_logs: true,
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    },
  ],
}
