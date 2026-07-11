// 环境检测工具
const developmentConfig = require('../config/development.config.js');

/**
 * 获取当前环境信息
 */
function getEnvironment() {
  try {
    const accountInfo = wx.getAccountInfoSync();
    return {
      envVersion: accountInfo.miniProgram.envVersion,
      isDevelopment: accountInfo.miniProgram.envVersion === 'develop',
      isTrial: accountInfo.miniProgram.envVersion === 'trial',
      isRelease: accountInfo.miniProgram.envVersion === 'release'
    };
  } catch (error) {
    console.warn('Failed to get environment info:', error);
    return {
      envVersion: 'unknown',
      isDevelopment: true,
      isTrial: false,
      isRelease: false
    };
  }
}

/**
 * 获取配置
 */
function getConfig() {
  const env = getEnvironment();
  
  if (env.isDevelopment) {
    return developmentConfig;
  }
  
  // 生产环境配置
  return {
    cloud: {
      enabled: true,
      envId: 'your-production-cloud-env-id'
    },
    api: {
      baseUrl: 'https://api.kanghe-health.com/api',
      timeout: 10000
    },
    debug: {
      enabled: false,
      showPerformanceLog: false,
      showNetworkLog: false,
      showErrorDetails: false
    },
    mockData: {
      enabled: false,
      delay: 0
    },
    monitoring: {
      enabled: true,
      reportInterval: 300000, // 5分钟上报一次
      errorReporting: true
    }
  };
}

/**
 * 是否为开发环境
 */
function isDevelopment() {
  return getEnvironment().isDevelopment;
}

/**
 * 是否启用调试模式
 */
function isDebugEnabled() {
  return getConfig().debug.enabled;
}

/**
 * 是否启用模拟数据
 */
function isMockDataEnabled() {
  return getConfig().mockData.enabled;
}

/**
 * 安全的云开发初始化
 */
function initCloudSafely() {
  const config = getConfig();
  const env = getEnvironment();
  
  if (!wx.cloud) {
    console.log('Cloud development not available');
    return false;
  }
  
  if (!config.cloud.enabled) {
    console.log('Cloud development disabled in current environment');
    return false;
  }
  
  try {
    wx.cloud.init({
      env: config.cloud.envId,
      traceUser: true
    });
    console.log('Cloud development initialized successfully');
    return true;
  } catch (error) {
    console.warn('Cloud development initialization failed:', error);
    return false;
  }
}

/**
 * 获取API基础URL
 */
function getApiBaseUrl() {
  return getConfig().api.baseUrl;
}

/**
 * 日志输出（仅在调试模式下）
 */
function debugLog(...args) {
  if (isDebugEnabled()) {
    console.log('[DEBUG]', ...args);
  }
}

/**
 * 错误日志输出
 */
function errorLog(...args) {
  console.error('[ERROR]', ...args);
}

/**
 * 警告日志输出
 */
function warnLog(...args) {
  console.warn('[WARN]', ...args);
}

module.exports = {
  getEnvironment,
  getConfig,
  isDevelopment,
  isDebugEnabled,
  isMockDataEnabled,
  initCloudSafely,
  getApiBaseUrl,
  debugLog,
  errorLog,
  warnLog
};