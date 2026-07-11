// utils/interactionUtils.js
// 用户交互体验优化工具类

class InteractionUtils {
  
  /**
   * 页面转场动画配置
   */
  static getPageTransition(type = 'slide') {
    const transitions = {
      slide: {
        duration: 300,
        timingFunction: 'ease-out'
      },
      fade: {
        duration: 250,
        timingFunction: 'ease-in-out'
      },
      zoom: {
        duration: 350,
        timingFunction: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
      }
    }
    return transitions[type] || transitions.slide
  }

  /**
   * 显示加载状态
   */
  static showLoading(title = '加载中...', options = {}) {
    const defaultOptions = {
      title,
      mask: true,
      duration: 10000 // 10秒超时
    }
    
    wx.showLoading({ ...defaultOptions, ...options })
    
    // 自动超时处理
    if (options.timeout !== false) {
      setTimeout(() => {
        wx.hideLoading()
        if (options.onTimeout) {
          options.onTimeout()
        }
      }, options.duration || defaultOptions.duration)
    }
  }

  /**
   * 隐藏加载状态
   */
  static hideLoading() {
    wx.hideLoading()
  }

  /**
   * 显示操作反馈
   */
  static showFeedback(type, message, options = {}) {
    const feedbackTypes = {
      success: {
        title: message,
        icon: 'success',
        duration: 1500
      },
      error: {
        title: message,
        icon: 'error',
        duration: 2000
      },
      warning: {
        title: message,
        icon: 'none',
        duration: 2000
      },
      loading: {
        title: message,
        icon: 'loading',
        duration: 2000
      }
    }

    const config = { ...feedbackTypes[type], ...options }
    wx.showToast(config)
  }

  /**
   * 显示确认对话框
   */
  static showConfirm(options = {}) {
    return new Promise((resolve) => {
      const defaultOptions = {
        title: '确认',
        content: '确定要执行此操作吗？',
        showCancel: true,
        cancelText: '取消',
        confirmText: '确定',
        cancelColor: '#999999',
        confirmColor: '#1677FF'
      }

      wx.showModal({
        ...defaultOptions,
        ...options,
        success: (res) => {
          resolve({
            confirmed: res.confirm,
            cancelled: res.cancel
          })
        },
        fail: () => {
          resolve({
            confirmed: false,
            cancelled: true
          })
        }
      })
    })
  }

  /**
   * 显示操作菜单
   */
  static showActionSheet(items, options = {}) {
    return new Promise((resolve) => {
      wx.showActionSheet({
        itemList: items,
        itemColor: options.itemColor || '#333333',
        success: (res) => {
          resolve({
            selectedIndex: res.tapIndex,
            selectedItem: items[res.tapIndex],
            cancelled: false
          })
        },
        fail: () => {
          resolve({
            selectedIndex: -1,
            selectedItem: null,
            cancelled: true
          })
        }
      })
    })
  }

  /**
   * 触觉反馈
   */
  static hapticFeedback(type = 'light') {
    const feedbackTypes = {
      light: 'light',
      medium: 'medium', 
      heavy: 'heavy'
    }
    
    if (wx.vibrateShort) {
      wx.vibrateShort({
        type: feedbackTypes[type] || 'light'
      })
    }
  }

