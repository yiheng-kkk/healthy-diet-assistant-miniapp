// 开发环境配置
module.exports = {
  // 数据库配置
  database: {
    mongodb: {
      uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/healthy-diet-dev',
      options: {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      }
    }
  },

  // 微信小程序配置
  wechat: {
    appId: process.env.WECHAT_APP_ID || 'your-dev-app-id',
    appSecret: process.env.WECHAT_APP_SECRET || 'your-dev-app-secret',
    cloudEnvId: process.env.WECHAT_CLOUD_ENV_ID || 'dev-env-id'
  },

  // 服务器配置
  server: {
    port: process.env.PORT || 3000,
    host: process.env.HOST || 'localhost',
    cors: {
      origin: '*',
      credentials: true
    }
  },

  // JWT配置
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-key',
    expiresIn: '24h'
  },

  // 日志配置
  logging: {
    level: 'debug',
    file: {
      enabled: false
    }
  },

  // 缓存配置
  cache: {
    redis: {
      host: 'localhost',
      port: 6379,
      db: 1
    }
  },

  // 文件存储配置
  storage: {
    type: 'local',
    local: {
      uploadPath: 'uploads/'
    }
  },

  // 第三方API配置
  apis: {
    nutrition: {
      baseUrl: process.env.NUTRITION_API_URL || 'https://api.nutrition.dev',
      apiKey: process.env.NUTRITION_API_KEY || 'dev-api-key',
      timeout: 5000
    }
  },

  // 性能监控
  monitoring: {
    enabled: false
  }
};