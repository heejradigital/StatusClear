module.exports = {
  apps: [
    {
      name: 'wa-status',
      script: './index.js',
      node_args: '--expose-gc --max-old-space-size=2048',
      max_memory_restart: '2048M',
      autorestart: true,
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};