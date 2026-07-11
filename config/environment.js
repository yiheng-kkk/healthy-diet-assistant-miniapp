// 环境配置管理
const path = require('path');

// 加载环境变量
require('dotenv').config({
  path: path.resolve(process.cwd(), `.env.${process.env.NODE_ENV || 'development'}`)
});

const environments = {
  development: require('./development'),
  production: require('./production'),
  test: require('./test')
};

const currentEnv = process.env.NODE_ENV || 'development';

if (!environments[currentEnv]) {
  throw new Error(`Unknown environment: ${currentEnv}`);
}

// 验证必需的环境变量
const requiredEnvVars = [
  'MONGODB_URI',
  'WECHAT_APP_ID',
  'WECHAT_APP_SECRET',
  'JWT_SECRET'
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
if (missingVars.length > 0 && currentEnv === 'production') {
  throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
}

module.exports = {
  ...environments[currentEnv],
  env: currentEnv,
  isDevelopment: currentEnv === 'development',
  isProduction: currentEnv === 'production',
  isTest: currentEnv === 'test'
};