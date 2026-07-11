// 健康检查脚本
const http = require('http');
const mongoose = require('mongoose');
const config = require('./config/environment');

// 健康检查函数
async function healthCheck() {
  const checks = {
    server: false,
    database: false,
    timestamp: new Date().toISOString()
  };

  try {
    // 检查HTTP服务器
    const serverCheck = new Promise((resolve, reject) => {
      const req = http.request({
        hostname: 'localhost',
        port: config.server.port,
        path: '/health',
        method: 'GET',
        timeout: 3000
      }, (res) => {
        if (res.statusCode === 200) {
          resolve(true);
        } else {
          reject(new Error(`Server returned status ${res.statusCode}`));
        }
      });

      req.on('error', reject);
      req.on('timeout', () => reject(new Error('Server request timeout')));
      req.end();
    });

    checks.server = await serverCheck;

    // 检查数据库连接
    if (mongoose.connection.readyState === 1) {
      // 执行简单的数据库查询
      await mongoose.connection.db.admin().ping();
      checks.database = true;
    } else {
      throw new Error('Database not connected');
    }

    // 所有检查通过
    if (checks.server && checks.database) {
      console.log('Health check passed:', JSON.stringify(checks, null, 2));
      process.exit(0);
    } else {
      throw new Error('Some health checks failed');
    }

  } catch (error) {
    console.error('Health check failed:', error.message);
    console.error('Check results:', JSON.stringify(checks, null, 2));
    process.exit(1);
  }
}

// 如果直接运行此脚本，执行健康检查
if (require.main === module) {
  healthCheck();
}

module.exports = healthCheck;