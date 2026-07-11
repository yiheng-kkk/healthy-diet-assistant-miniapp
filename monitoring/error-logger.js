// 错误日志收集和分析系统
class ErrorLogger {
  constructor() {
    this.errors = [];
    this.maxErrors = 200; // 最大错误数量
    this.isEnabled = true;
    this.sessionId = this.generateSessionId();
    this.deviceInfo = this.getDeviceInfo();
    this.errorCategories = {
      NETWORK: 'network',
      API: 'api',
      UI: 'ui',
      DATA: 'data',
      SYSTEM: 'system',
      UNKNOWN: 'unknown'
    };
  }

  // 初始化错误监控
  init() {
    this.setupGlobalErrorHandlers();
    this.setupNetworkErrorHandling();
    this.setupPromiseRejectionHandling();
    console.log('Error logging initialized');
  }

  // 设置全局错误处理器
  setupGlobalErrorHandlers() {
    const self = this;
    
    // 应用级错误处理
    const originalAppOnError = App.onError;
    App.onError = function(error) {
      self.logError(error, {
        type: 'app_error',
        source: 'global',
        category: self.errorCategories.SYSTEM
      });
      
      if (originalAppOnError) {
        return originalAppOnError.call(this, error);
      }
    };
    
    // 页面未找到错误
    const originalOnPageNotFound = App.onPageNotFound;
    App.onPageNotFound = function(res) {
      self.logError(new Error(`Page not found: ${res.path}`), {
        type: 'page_not_found',
        source: 'navigation',
        category: self.errorCategories.UI,
        details: res
      });
      
      if (originalOnPageNotFound) {
        return originalOnPageNotFound.call(this, res);
      }
    };
  }

  // 设置网络错误处理
  setupNetworkErrorHandling() {
    const self = this;
    const originalRequest = wx.request;
    
    wx.request = function(options) {
      const originalFail = options.fail || function() {};
      
      options.fail = function(error) {
        self.logError(new Error(`Network request failed: ${error.errMsg}`), {
          type: 'network_error',
          source: 'request',
          category: self.errorCategories.NETWORK,
          details: {
            url: options.url,
            method: options.method || 'GET',
            error: error.errMsg
          }
        });
        
        return originalFail.call(this, error);
      };
      
      return originalRequest.call(this, options);
    };
  }

  // 设置Promise拒绝处理
  setupPromiseRejectionHandling() {
    const self = this;
    
    // 监听未处理的Promise拒绝
    const originalOnUnhandledRejection = App.onUnhandledRejection;
    App.onUnhandledRejection = function(res) {
      self.logError(res.reason, {
        type: 'unhandled_rejection',
        source: 'promise',
        category: self.errorCategories.SYSTEM,
        details: {
          reason: res.reason,
          promise: res.promise
        }
      });
      
      if (originalOnUnhandledRejection) {
        return originalOnUnhandledRejection.call(this, res);
      }
    };
  }

  // 记录错误
  logError(error, context = {}) {
    if (!this.isEnabled) return;
    
    try {
      const errorInfo = this.parseError(error);
      const errorLog = {
        id: this.generateErrorId(),
        timestamp: Date.now(),
        sessionId: this.sessionId,
        ...errorInfo,
        context: {
          ...context,
          currentPage: this.getCurrentPage(),
          userAgent: this.deviceInfo.system,
          appVersion: '1.0.0'
        },
        deviceInfo: this.deviceInfo,
        stackTrace: this.getStackTrace(error),
        breadcrumbs: this.getBreadcrumbs()
      };
      
      // 添加到错误列表
      this.errors.push(errorLog);
      
      // 限制错误数量
      if (this.errors.length > this.maxErrors) {
        this.errors = this.errors.slice(-this.maxErrors);
      }
      
      // 立即发送严重错误
      if (this.isCriticalError(errorLog)) {
        this.sendErrorImmediately(errorLog);
      }
      
      // 输出到控制台
      console.error('Error logged:', errorLog);
      
    } catch (logError) {
      console.error('Failed to log error:', logError);
    }
  }

