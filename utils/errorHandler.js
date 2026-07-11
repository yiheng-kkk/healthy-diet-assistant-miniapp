// utils/errorHandler.js
// 全局错误处理器

class ErrorHandler {
  constructor() {
    this.errorLog = []
    this.maxLogSize = 100
    this.errorTypes = {
      NETWORK_ERROR: 'network',
      API_ERROR: 'api',
      VALIDATION_ERROR: 'validation',
      BUSINESS_ERROR: 'business',
      SYSTEM_ERROR: 'system',
      USER_ERROR: 'user'
    }
  }

  /**
   * 处理错误
   * @param {Error|Object} error 错误对象
   * @param {Object} context 错误上下文
   */
  handleError(error, context = {}) {
    const errorInfo = this.parseError(error, context)
    
    // 记录错误日志
    this.logError(errorInfo)
    
    // 根据错误类型显示不同的用户提示
    this.showUserFriendlyMessage(errorInfo)
    
    // 上报错误（如果需要）
    this.reportError(errorInfo)
    
    return errorInfo
  }

  /**
   * 解析错误信息
   * @param {Error|Object} error 错误对象
   * @param {Object} context 错误上下文
   * @returns {Object} 解析后的错误信息
   */
  parseError(error, context) {
    const errorInfo = {
      id: this.generateErrorId(),
      timestamp: Date.now(),
      type: this.errorTypes.SYSTEM_ERROR,
      message: '未知错误',
      originalError: error,
      context,
      stack: null,
      userAgent: this.getUserAgent()
    }

    if (error instanceof Error) {
      errorInfo.message = error.message
      errorInfo.stack = error.stack
      errorInfo.name = error.name
    } else if (typeof error === 'object' && error !== null) {
      errorInfo.message = error.message || error.msg || error.errMsg || '操作失败'
      errorInfo.code = error.code || error.errCode
      errorInfo.type = this.determineErrorType(error)
    } else if (typeof error === 'string') {
      errorInfo.message = error
    }

    return errorInfo
  }

  /**
   * 确定错误类型
   * @param {Object} error 错误对象
   * @returns {string} 错误类型
   */
  determineErrorType(error) {
    // 网络错误
    if (error.errMsg && error.errMsg.includes('request:fail')) {
      return this.errorTypes.NETWORK_ERROR
    }
    
    // API错误
    if (error.statusCode || error.code) {
      const code = error.statusCode || error.code
      if (code >= 400 && code < 500) {
        return this.errorTypes.API_ERROR
      } else if (code >= 500) {
        return this.errorTypes.SYSTEM_ERROR
      }
    }
    
    // 业务错误
    if (error.businessCode || error.bizCode) {
      return this.errorTypes.BUSINESS_ERROR
    }
    
    // 验证错误
    if (error.validationErrors || error.fieldErrors) {
      return this.errorTypes.VALIDATION_ERROR
    }
    
    return this.errorTypes.SYSTEM_ERROR
  }

  /**
   * 显示用户友好的错误消息
   * @param {Object} errorInfo 错误信息
   */
  showUserFriendlyMessage(errorInfo) {
    let title = '提示'
    let content = errorInfo.message
    let showCancel = false
    
    switch (errorInfo.type) {
      case this.errorTypes.NETWORK_ERROR:
        title = '网络异常'
        content = '网络连接失败，请检查网络设置后重试'
        showCancel = true
        break
        
      case this.errorTypes.API_ERROR:
        title = '服务异常'
        content = '服务暂时不可用，请稍后重试'
        break
        
      case this.errorTypes.VALIDATION_ERROR:
        title = '输入错误'
        content = this.formatValidationMessage(errorInfo.originalError)
        break
        
      case this.errorTypes.BUSINESS_ERROR:
        title = '操作失败'
        // 业务错误通常有明确的错误消息，直接显示
        break
        
      case this.errorTypes.USER_ERROR:
        title = '提示'
        // 用户错误通常是操作提示，直接显示
        break
        
      default:
        title = '系统错误'
        content = '系统出现异常，请稍后重试'
    }

    // 显示错误提示
    if (errorInfo.type === this.errorTypes.NETWORK_ERROR || 
        errorInfo.type === this.errorTypes.SYSTEM_ERROR) {
      wx.showModal({
        title,
        content,
        showCancel,
        confirmText: '确定',
        cancelText: '取消'
      })
    } else {
      wx.showToast({
        title: content,
        icon: 'none',
        duration: 3000
      })
    }
  }

  /**
   * 格式化验证错误消息
   * @param {Object} error 验证错误
   * @returns {string} 格式化后的消息
   */
  formatValidationMessage(error) {
    if (error.validationErrors && Array.isArray(error.validationErrors)) {
      return error.validationErrors.map(err => err.message).join('；')
    }
    
    if (error.fieldErrors) {
      const messages = Object.values(error.fieldErrors).flat()
      return messages.join('；')
    }
    
    return error.message || '输入信息有误，请检查后重试'
  }

  /**
   * 记录错误日志
   * @param {Object} errorInfo 错误信息
   */
  logError(errorInfo) {
    console.error('Error logged:', errorInfo)
    
    this.errorLog.push(errorInfo)
    
    // 限制日志大小
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog.shift()
    }
    
