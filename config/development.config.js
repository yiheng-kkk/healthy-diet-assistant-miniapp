// 开发环境配置
module.exports = {
  // 云开发配置
  cloud: {
    enabled: false, // 开发环境下禁用云开发
    envId: 'your-cloud-env-id' // 云开发环境ID
  },
  
  // API配置
  api: {
    baseUrl: 'http://localhost:3000/api', // 本地开发服务器
    timeout: 10000
  },
  
  // 调试配置
  debug: {
    enabled: true,
    showPerformanceLog: true,
    showNetworkLog: true,
    showErrorDetails: true
  },
  
  // 模拟数据配置
  mockData: {
    enabled: true, // 启用模拟数据
    delay: 500 // 模拟网络延迟
  },
  
  // 监控配置
  monitoring: {
    enabled: true,
    reportInterval: 30000, // 30秒上报一次
    errorReporting: true
  }
};