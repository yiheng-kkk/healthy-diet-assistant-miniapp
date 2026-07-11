# 康禾健康饮食助手 - 监控系统

## 概述

本监控系统为康禾健康饮食助手提供全面的数据监控、性能分析和错误跟踪功能。系统包含用户行为分析、性能监控、错误日志收集和综合报告生成等模块。

## 系统架构

```
monitoring/
├── analytics.js           # 用户行为分析
├── performance-monitor.js  # 性能监控
├── error-logger.js        # 错误日志收集
├── monitoring-dashboard.js # 监控仪表板
├── init.js                # 初始化脚本
└── README.md              # 说明文档
```

## 核心功能

### 1. 用户行为分析 (analytics.js)

**功能特性**
- 页面访问跟踪
- 用户行为事件记录
- 搜索行为分析
- 功能使用统计
- 用户偏好分析

**主要方法**
```javascript
// 记录页面访问
analytics.trackPageView('home', { source: 'navigation' });

// 记录用户行为
analytics.trackEvent('button_click', { buttonName: 'search' });

// 记录搜索行为
analytics.trackSearch('苹果', results, 'fruit');

// 记录功能使用
analytics.trackFeature('diet_record', 1500, true);
```

### 2. 性能监控 (performance-monitor.js)

**监控指标**
- 页面加载时间
- API响应时间
- 内存使用情况
- 网络请求性能
- 应用崩溃率

**警报阈值**
- 页面加载时间: 3秒
- API响应时间: 5秒
- 内存使用: 100MB
- 错误率: 5%

### 3. 错误日志收集 (error-logger.js)

**错误分类**
- 网络错误 (NETWORK)
- API错误 (API)
- 界面错误 (UI)
- 数据错误 (DATA)
- 系统错误 (SYSTEM)

**错误处理**
- 自动错误捕获
- 错误分类和统计
- 严重错误立即上报
- 错误趋势分析

### 4. 监控仪表板 (monitoring-dashboard.js)

**综合报告**
- 健康状态评分
- 性能指标汇总
- 错误统计分析
- 改进建议生成
- 实时警报处理

## 使用方法

### 初始化监控系统

```javascript
// 在 app.js 中初始化
const { initializeMonitoring } = require('./monitoring/init');

App({
  onLaunch() {
    // 初始化监控系统
    const monitoring = initializeMonitoring();
    
    if (monitoring) {
      console.log('Monitoring system ready');
    }
  }
});
```

### 手动记录事件

```javascript
const { analytics, errorLogger } = require('./monitoring/analytics');

// 记录自定义事件
analytics.trackEvent('custom_action', {
  actionType: 'user_interaction',
  value: 'button_click'
});

// 记录自定义错误
errorLogger.recordCustomError('Custom error message', {
  category: 'CUSTOM',
  context: { userId: '123' }
});
```

### 获取监控数据

```javascript
const { monitoringDashboard } = require('./monitoring/monitoring-dashboard');

// 获取实时数据
const realTimeData = monitoringDashboard.getRealTimeData();

// 生成综合报告
const report = monitoringDashboard.generateReport();

// 导出数据
const exportData = monitoringDashboard.exportData('24h');
```

## 配置选项

### 监控配置 (init.js)

```javascript
const MONITORING_CONFIG = {
  enabled: true,                    // 启用监控
  reportInterval: 10 * 60 * 1000,   // 报告间隔 (10分钟)
  
  alertRules: {
    errorRate: { threshold: 0.05, enabled: true },
    responseTime: { threshold: 3000, enabled: true },
    memoryUsage: { threshold: 100, enabled: true }
  },
  
  dataRetention: {
    events: 7 * 24 * 60 * 60 * 1000,      // 事件保留7天
    errors: 30 * 24 * 60 * 60 * 1000,     // 错误保留30天
    performance: 7 * 24 * 60 * 60 * 1000  // 性能数据保留7天
  }
};
```

### 警报规则配置

```javascript
// 更新警报规则
monitoringDashboard.configureAlerts({
  errorRate: { threshold: 0.03, enabled: true },    // 降低错误率阈值
  responseTime: { threshold: 2000, enabled: true }  // 降低响应时间阈值
});
```

## 数据流程

### 1. 数据收集
```
用户操作 → 事件记录 → 本地存储 → 批量发送 → 服务器处理
```

### 2. 性能监控
```
页面加载 → 性能测量 → 阈值检查 → 警报触发 → 立即上报
```

