// utils/performanceMonitor.js
// 性能监控工具

class PerformanceMonitor {
  constructor() {
    this.metrics = new Map()
    this.pageLoadTimes = new Map()
    this.apiRequestTimes = new Map()
    this.memoryUsage = []
    this.isMonitoring = false
  }

  /**
   * 开始监控
   */
  startMonitoring() {
    if (this.isMonitoring) return
    
    this.isMonitoring = true
    console.log('Performance monitoring started')
    
    // 定期收集内存使用情况
    this.memoryInterval = setInterval(() => {
      this.collectMemoryUsage()
    }, 30000) // 每30秒收集一次
  }

  /**
   * 停止监控
   */
  stopMonitoring() {
    if (!this.isMonitoring) return
    
    this.isMonitoring = false
    
    if (this.memoryInterval) {
      clearInterval(this.memoryInterval)
      this.memoryInterval = null
    }
    
    console.log('Performance monitoring stopped')
  }

  /**
   * 记录页面加载开始时间
   * @param {string} pageName 页面名称
   */
  markPageLoadStart(pageName) {
    const startTime = Date.now()
    this.pageLoadTimes.set(`${pageName}_start`, startTime)
    console.log(`Page load start: ${pageName}`)
  }

  /**
   * 记录页面加载结束时间
   * @param {string} pageName 页面名称
   */
  markPageLoadEnd(pageName) {
    const endTime = Date.now()
    const startTime = this.pageLoadTimes.get(`${pageName}_start`)
    
    if (startTime) {
      const loadTime = endTime - startTime
      this.pageLoadTimes.set(pageName, loadTime)
      console.log(`Page load time: ${pageName} - ${loadTime}ms`)
      
      // 记录到指标中
      this.recordMetric('pageLoad', pageName, loadTime)
      
      // 如果加载时间过长，发出警告
      if (loadTime > 3000) {
        console.warn(`Slow page load detected: ${pageName} took ${loadTime}ms`)
      }
    }
  }

  /**
   * 记录API请求开始时间
   * @param {string} url API地址
   * @param {string} requestId 请求ID
   */
  markApiRequestStart(url, requestId) {
    const startTime = Date.now()
    this.apiRequestTimes.set(`${requestId}_start`, startTime)
    this.apiRequestTimes.set(`${requestId}_url`, url)
  }

  /**
   * 记录API请求结束时间
   * @param {string} requestId 请求ID
   * @param {boolean} success 是否成功
   */
  markApiRequestEnd(requestId, success = true) {
    const endTime = Date.now()
    const startTime = this.apiRequestTimes.get(`${requestId}_start`)
    const url = this.apiRequestTimes.get(`${requestId}_url`)
    
    if (startTime && url) {
      const requestTime = endTime - startTime
      console.log(`API request time: ${url} - ${requestTime}ms (${success ? 'success' : 'failed'})`)
      
      // 记录到指标中
      this.recordMetric('apiRequest', url, requestTime, { success })
      
      // 清理临时数据
      this.apiRequestTimes.delete(`${requestId}_start`)
      this.apiRequestTimes.delete(`${requestId}_url`)
      
      // 如果请求时间过长，发出警告
      if (requestTime > 5000) {
        console.warn(`Slow API request detected: ${url} took ${requestTime}ms`)
      }
    }
  }

  /**
   * 记录自定义指标
   * @param {string} category 指标分类
   * @param {string} name 指标名称
   * @param {number} value 指标值
   * @param {Object} metadata 元数据
   */
  recordMetric(category, name, value, metadata = {}) {
    const key = `${category}_${name}`
    
    if (!this.metrics.has(key)) {
      this.metrics.set(key, {
        category,
        name,
        values: [],
        count: 0,
        sum: 0,
        min: Infinity,
        max: -Infinity,
        avg: 0
      })
    }
    
    const metric = this.metrics.get(key)
    metric.values.push({ value, timestamp: Date.now(), metadata })
    metric.count++
    metric.sum += value
    metric.min = Math.min(metric.min, value)
    metric.max = Math.max(metric.max, value)
    metric.avg = metric.sum / metric.count
    
    // 只保留最近100个值
    if (metric.values.length > 100) {
      metric.values.shift()
    }
  }