    // 持久化关键错误日志
    if (errorInfo.type === this.errorTypes.SYSTEM_ERROR || 
        errorInfo.type === this.errorTypes.NETWORK_ERROR) {
      this.persistErrorLog(errorInfo)
    }
  }

  /**
   * 持久化错误日志
   * @param {Object} errorInfo 错误信息
   */
  persistErrorLog(errorInfo) {
    try {
      const persistedLogs = wx.getStorageSync('error_logs') || []
      persistedLogs.push({
        id: errorInfo.id,
        timestamp: errorInfo.timestamp,
        type: errorInfo.type,
        message: errorInfo.message,
        context: errorInfo.context
      })
      
      // 只保留最近50条持久化日志
      if (persistedLogs.length > 50) {
        persistedLogs.splice(0, persistedLogs.length - 50)
      }
      
      wx.setStorageSync('error_logs', persistedLogs)
    } catch (error) {
      console.error('Failed to persist error log:', error)
    }
  }

  /**
   * 上报错误
   * @param {Object} errorInfo 错误信息
   */
  reportError(errorInfo) {
    // 只上报系统错误和网络错误
    if (errorInfo.type !== this.errorTypes.SYSTEM_ERROR && 
        errorInfo.type !== this.errorTypes.NETWORK_ERROR) {
      return
    }
    
    try {
      // 这里可以集成错误上报服务，如微信小程序的错误上报
      wx.reportAnalytics('error_occurred', {
        error_id: errorInfo.id,
        error_type: errorInfo.type,
        error_message: errorInfo.message,
        page_path: getCurrentPages().pop()?.route || 'unknown'
      })
    } catch (error) {
      console.error('Failed to report error:', error)
    }
  }

  /**
   * 生成错误ID
   * @returns {string} 错误ID
   */
  generateErrorId() {
    return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * 获取用户代理信息
   * @returns {Object} 用户代理信息
   */
  getUserAgent() {
    return new Promise((resolve) => {
      try {
        // 使用新的API组合
        const deviceInfo = wx.getDeviceInfo();
        const appBaseInfo = wx.getAppBaseInfo();
        
        resolve({
          platform: deviceInfo.platform,
          system: deviceInfo.system,
          version: appBaseInfo.version,
          SDKVersion: appBaseInfo.SDKVersion,
          brand: deviceInfo.brand,
          model: deviceInfo.model
        });
      } catch (error) {
        console.warn('新API不可用，降级到旧API:', error);
        // 降级到旧API
        if (wx.getSystemInfo) {
          wx.getSystemInfo({
            success: (res) => {
              resolve({
                platform: res.platform,
                system: res.system,
                version: res.version,
                SDKVersion: res.SDKVersion,
                brand: res.brand,
                model: res.model
              })
            },
            fail: () => {
              resolve({})
            }
          });
        } else {
          // 最后降级到同步API（已废弃但兼容）
          try {
            const systemInfo = wx.getSystemInfoSync()
            resolve({
              platform: systemInfo.platform,
              system: systemInfo.system,
              version: systemInfo.version,
              SDKVersion: systemInfo.SDKVersion,
              brand: systemInfo.brand,
              model: systemInfo.model
            })
          } catch (error) {
            resolve({})
          }
        }
      }
    })
  }

  /**
   * 获取错误日志
   * @param {number} limit 限制数量
   * @returns {Array} 错误日志数组
   */
  getErrorLogs(limit = 20) {
    return this.errorLog.slice(-limit)
  }

  /**
   * 获取持久化的错误日志
   * @returns {Array} 持久化错误日志数组
   */
  getPersistedErrorLogs() {
    try {
      return wx.getStorageSync('error_logs') || []
    } catch (error) {
      console.error('Failed to get persisted error logs:', error)
      return []
    }
  }

  /**
   * 清除错误日志
   */
  clearErrorLogs() {
    this.errorLog = []
    try {
      wx.removeStorageSync('error_logs')
    } catch (error) {
      console.error('Failed to clear persisted error logs:', error)
    }
  }

  /**
   * 创建错误边界
   * @param {Function} fn 要执行的函数
   * @param {Object} context 错误上下文
   * @returns {Function} 包装后的函数
   */
  createErrorBoundary(fn, context = {}) {
    return async (...args) => {
      try {
        return await fn.apply(this, args)
      } catch (error) {
        this.handleError(error, {
          ...context,
          functionName: fn.name,
          arguments: args
        })
        throw error
      }
    }
  }

  /**
   * 获取错误统计
   * @returns {Object} 错误统计信息
   */
  getErrorStats() {
    const stats = {
      total: this.errorLog.length,
      byType: {},
      recent: this.errorLog.slice(-10),
      timeRange: {
        earliest: null,
        latest: null
      }
    }
    
    this.errorLog.forEach(error => {
      // 按类型统计
      stats.byType[error.type] = (stats.byType[error.type] || 0) + 1
      
      // 时间范围
      if (!stats.timeRange.earliest || error.timestamp < stats.timeRange.earliest) {
        stats.timeRange.earliest = error.timestamp
      }
      if (!stats.timeRange.latest || error.timestamp > stats.timeRange.latest) {
        stats.timeRange.latest = error.timestamp
      }
    })
    
    return stats
  }
}

// 创建全局错误处理器实例
const errorHandler = new ErrorHandler()

module.exports = errorHandler