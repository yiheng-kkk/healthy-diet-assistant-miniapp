// 生产环境配置
module.exports = {
  // 数据库配置
  database: {
    mongodb: {
      uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/healthy-diet-prod',
      options: {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      }
    }
  },

  // 微信小程序配置
  wechat: {
    appId: process.env.WECHAT_APP_ID,
    appSecret: process.env.WECHAT_APP_SECRET,
    cloudEnvId: process.env.WECHAT_CLOUD_ENV_ID
  },

  // 服务器配置
  server: {
    port: process.env.PORT || 3000,
    host: process.env.HOST || '0.0.0.0',
    cors: {
      origin: process.env.ALLOWED_ORIGINS?.split(',') || ['https://servicewechat.com'],
      credentials: true
    }
  },

  // JWT配置
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },

  // 日志配置
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: {
      enabled: true,
      filename: 'logs/app.log',
      maxsize: 10485760, // 10MB
      maxFiles: 5
    }
  },

  // 缓存配置
  cache: {
    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD,
      db: process.env.REDIS_DB || 0
    }
  },

  // 文件存储配置
  storage: {
    type: 'cloud', // 'local' | 'cloud'
    cloud: {
      provider: 'wechat',
      bucket: process.env.CLOUD_STORAGE_BUCKET
    }
  },

  // 第三方API配置
  apis: {
    nutrition: {
      baseUrl: process.env.NUTRITION_API_URL,
      apiKey: process.env.NUTRITION_API_KEY,
      timeout: 10000
    }
  },

  // 性能监控
  monitoring: {
    enabled: true,
    apm: {
      serviceName: 'healthy-diet-assistant',
      environment: 'production'
    }
  }
};