  /**
   * 收集内存使用情况
   */
  collectMemoryUsage() {
    try {
      // 使用新的API组合
      const deviceInfo = wx.getDeviceInfo ? wx.getDeviceInfo() : {};
      const appBaseInfo = wx.getAppBaseInfo ? wx.getAppBaseInfo() : {};
      
      const memoryInfo = {
        timestamp: Date.now(),
        platform: deviceInfo.platform || 'unknown',
        system: deviceInfo.system || 'unknown',
        version: appBaseInfo.version || 'unknown',
        SDKVersion: appBaseInfo.SDKVersion || 'unknown'
      }
      
      this.memoryUsage.push(memoryInfo)
      
      // 只保留最近50条记录
      if (this.memoryUsage.length > 50) {
        this.memoryUsage.shift()
      }
    } catch (error) {
      console.error('Failed to collect memory usage:', error)
    }
  }

  /**
   * 获取性能报告
   * @returns {Object} 性能报告
   */
  getPerformanceReport() {
    const report = {
      timestamp: Date.now(),
      pageLoadMetrics: {},
      apiRequestMetrics: {},
      customMetrics: {},
      memoryUsage: this.memoryUsage.slice(-10), // 最近10条内存记录
      summary: {
        totalMetrics: this.metrics.size,
        monitoringDuration: this.isMonitoring ? Date.now() - (this.memoryUsage[0]?.timestamp || Date.now()) : 0
      }
    }
    
    // 整理指标数据
    this.metrics.forEach((metric, key) => {
      const [category] = key.split('_')
      
      if (category === 'pageLoad') {
        report.pageLoadMetrics[metric.name] = {
          count: metric.count,
          avg: Math.round(metric.avg),
          min: metric.min,
          max: metric.max,
          recent: metric.values.slice(-5).map(v => v.value)
        }
      } else if (category === 'apiRequest') {
        report.apiRequestMetrics[metric.name] = {
          count: metric.count,
          avg: Math.round(metric.avg),
          min: metric.min,
          max: metric.max,
          successRate: this.calculateSuccessRate(metric.values)
        }
      } else {
        report.customMetrics[key] = {
          count: metric.count,
          avg: Math.round(metric.avg),
          min: metric.min,
          max: metric.max
        }
      }
    })
    
    return report
  }

  /**
   * 计算成功率
   * @param {Array} values 值数组
   * @returns {number} 成功率百分比
   */
  calculateSuccessRate(values) {
    if (values.length === 0) return 0
    
    const successCount = values.filter(v => v.metadata?.success !== false).length
    return Math.round((successCount / values.length) * 100)
  }

  /**
   * 清除所有指标
   */
  clearMetrics() {
    this.metrics.clear()
    this.pageLoadTimes.clear()
    this.apiRequestTimes.clear()
    this.memoryUsage = []
    console.log('Performance metrics cleared')
  }

  /**
   * 导出性能数据
   * @returns {string} JSON格式的性能数据
   */
  exportData() {
    const data = {
      metrics: Array.from(this.metrics.entries()),
      memoryUsage: this.memoryUsage,
      exportTime: Date.now()
    }
    
    return JSON.stringify(data, null, 2)
  }

  /**
   * 获取性能建议
   * @returns {Array} 性能优化建议
   */
  getPerformanceSuggestions() {
    const suggestions = []
    
    // 检查页面加载时间
    this.metrics.forEach((metric, key) => {
      if (key.startsWith('pageLoad_') && metric.avg > 2000) {
        suggestions.push({
          type: 'pageLoad',
          message: `页面 ${metric.name} 平均加载时间过长 (${Math.round(metric.avg)}ms)，建议优化`,
          severity: metric.avg > 5000 ? 'high' : 'medium'
        })
      }
      
      if (key.startsWith('apiRequest_') && metric.avg > 3000) {
        suggestions.push({
          type: 'apiRequest',
          message: `API ${metric.name} 平均响应时间过长 (${Math.round(metric.avg)}ms)，建议优化`,
          severity: metric.avg > 8000 ? 'high' : 'medium'
        })
      }
    })
    
    return suggestions
  }
}

// 创建全局性能监控器实例
const performanceMonitor = new PerformanceMonitor()

module.exports = performanceMonitor