// utils/networkManager.js
// 网络状态管理器

const errorHandler = require('./errorHandler')
const cacheManager = require('./cacheManager')

class NetworkManager {
  constructor() {
    this.isOnline = true
    this.networkType = 'unknown'
    this.listeners = []
    this.offlineQueue = []
    this.retryAttempts = 3
    this.retryDelay = 1000
  }

  /**
   * 初始化网络监听
   */
  init() {
    this.checkNetworkStatus()
    this.setupNetworkListeners()
  }

  /**
   * 检查网络状态
   */
  checkNetworkStatus() {
    wx.getNetworkType({
      success: (res) => {
        const wasOnline = this.isOnline
        this.networkType = res.networkType
        this.isOnline = res.networkType !== 'none'
        
        if (!wasOnline && this.isOnline) {
          // 从离线恢复到在线
          this.handleNetworkRestore()
        } else if (wasOnline && !this.isOnline) {
          // 从在线变为离线
          this.handleNetworkLoss()
        }
        
        this.notifyListeners({
          isOnline: this.isOnline,
          networkType: this.networkType
        })
      },
      fail: (error) => {
        console.error('Failed to get network type:', error)
        this.isOnline = false
        this.networkType = 'none'
      }
    })
  }

  /**
   * 设置网络状态监听器
   */
  setupNetworkListeners() {
    // 监听网络状态变化
    wx.onNetworkStatusChange((res) => {
      const wasOnline = this.isOnline
      this.isOnline = res.isConnected
      this.networkType = res.networkType
      
      if (!wasOnline && this.isOnline) {
        this.handleNetworkRestore()
      } else if (wasOnline && !this.isOnline) {
        this.handleNetworkLoss()
      }
      
      this.notifyListeners({
        isOnline: this.isOnline,
        networkType: this.networkType
      })
    })
  }

  /**
   * 处理网络恢复
   */
  handleNetworkRestore() {
    console.log('Network restored')
    
    wx.showToast({
      title: '网络已恢复',
      icon: 'success',
      duration: 2000
    })
    
    // 处理离线队列
    this.processOfflineQueue()
  }

  /**
   * 处理网络断开
   */
  handleNetworkLoss() {
    console.log('Network lost')
    
    wx.showToast({
      title: '网络连接已断开',
      icon: 'none',
      duration: 3000
    })
  }

  /**
   * 添加网络状态监听器
   * @param {Function} listener 监听器函数
   */
  addNetworkListener(listener) {
    this.listeners.push(listener)
  }

  /**
   * 移除网络状态监听器
   * @param {Function} listener 监听器函数
   */
  removeNetworkListener(listener) {
    const index = this.listeners.indexOf(listener)
    if (index > -1) {
      this.listeners.splice(index, 1)
    }
  }

  /**
   * 通知所有监听器
   * @param {Object} networkInfo 网络信息
   */
  notifyListeners(networkInfo) {
    this.listeners.forEach(listener => {
      try {
        listener(networkInfo)
      } catch (error) {
        console.error('Network listener error:', error)
      }
    })
  }

  /**
   * 添加请求到离线队列
   * @param {Object} requestInfo 请求信息
   */
  addToOfflineQueue(requestInfo) {
    this.offlineQueue.push({
      ...requestInfo,
      timestamp: Date.now(),
      retryCount: 0
    })
    
    console.log('Added request to offline queue:', requestInfo.url)
  }

  /**
   * 处理离线队列
   */
  async processOfflineQueue() {
    if (this.offlineQueue.length === 0) {
      return
    }
    
    console.log(`Processing ${this.offlineQueue.length} offline requests`)
    
    const queue = [...this.offlineQueue]
    this.offlineQueue = []
    
    for (const request of queue) {
      try {
        await this.retryRequest(request)
      } catch (error) {
        console.error('Failed to process offline request:', error)
        
        // 如果重试次数未达到上限，重新加入队列
        if (request.retryCount < this.retryAttempts) {
          request.retryCount++
          this.offlineQueue.push(request)
        } else {
          // 达到重试上限，记录错误
          errorHandler.handleError(error, {
            type: 'offline_request_failed',
            request: request
          })
        }
      }
    }
  }