### 3. 错误处理
```
错误发生 → 错误捕获 → 分类处理 → 严重性判断 → 上报策略
```

### 4. 报告生成
```
定时触发 → 数据聚合 → 分析计算 → 报告生成 → 服务器发送
```

## API 接口

### 客户端 API

```javascript
// 分析模块
analytics.trackPageView(pageName, params)
analytics.trackEvent(eventName, data)
analytics.trackSearch(query, results, category)
analytics.setUserId(userId)
analytics.flushEvents()

// 性能监控
performanceMonitor.start()
performanceMonitor.stop()
performanceMonitor.recordMetric(name, data)
performanceMonitor.getStats()

// 错误日志
errorLogger.init()
errorLogger.logError(error, context)
errorLogger.recordCustomError(message, details)
errorLogger.sendLogs()

// 监控仪表板
monitoringDashboard.init()
monitoringDashboard.generateReport()
monitoringDashboard.getRealTimeData()
monitoringDashboard.exportData(timeRange)
```

### 服务器 API

```
POST /api/monitoring/events          # 接收分析事件
POST /api/monitoring/performance     # 接收性能数据
POST /api/monitoring/errors/batch    # 接收错误日志
POST /api/monitoring/errors/critical # 接收严重错误
POST /api/monitoring/alerts          # 接收性能警报
POST /api/monitoring/reports         # 接收综合报告
GET  /api/monitoring/stats           # 获取统计数据
GET  /api/monitoring/dashboard       # 获取仪表板数据
```

## 数据格式

### 分析事件格式
```javascript
{
  type: 'page_view',
  timestamp: 1640995200000,
  sessionId: 'session_123',
  userId: 'user_456',
  data: {
    pageName: 'home',
    pageParams: {},
    referrer: 'index'
  },
  deviceInfo: { /* 设备信息 */ }
}
```

### 性能数据格式
```javascript
{
  timestamp: 1640995200000,
  sessionId: 'perf_session_123',
  deviceInfo: { /* 设备信息 */ },
  metrics: {
    page_performance: {
      count: 10,
      min: 800,
      max: 3200,
      avg: 1500,
      p95: 2800
    }
  }
}
```

### 错误日志格式
```javascript
{
  id: 'error_123',
  timestamp: 1640995200000,
  sessionId: 'error_session_123',
  message: 'Network request failed',
  category: 'NETWORK',
  context: {
    type: 'network_error',
    source: 'request',
    currentPage: { route: 'home' }
  },
  stackTrace: ['line1', 'line2'],
  deviceInfo: { /* 设备信息 */ }
}
```

## 最佳实践

### 1. 性能优化
- 批量发送数据，减少网络请求
- 限制本地存储数据量
- 异步处理，避免阻塞主线程
- 智能采样，降低数据量

### 2. 隐私保护
- 不收集敏感个人信息
- 数据加密传输和存储
- 提供数据删除选项
- 遵循隐私政策

### 3. 错误处理
- 监控系统本身不应影响应用正常运行
- 优雅降级，监控失败时静默处理
- 避免无限递归错误
- 合理的重试机制

### 4. 数据质量
- 数据验证和清洗
- 异常值检测和过滤
- 数据完整性检查
- 定期数据校准

## 故障排除

### 常见问题

**Q: 监控数据没有上报**
A: 检查网络连接、API地址配置、数据格式是否正确

**Q: 性能监控影响应用性能**
A: 调整采样率、减少监控频率、优化数据处理逻辑

**Q: 错误日志过多**
A: 检查错误分类、调整日志级别、优化错误处理逻辑

**Q: 内存使用过高**
A: 检查数据清理策略、限制缓存大小、优化数据结构

### 调试方法

```javascript
// 启用调试模式
const { monitoringDashboard } = require('./monitoring/monitoring-dashboard');

// 获取监控状态
const status = monitoringDashboard.getStatus();
console.log('Monitoring status:', status);

// 获取实时数据
const realTimeData = monitoringDashboard.getRealTimeData();
console.log('Real-time data:', realTimeData);

// 手动生成报告
const report = monitoringDashboard.generateReport();
console.log('Manual report:', report);
```

## 更新日志

### v1.0.0 (2025-08-01)
- 初始版本发布
- 基础监控功能实现
- 用户行为分析
- 性能监控
- 错误日志收集
- 监控仪表板

---

**维护团队**: 康禾健康科技开发团队   
**文档版本**: 1.0.0  
**更新日期**: 2025年8月1日