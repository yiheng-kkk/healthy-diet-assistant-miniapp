// app.js
const performanceMonitor = require('./utils/performanceMonitor')
const dataPreloader = require('./utils/dataPreloader')
const cacheManager = require('./utils/cacheManager')
const errorHandler = require('./utils/errorHandler')
const networkManager = require('./utils/networkManager')
const dataBackup = require('./utils/dataBackup')
const dataSync = require('./utils/dataSync')
const dataValidator = require('./utils/dataValidator')
const env = require('./utils/env')
const { preloadCriticalImages } = require('./utils/imageConfig.simple')
const errorTracker = require('./utils/errorTracker')

App({
  onLaunch() {
    // 输出环境信息
    const environment = env.getEnvironment()
    env.debugLog('App launching in environment:', environment)
    
    // 开始性能监控
    performanceMonitor.startMonitoring()
    performanceMonitor.markPageLoadStart('app')
    
    // 初始化网络管理器
    networkManager.init()
    
    // 初始化云开发环境
    env.initCloudSafely()

    // 检查用户登录状态
    this.checkLoginStatus()
    
    // 初始化数据同步
    dataSync.init()
    
    // 验证数据完整性
    this.validateDataIntegrity()
    
    // 预加载常用数据
    this.preloadData()
    
    // 预加载关键图片
    this.preloadImages()
    
    // 清理过期缓存
    this.cleanupCache()
    
    // 启动自动备份
    this.setupAutoBackup()
    
    performanceMonitor.markPageLoadEnd('app')
  },

  onShow() {
    // 应用显示时的处理
    console.log('App Show')
    
    // 检查网络状态
    this.checkNetworkStatus()
  },

  onHide() {
    // 应用隐藏时的处理
    console.log('App Hide')
    
    // 停止性能监控以节省资源
    performanceMonitor.stopMonitoring()
  },

  onError(msg) {
    // 捕获错误到追踪器
    errorTracker.captureError(new Error(msg), 'app.onError')
    
    // 使用全局错误处理器
    errorHandler.handleError(new Error(msg), {
      type: 'app_error',
      location: 'app.onError'
    })
  },

  onUnhandledRejection(res) {
    // 处理未捕获的Promise拒绝
    errorHandler.handleError(res.reason, {
      type: 'unhandled_rejection',
      location: 'app.onUnhandledRejection'
    })
  },

  // 检查用户登录状态
  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo')
    if (!userInfo) {
      // 用户未登录，引导登录
      this.globalData.isLoggedIn = false
    } else {
      this.globalData.isLoggedIn = true
      this.globalData.userInfo = userInfo
    }
  },

  // 预加载数据
  preloadData() {
    try {
      // 预加载常用数据
      dataPreloader.preloadCommonData()
      
      // 延迟启动预加载，避免影响启动性能
      setTimeout(() => {
        dataPreloader.startPreload()
      }, 2000)
    } catch (error) {
      console.error('Preload data error:', error)
    }
  },

  // 清理缓存
  cleanupCache() {
    try {
      // 清理过期缓存
      cacheManager.cleanExpiredCache()
      
      // 如果缓存过多，清理一些旧缓存
      const stats = cacheManager.getStats()
      if (stats.totalItems > 40) {
        console.log('Cache cleanup: removing old items')
        // 这里可以实现更智能的缓存清理策略
      }
    } catch (error) {
      console.error('Cache cleanup error:', error)
    }
  },

  // 验证数据完整性
  validateDataIntegrity() {
    try {
      const validation = dataValidator.validateAllData()
      
      if (!validation.overall) {
        console.warn('Data integrity issues found:', validation)
        
        // 尝试自动修复
        const repair = dataValidator.autoRepairAllData()
        if (repair.success && repair.summary.repaired > 0) {
          console.log(`Auto-repaired ${repair.summary.repaired} data items`)
        }
      }
    } catch (error) {
      console.error('Data integrity validation error:', error)
    }
  },

  // 预加载关键图片
  preloadImages() {
    try {
      env.debugLog('开始预加载关键图片')
      preloadCriticalImages()
      env.debugLog('关键图片预加载完成')
    } catch (error) {
      console.error('图片预加载失败:', error)
    }
  },

  // 设置自动备份
  setupAutoBackup() {
    try {
      // 延迟启动自动备份，避免影响启动性能
      setTimeout(() => {
        dataBackup.autoBackup()
      }, 10000) // 10秒后启动
      
      // 设置定期自动备份
      setInterval(() => {
        if (networkManager.getNetworkStatus().isOnline) {
          dataBackup.autoBackup()
        }
      }, 24 * 60 * 60 * 1000) // 每24小时备份一次
    } catch (error) {
      console.error('Setup auto backup error:', error)
    }
  },

  // 检查网络状态
  checkNetworkStatus() {
    wx.getNetworkType({
      success: (res) => {
        this.globalData.networkType = res.networkType
        
        if (res.networkType === 'none') {
          wx.showToast({
            title: '网络连接失败',
            icon: 'none'
          })
        }
      }
    })
  },

  // 全局数据
  globalData: {
    isLoggedIn: false,
    userInfo: null,
    apiBaseUrl: 'https://your-api-domain.com/api',
    networkType: 'unknown'
  }
})