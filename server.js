// Express 服务器 - 后端API服务
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const config = require('./config/environment');

const app = express();

// 中间件配置
app.use(helmet()); // 安全头
app.use(compression()); // 响应压缩
app.use(cors(config.server.cors)); // CORS配置
app.use(morgan('combined')); // 请求日志
app.use(express.json({ limit: '10mb' })); // JSON解析
app.use(express.urlencoded({ extended: true, limit: '10mb' })); // URL编码解析

// 健康检查端点
app.get('/health', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.env,
    version: process.env.npm_package_version || '1.0.0',
    checks: {
      server: true,
      database: false,
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        limit: Math.round(process.memoryUsage().rss / 1024 / 1024)
      }
    }
  };

  try {
    // 检查数据库连接
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db.admin().ping();
      health.checks.database = true;
    }

    // 检查内存使用情况
    const memoryUsage = process.memoryUsage();
    const memoryUsedMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);
    
    if (memoryUsedMB > 500) { // 如果内存使用超过500MB
      health.status = 'warning';
      health.warnings = ['High memory usage'];
    }

    res.status(200).json(health);
  } catch (error) {
    health.status = 'error';
    health.error = error.message;
    health.checks.database = false;
    res.status(503).json(health);
  }
});

// API路由
app.use('/api/users', require('./routes/users'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/nutrition', require('./routes/nutrition'));
app.use('/api/diet-records', require('./routes/dietRecords'));
app.use('/api/recommendations', require('./routes/recommendations'));
app.use('/api/knowledge', require('./routes/knowledge'));
app.use('/api/monitoring', require('./routes/monitoring'));

// 404处理
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
    path: req.originalUrl
  });
});

// 全局错误处理
app.use((error, req, res, next) => {
  console.error('Global error handler:', error);
  
  const isDevelopment = config.isDevelopment;
  
  res.status(error.status || 500).json({
    success: false,
    message: error.message || 'Internal server error',
    ...(isDevelopment && { stack: error.stack })
  });
});

// 数据库连接
async function connectDatabase() {
  try {
    await mongoose.connect(config.database.mongodb.uri, config.database.mongodb.options);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  
  // 关闭数据库连接
  await mongoose.connection.close();
  
  // 关闭服务器
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  
  await mongoose.connection.close();
  
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

// 启动服务器
async function startServer() {
  try {
    // 连接数据库
    await connectDatabase();
    
    // 启动HTTP服务器
    const server = app.listen(config.server.port, config.server.host, () => {
      console.log(`Server running on ${config.server.host}:${config.server.port}`);
      console.log(`Environment: ${config.env}`);
      console.log(`Health check: http://${config.server.host}:${config.server.port}/health`);
    });

    return server;
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// 如果直接运行此文件，启动服务器
if (require.main === module) {
  startServer();
}

module.exports = app;