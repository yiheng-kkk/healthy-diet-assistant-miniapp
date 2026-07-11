// 应用性能监控系统
class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
    this.observers = [];
    this.isMonitoring = false;
    this.alertThresholds = {
      pageLoadTime: 3000,    // 页面加载时间阈值 (ms)
      apiResponseTime: 5000, // API响应时间阈值 (ms)
      memoryUsage: 100,      // 内存使用阈值 (MB)
      errorRate: 0.05,       // 错误率阈值 (5%)
      crashRate: 0.01        // 崩溃率阈值 (1%)
    };
  }

  // 开始监控
  startMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    console.log('Performance monitoring started');
    
    // 监控页面性能
    this.monitorPagePerformance();
    
    // 监控网络请求
    this.monitorNetworkRequests();
    
    // 监控内存使用
    this.monitorMemoryUsage();
    
    // 监控错误和崩溃
    this.monitorErrors();
    
    // 定期收集和发送数据
    this.startDataCollection();
  }

  // 停止监控
  stopMonitoring() {
    this.isMonitoring = false;
    this.observers.forEach(observer => {
      if (observer.disconnect) observer.disconnect();
    });
    this.observers = [];
    console.log('Performance monitoring stopped');
  }

  // 监控页面性能
  monitorPagePerformance() {
    const originalPage = Page;
    const self = this;
    
    Page = function(pageConfig) {
      const originalOnLoad = pageConfig.onLoad || function() {};
      const originalOnShow = pageConfig.onShow || function() {};
      const originalOnReady = pageConfig.onReady || function() {};
      
      // 页面加载开始时间
      let loadStartTime;
      let showStartTime;
      
      pageConfig.onLoad = function(options) {
        loadStartTime = Date.now();
        const pageName = this.route || 'unknown';
        
        self.recordMetric('page_load_start', {
          pageName,
          timestamp: loadStartTime,
          options
        });
        
        return originalOnLoad.call(this, options);
      };
      
      pageConfig.onShow = function() {
        showStartTime = Date.now();
        const pageName = this.route || 'unknown';
        
        self.recordMetric('page_show_start', {
          pageName,
          timestamp: showStartTime
        });
        
        return originalOnShow.call(this);
      };
      
      pageConfig.onReady = function() {
        const readyTime = Date.now();
        const pageName = this.route || 'unknown';
        const loadTime = readyTime - loadStartTime;
        const showTime = readyTime - showStartTime;
        
        self.recordMetric('page_performance', {
          pageName,
          loadTime,
          showTime,
          readyTime,
          timestamp: readyTime
        });
        
        // 检查性能阈值
        if (loadTime > self.alertThresholds.pageLoadTime) {
          self.triggerAlert('slow_page_load', {
            pageName,
            loadTime,
            threshold: self.alertThresholds.pageLoadTime
          });
        }
        
        return originalOnReady.call(this);
      };
      
      return originalPage(pageConfig);
    };
  }

  // 监控网络请求
  monitorNetworkRequests() {
    const originalRequest = wx.request;
    const self = this;
    
    wx.request = function(options) {
      const startTime = Date.now();
      const url = options.url;
      
      const originalSuccess = options.success || function() {};
      const originalFail = options.fail || function() {};
      const originalComplete = options.complete || function() {};
      
      options.success = function(res) {
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        self.recordMetric('api_request', {
          url,
          method: options.method || 'GET',
          statusCode: res.statusCode,
          responseTime,
          success: true,
          timestamp: endTime
        });
        
        // 检查响应时间阈值
        if (responseTime > self.alertThresholds.apiResponseTime) {
          self.triggerAlert('slow_api_response', {
            url,
            responseTime,
            threshold: self.alertThresholds.apiResponseTime
          });
        }
        
        return originalSuccess.call(this, res);
      };
      
      options.fail = function(error) {
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        self.recordMetric('api_request', {
          url,
          method: options.method || 'GET',
          responseTime,
          success: false,
          error: error.errMsg,
          timestamp: endTime
        });
        
        self.triggerAlert('api_request_failed', {
          url,
          error: error.errMsg,
          responseTime
        });
        
        return originalFail.call(this, error);
      };
      
      return originalRequest.call(this, options);
    };
  }

  // 监控内存使用
  monitorMemoryUsage() {
    const self = this;
    
    // 定期检查内存使用情况
    const memoryCheckInterval = setInterval(() => {
      if (!this.isMonitoring) {
        clearInterval(memoryCheckInterval);
        return;
      }
      
      try {
        // 微信小程序没有直接的内存API，使用间接方法
        const pages = getCurrentPages();
        const pageCount = pages.length;
        
        // 估算内存使用情况
        const estimatedMemory = this.estimateMemoryUsage();
        
        self.recordMetric('memory_usage', {
          pageCount,
          estimatedMemory,
          timestamp: Date.now()
        });
        
        // 检查内存使用阈值
        if (estimatedMemory > self.alertThresholds.memoryUsage) {
          self.triggerAlert('high_memory_usage', {
            estimatedMemory,
            pageCount,
            threshold: self.alertThresholds.memoryUsage
          });
        }
        
      } catch (error) {
        console.error('Memory monitoring error:', error);
      }
    }, 30000); // 每30秒检查一次
    
    this.observers.push({ disconnect: () => clearInterval(memoryCheckInterval) });
  }

  // 估算内存使用情况
  estimateMemoryUsage() {
    try {
      // 基于页面栈、缓存数据等估算内存使用
      const pages = getCurrentPages();
      const pageCount = pages.length;
      
      // 获取本地存储使用情况
      const storageInfo = wx.getStorageInfoSync();
      const storageSize = storageInfo.currentSize;
      
      // 简单的内存使用估算公式
      const estimatedMemory = (pageCount * 5) + (storageSize / 1024) + 20; // MB
      
      return Math.round(estimatedMemory);
    } catch (error) {
      console.error('Failed to estimate memory usage:', error);
      return 0;
    }
  }

  // 监控错误和崩溃
  monitorErrors() {
    const self = this;
    
    // 监控应用级错误
    const originalOnError = App.onError || function() {};
    App.onError = function(error) {
      self.recordMetric('app_error', {
        error: error,
        timestamp: Date.now()
      });
      
      self.triggerAlert('app_error', {
        error: error
      });
      
      return originalOnError.call(this, error);
    };
    
    // 监控页面错误
    const originalOnPageNotFound = App.onPageNotFound || function() {};
    App.onPageNotFound = function(res) {
      self.recordMetric('page_not_found', {
        path: res.path,
        query: res.query,
        isEntryPage: res.isEntryPage,
        timestamp: Date.now()
      });
      
      return originalOnPageNotFound.call(this, res);
    };
  }

  // 记录性能指标
  recordMetric(metricName, data) {
    if (!this.metrics.has(metricName)) {
      this.metrics.set(metricName, []);
    }
    
    const metricData = {
      ...data,
      id: this.generateId(),
      timestamp: data.timestamp || Date.now()
    };
    
    this.metrics.get(metricName).push(metricData);
    
    // 限制每个指标的数据量
    const metricArray = this.metrics.get(metricName);
    if (metricArray.length > 100) {
      metricArray.splice(0, metricArray.length - 100);
    }
  }

  // 触发性能警报
  triggerAlert(alertType, data) {
    const alert = {
      type: alertType,
      data: data,
      timestamp: Date.now(),
      severity: this.getAlertSeverity(alertType)
    };
    
    console.warn('Performance Alert:', alert);
    
    // 记录警报
    this.recordMetric('performance_alert', alert);
    
    // 发送警报到服务器
    this.sendAlert(alert);
  }

  // 获取警报严重程度
  getAlertSeverity(alertType) {
    const severityMap = {
      'slow_page_load': 'medium',
      'slow_api_response': 'medium',
      'high_memory_usage': 'high',
      'api_request_failed': 'low',
      'app_error': 'high'
    };
    
    return severityMap[alertType] || 'low';
  }

  // 发送警报到服务器
  async sendAlert(alert) {
    try {
      await wx.request({
        url: 'https://api.kanghe-health.com/monitoring/alerts',
        method: 'POST',
        data: alert,
        header: {
          'Content-Type': 'application/json'
        }
      });
    } catch (error) {
      console.error('Failed to send alert:', error);
    }
  }

  // 开始数据收集
  startDataCollection() {
    const self = this;
    
    // 每5分钟发送一次性能数据
    const dataCollectionInterval = setInterval(() => {
      if (!this.isMonitoring) {
        clearInterval(dataCollectionInterval);
        return;
      }
      
      self.sendPerformanceData();
    }, 5 * 60 * 1000);
    
    this.observers.push({ disconnect: () => clearInterval(dataCollectionInterval) });
  }

  // 发送性能数据到服务器
  async sendPerformanceData() {
    try {
      const performanceData = this.generatePerformanceReport();
      
      await wx.request({
        url: 'https://api.kanghe-health.com/monitoring/performance',
        method: 'POST',
        data: performanceData,
        header: {
          'Content-Type': 'application/json'
        }
      });
      
      console.log('Performance data sent successfully');
      
      // 清理已发送的数据
      this.clearOldMetrics();
      
    } catch (error) {
      console.error('Failed to send performance data:', error);
    }
  }

  // 生成性能报告
  generatePerformanceReport() {
    const report = {
      timestamp: Date.now(),
      sessionId: this.generateSessionId(),
      deviceInfo: this.getDeviceInfo(),
      metrics: {}
    };
    
    // 汇总各类指标
    for (const [metricName, metricData] of this.metrics.entries()) {
      report.metrics[metricName] = this.aggregateMetrics(metricData);
    }
    
    return report;
  }

  // 聚合指标数据
  aggregateMetrics(metricData) {
    if (metricData.length === 0) return null;
    
    const values = metricData.map(item => {
      // 提取数值型数据进行聚合
      if (typeof item.loadTime === 'number') return item.loadTime;
      if (typeof item.responseTime === 'number') return item.responseTime;
      if (typeof item.estimatedMemory === 'number') return item.estimatedMemory;
      return 0;
    }).filter(val => val > 0);
    
    if (values.length === 0) {
      return {
        count: metricData.length,
        samples: metricData.slice(-5) // 最近5个样本
      };
    }
    
    return {
      count: metricData.length,
      min: Math.min(...values),
      max: Math.max(...values),
      avg: values.reduce((a, b) => a + b, 0) / values.length,
      p95: this.percentile(values, 0.95),
      samples: metricData.slice(-5)
    };
  }

  // 计算百分位数
  percentile(values, p) {
    const sorted = values.sort((a, b) => a - b);
    const index = Math.ceil(sorted.length * p) - 1;
    return sorted[index] || 0;
  }

  // 清理旧指标数据
  clearOldMetrics() {
    const cutoffTime = Date.now() - (60 * 60 * 1000); // 1小时前
    
    for (const [metricName, metricData] of this.metrics.entries()) {
      const filteredData = metricData.filter(item => item.timestamp > cutoffTime);
      this.metrics.set(metricName, filteredData);
    }
  }

  // 获取设备信息
  getDeviceInfo() {
    try {
      return wx.getSystemInfoSync();
    } catch (error) {
      return {};
    }
  }

  // 生成唯一ID
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // 生成会话ID
  generateSessionId() {
    return 'perf_session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // 获取当前性能统计
  getCurrentStats() {
    const stats = {
      isMonitoring: this.isMonitoring,
      metricsCount: this.metrics.size,
      totalDataPoints: 0,
      alerts: []
    };
    
    for (const [metricName, metricData] of this.metrics.entries()) {
      stats.totalDataPoints += metricData.length;
      
      if (metricName === 'performance_alert') {
        stats.alerts = metricData.slice(-10); // 最近10个警报
      }
    }
    
    return stats;
  }
}

// 创建全局实例
const performanceMonitor = new PerformanceMonitor();

module.exports = {
  performanceMonitor,
  
  // 便捷方法
  start: () => performanceMonitor.startMonitoring(),
  stop: () => performanceMonitor.stopMonitoring(),
  recordMetric: (name, data) => performanceMonitor.recordMetric(name, data),
  getStats: () => performanceMonitor.getCurrentStats(),
  generateReport: () => performanceMonitor.generatePerformanceReport()
};