  /**
   * 重试请求
   * @param {Object} request 请求信息
   */
  async retryRequest(request) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: request.url,
        method: request.method,
        data: request.data,
        header: request.header,
        success: (res) => {
          console.log('Offline request succeeded:', request.url)
          
          // 如果有成功回调，执行它
          if (request.onSuccess) {
            request.onSuccess(res)
          }
          
          resolve(res)
        },
        fail: (error) => {
          console.error('Offline request failed:', request.url, error)
          
          // 如果有失败回调，执行它
          if (request.onFail) {
            request.onFail(error)
          }
          
          reject(error)
        }
      })
    })
  }

  /**
   * 智能请求（自动处理离线状态）
   * @param {Object} options 请求选项
   * @returns {Promise} 请求Promise
   */
  smartRequest(options) {
    return new Promise((resolve, reject) => {
      // 如果离线且是GET请求，尝试使用缓存
      if (!this.isOnline && options.method === 'GET') {
        const cacheKey = `${options.method}_${options.url}_${JSON.stringify(options.data || {})}`
          .replace(/[^a-zA-Z0-9_]/g, '_')
        
        const cachedData = cacheManager.get(cacheKey)
        if (cachedData) {
          console.log('Using cached data for offline request:', options.url)
          wx.showToast({
            title: '离线模式，显示缓存数据',
            icon: 'none',
            duration: 2000
          })
          resolve(cachedData)
          return
        }
      }
      
      // 如果离线且不是GET请求，加入离线队列
      if (!this.isOnline && options.method !== 'GET') {
        this.addToOfflineQueue({
          ...options,
          onSuccess: resolve,
          onFail: reject
        })
        
        wx.showToast({
          title: '网络异常，请求已加入队列',
          icon: 'none',
          duration: 2000
        })
        return
      }
      
      // 在线状态，正常发送请求
      wx.request({
        ...options,
        success: resolve,
        fail: reject
      })
    })
  }

  /**
   * 获取网络状态
   * @returns {Object} 网络状态信息
   */
  getNetworkStatus() {
    return {
      isOnline: this.isOnline,
      networkType: this.networkType,
      offlineQueueSize: this.offlineQueue.length
    }
  }

  /**
   * 清空离线队列
   */
  clearOfflineQueue() {
    this.offlineQueue = []
    console.log('Offline queue cleared')
  }

  /**
   * 获取网络质量评估
   * @returns {Promise<Object>} 网络质量信息
   */
  async assessNetworkQuality() {
    if (!this.isOnline) {
      return {
        quality: 'offline',
        speed: 0,
        latency: Infinity
      }
    }
    
    const startTime = Date.now()
    
    try {
      await new Promise((resolve, reject) => {
        wx.request({
          url: 'https://httpbin.org/get',
          method: 'GET',
          timeout: 5000,
          success: resolve,
          fail: reject
        })
      })
      
      const latency = Date.now() - startTime
      let quality = 'good'
      
      if (latency > 3000) {
        quality = 'poor'
      } else if (latency > 1000) {
        quality = 'fair'
      }
      
      return {
        quality,
        latency,
        networkType: this.networkType
      }
    } catch (error) {
      return {
        quality: 'poor',
        latency: Infinity,
        networkType: this.networkType,
        error: error.message
      }
    }
  }

  /**
   * 获取网络使用建议
   * @returns {Array} 建议列表
   */
  getNetworkSuggestions() {
    const suggestions = []
    
    if (!this.isOnline) {
      suggestions.push({
        type: 'offline',
        message: '当前处于离线状态，部分功能可能不可用',
        action: '检查网络连接'
      })
    } else if (this.networkType === '2g') {
      suggestions.push({
        type: 'slow_network',
        message: '当前网络较慢，建议在WiFi环境下使用',
        action: '连接WiFi'
      })
    } else if (this.networkType === '3g' || this.networkType === '4g') {
      suggestions.push({
        type: 'mobile_network',
        message: '正在使用移动网络，注意流量消耗',
        action: '监控流量使用'
      })
    }
    
    if (this.offlineQueue.length > 0) {
      suggestions.push({
        type: 'offline_queue',
        message: `有${this.offlineQueue.length}个请求等待网络恢复后处理`,
        action: '等待网络恢复'
      })
    }
    
    return suggestions
  }
}

// 创建全局网络管理器实例
const networkManager = new NetworkManager()

module.exports = networkManager