  // 解析错误信息
  parseError(error) {
    if (typeof error === 'string') {
      return {
        message: error,
        type: 'string_error',
        category: this.errorCategories.UNKNOWN
      };
    }
    
    if (error instanceof Error) {
      return {
        message: error.message,
        name: error.name,
        type: 'error_object',
        category: this.categorizeError(error)
      };
    }
    
    if (typeof error === 'object') {
      return {
        message: error.errMsg || JSON.stringify(error),
        type: 'object_error',
        category: this.categorizeError(error)
      };
    }
    
    return {
      message: String(error),
      type: 'unknown_error',
      category: this.errorCategories.UNKNOWN
    };
  }

  // 错误分类
  categorizeError(error) {
    const message = error.message || error.errMsg || '';
    
    if (message.includes('network') || message.includes('request') || message.includes('timeout')) {
      return this.errorCategories.NETWORK;
    }
    
    if (message.includes('api') || message.includes('server') || message.includes('response')) {
      return this.errorCategories.API;
    }
    
    if (message.includes('page') || message.includes('component') || message.includes('render')) {
      return this.errorCategories.UI;
    }
    
    if (message.includes('data') || message.includes('parse') || message.includes('json')) {
      return this.errorCategories.DATA;
    }
    
    return this.errorCategories.UNKNOWN;
  }

  // 获取堆栈跟踪
  getStackTrace(error) {
    if (error && error.stack) {
      return error.stack.split('\n').slice(0, 10); // 限制堆栈深度
    }
    
    // 尝试生成当前堆栈
    try {
      throw new Error();
    } catch (e) {
      return e.stack ? e.stack.split('\n').slice(2, 12) : [];
    }
  }

  // 获取面包屑导航
  getBreadcrumbs() {
    try {
      const pages = getCurrentPages();
      return pages.map(page => ({
        route: page.route,
        options: page.options,
        timestamp: Date.now()
      })).slice(-5); // 最近5个页面
    } catch (error) {
      return [];
    }
  }

  // 获取当前页面信息
  getCurrentPage() {
    try {
      const pages = getCurrentPages();
      const currentPage = pages[pages.length - 1];
      return {
        route: currentPage.route,
        options: currentPage.options
      };
    } catch (error) {
      return null;
    }
  }

  // 判断是否为严重错误
  isCriticalError(errorLog) {
    const criticalKeywords = ['crash', 'fatal', 'critical', 'system'];
    const message = errorLog.message.toLowerCase();
    
    return criticalKeywords.some(keyword => message.includes(keyword)) ||
           errorLog.category === this.errorCategories.SYSTEM;
  }

  // 立即发送错误
  async sendErrorImmediately(errorLog) {
    try {
      await wx.request({
        url: 'https://api.kanghe-health.com/monitoring/errors/critical',
        method: 'POST',
        data: {
          error: errorLog,
          priority: 'high'
        },
        header: {
          'Content-Type': 'application/json'
        }
      });
    } catch (error) {
      console.error('Failed to send critical error:', error);
    }
  }

  // 批量发送错误日志
  async sendErrorLogs() {
    if (this.errors.length === 0) return;
    
    try {
      const logsToSend = [...this.errors];
      
      const response = await wx.request({
        url: 'https://api.kanghe-health.com/monitoring/errors/batch',
        method: 'POST',
        data: {
          errors: logsToSend,
          sessionId: this.sessionId,
          timestamp: Date.now()
        },
        header: {
          'Content-Type': 'application/json'
        }
      });
      
      if (response.statusCode === 200) {
        console.log(`Successfully sent ${logsToSend.length} error logs`);
        this.errors = []; // 清空已发送的错误
        return true;
      } else {
        throw new Error(`Server returned status ${response.statusCode}`);
      }
      
    } catch (error) {
      console.error('Failed to send error logs:', error);
      return false;
    }
  }