  /**
   * 防抖处理
   */
  static debounce(func, wait = 300) {
    let timeout
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout)
        func.apply(this, args)
      }
      clearTimeout(timeout)
      timeout = setTimeout(later, wait)
    }
  }

  /**
   * 节流处理
   */
  static throttle(func, limit = 300) {
    let inThrottle
    return function executedFunction(...args) {
      if (!inThrottle) {
        func.apply(this, args)
        inThrottle = true
        setTimeout(() => inThrottle = false, limit)
      }
    }
  }

  /**
   * 表单验证反馈
   */
  static showFieldError(fieldName, message, duration = 2000) {
    wx.showToast({
      title: `${fieldName}: ${message}`,
      icon: 'none',
      duration
    })
  }

  /**
   * 批量表单验证
   */
  static validateForm(formData, rules) {
    const errors = []
    
    Object.keys(rules).forEach(field => {
      const rule = rules[field]
      const value = formData[field]
      
      // 必填验证
      if (rule.required && (!value || value.toString().trim() === '')) {
        errors.push({
          field,
          message: rule.message || `${rule.label || field}不能为空`
        })
        return
      }
      
      // 长度验证
      if (value && rule.minLength && value.toString().length < rule.minLength) {
        errors.push({
          field,
          message: `${rule.label || field}长度不能少于${rule.minLength}个字符`
        })
      }
      
      if (value && rule.maxLength && value.toString().length > rule.maxLength) {
        errors.push({
          field,
          message: `${rule.label || field}长度不能超过${rule.maxLength}个字符`
        })
      }
      
      // 数值范围验证
      if (value && rule.min && parseFloat(value) < rule.min) {
        errors.push({
          field,
          message: `${rule.label || field}不能小于${rule.min}`
        })
      }
      
      if (value && rule.max && parseFloat(value) > rule.max) {
        errors.push({
          field,
          message: `${rule.label || field}不能大于${rule.max}`
        })
      }
      
      // 正则验证
      if (value && rule.pattern && !rule.pattern.test(value)) {
        errors.push({
          field,
          message: rule.patternMessage || `${rule.label || field}格式不正确`
        })
      }
      
      // 自定义验证
      if (value && rule.validator && typeof rule.validator === 'function') {
        const customResult = rule.validator(value, formData)
        if (customResult !== true) {
          errors.push({
            field,
            message: customResult || `${rule.label || field}验证失败`
          })
        }
      }
    })
    
    return {
      isValid: errors.length === 0,
      errors,
      firstError: errors[0] || null
    }
  }

  /**
   * 智能加载状态管理
   */
  static createLoadingManager() {
    let loadingCount = 0
    let loadingTimer = null
    
    return {
      show: (title = '加载中...', minDuration = 500) => {
        loadingCount++
        if (loadingCount === 1) {
          wx.showLoading({ title, mask: true })
          
          // 最小显示时间，避免闪烁
          loadingTimer = setTimeout(() => {
            loadingTimer = null
          }, minDuration)
        }
      },
      
      hide: () => {
        loadingCount = Math.max(0, loadingCount - 1)
        if (loadingCount === 0) {
          if (loadingTimer) {
            setTimeout(() => {
              if (loadingCount === 0) {
                wx.hideLoading()
              }
            }, loadingTimer)
          } else {
            wx.hideLoading()
          }
        }
      },
      
      reset: () => {
        loadingCount = 0
        if (loadingTimer) {
          clearTimeout(loadingTimer)
          loadingTimer = null
        }
        wx.hideLoading()
      }
    }
  }

  /**
   * 页面状态管理
   */
  static createPageState() {
    return {
      loading: false,
      error: null,
      empty: false,
      refreshing: false
    }
  }

  /**
   * 网络状态检查
   */
  static checkNetworkStatus() {
    return new Promise((resolve) => {
      wx.getNetworkType({
        success: (res) => {
          resolve({
            isConnected: res.networkType !== 'none',
            networkType: res.networkType,
            isWifi: res.networkType === 'wifi'
          })
        },
        fail: () => {
          resolve({
            isConnected: false,
            networkType: 'unknown',
            isWifi: false
          })
        }
      })
    })
  }

  /**
   * 优雅的错误处理
   */
  static handleError(error, context = '') {
    console.error(`${context} 错误:`, error)
    
    let message = '操作失败，请重试'
    
    if (error.message) {
      if (error.message.includes('network')) {
        message = '网络连接失败，请检查网络设置'
      } else if (error.message.includes('timeout')) {
        message = '请求超时，请重试'
      } else if (error.message.includes('unauthorized')) {
        message = '登录已过期，请重新登录'
      } else {
        message = error.message
      }
    }
    
    this.showFeedback('error', message)
    
    return {
      handled: true,
      message
    }
  }

  /**
   * 页面性能监控
   */
  static createPerformanceMonitor(pageName) {
    const startTime = Date.now()
    
    return {
      markLoadComplete: () => {
        const loadTime = Date.now() - startTime
        console.log(`页面 ${pageName} 加载耗时: ${loadTime}ms`)
        
        if (loadTime > 3000) {
          console.warn(`页面 ${pageName} 加载较慢: ${loadTime}ms`)
        }
        
        return loadTime
      },
      
      markInteraction: (actionName) => {
        const interactionTime = Date.now() - startTime
        console.log(`页面 ${pageName} 交互 ${actionName} 耗时: ${interactionTime}ms`)
        return interactionTime
      }
    }
  }
}

module.exports = InteractionUtils