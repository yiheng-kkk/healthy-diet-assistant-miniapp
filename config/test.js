// 测试环境配置
module.exports = {
  // 数据库配置
  database: {
    mongodb: {
      uri: process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/healthy-diet-test',
      options: {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      }
    }
  },

  // 微信小程序配置
  wechat: {
    appId: 'test-app-id',
    appSecret: 'test-app-secret',
    cloudEnvId: 'test-env-id'
  },

  // 服务器配置
  server: {
    port: 0, // 随机端口
    host: 'localhost'
  },

  // JWT配置
  jwt: {
    secret: 'test-secret-key',
    expiresIn: '1h'
  },

  // 日志配置
  logging: {
    level: 'error',
    file: {
      enabled: false
    }
  },

  // 缓存配置
  cache: {
    redis: {
      host: 'localhost',
      port: 6379,
      db: 2
    }
  },

  // 文件存储配置
  storage: {
    type: 'local',
    local: {
      uploadPath: 'test-uploads/'
    }
  },

  // 第三方API配置
  apis: {
    nutrition: {
      baseUrl: 'http://localhost:3001',
      apiKey: 'test-api-key',
      timeout: 1000
    }
  },

  // 性能监控
  monitoring: {
    enabled: false
  }
};