  // 生成错误统计报告
  generateErrorReport() {
    const now = Date.now();
    const oneHourAgo = now - (60 * 60 * 1000);
    const oneDayAgo = now - (24 * 60 * 60 * 1000);
    
    const recentErrors = this.errors.filter(error => error.timestamp > oneHourAgo);
    const dailyErrors = this.errors.filter(error => error.timestamp > oneDayAgo);
    
    // 按类别统计
    const categoryStats = {};
    dailyErrors.forEach(error => {
      const category = error.category || 'unknown';
      categoryStats[category] = (categoryStats[category] || 0) + 1;
    });
    
    // 按页面统计
    const pageStats = {};
    dailyErrors.forEach(error => {
      const page = error.context?.currentPage?.route || 'unknown';
      pageStats[page] = (pageStats[page] || 0) + 1;
    });
    
    // 最频繁的错误
    const errorFrequency = {};
    dailyErrors.forEach(error => {
      const key = error.message.substring(0, 100); // 截取前100个字符作为key
      errorFrequency[key] = (errorFrequency[key] || 0) + 1;
    });
    
    const topErrors = Object.entries(errorFrequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([message, count]) => ({ message, count }));
    
    return {
      summary: {
        totalErrors: this.errors.length,
        recentErrors: recentErrors.length,
        dailyErrors: dailyErrors.length,
        errorRate: dailyErrors.length / Math.max(1, this.getTotalEvents())
      },
      categories: categoryStats,
      pages: pageStats,
      topErrors,
      deviceInfo: this.deviceInfo,
      sessionId: this.sessionId,
      timestamp: now
    };
  }

  // 获取总事件数（估算）
  getTotalEvents() {
    // 这里应该从分析系统获取总事件数，暂时使用估算值
    return Math.max(100, this.errors.length * 20);
  }

  // 清理旧错误日志
  cleanup() {
    const cutoffTime = Date.now() - (7 * 24 * 60 * 60 * 1000); // 7天前
    this.errors = this.errors.filter(error => error.timestamp > cutoffTime);
  }

  // 获取错误统计
  getErrorStats() {
    return {
      totalErrors: this.errors.length,
      isEnabled: this.isEnabled,
      sessionId: this.sessionId,
      recentErrors: this.errors.slice(-10) // 最近10个错误
    };
  }

  // 启用/禁用错误日志
  setEnabled(enabled) {
    this.isEnabled = enabled;
  }

  // 生成错误ID
  generateErrorId() {
    return 'error_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // 生成会话ID
  generateSessionId() {
    return 'error_session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // 获取设备信息
  getDeviceInfo() {
    try {
      return wx.getSystemInfoSync();
    } catch (error) {
      return {};
    }
  }

  // 手动记录自定义错误
  recordCustomError(message, details = {}) {
    this.logError(new Error(message), {
      type: 'custom_error',
      source: 'manual',
      category: details.category || this.errorCategories.UNKNOWN,
      details
    });
  }

  // 记录警告
  recordWarning(message, details = {}) {
    this.logError(new Error(message), {
      type: 'warning',
      source: 'manual',
      category: details.category || this.errorCategories.UNKNOWN,
      severity: 'warning',
      details
    });
  }
}

// 创建全局实例
const errorLogger = new ErrorLogger();

module.exports = {
  errorLogger,
  
  // 便捷方法
  init: () => errorLogger.init(),
  logError: (error, context) => errorLogger.logError(error, context),
  recordCustomError: (message, details) => errorLogger.recordCustomError(message, details),
  recordWarning: (message, details) => errorLogger.recordWarning(message, details),
  
  // 数据方法
  sendLogs: () => errorLogger.sendErrorLogs(),
  generateReport: () => errorLogger.generateErrorReport(),
  getStats: () => errorLogger.getErrorStats(),
  cleanup: () => errorLogger.cleanup(),
  
  // 配置方法
  setEnabled: (enabled) => errorLogger.setEnabled(enabled)
};