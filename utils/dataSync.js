// utils/dataSync.js
// 数据同步管理器

const errorHandler = require('./errorHandler')
const networkManager = require('./networkManager')

class DataSync {
  constructor() {
    this.syncQueue = []
    this.isSyncing = false
    this.syncInterval = null
    this.conflictResolutionStrategy = 'server_wins' // 'server_wins', 'client_wins', 'merge'
    this.syncableKeys = [
      'userProfile',
      'dietRecords',
      'userPreferences',
      'favoriteIngredients',
      'knowledgeProgress'
    ]
  }

  /**
   * 初始化数据同步
   */
  init() {
    this.setupSyncListeners()
    this.startPeriodicSync()
  }

  /**
   * 设置同步监听器
   */
  setupSyncListeners() {
    // 监听网络状态变化
    networkManager.addNetworkListener((networkInfo) => {
      if (networkInfo.isOnline && this.syncQueue.length > 0) {
        this.processSyncQueue()
      }
    })

    // 监听应用前后台切换
    wx.onAppShow(() => {
      this.syncFromServer()
    })

    wx.onAppHide(() => {
      this.syncToServer()
    })
  }

  /**
   * 开始定期同步
   */
  startPeriodicSync() {
    // 每5分钟同步一次
    this.syncInterval = setInterval(() => {
      if (networkManager.getNetworkStatus().isOnline) {
        this.syncFromServer()
      }
    }, 5 * 60 * 1000)
  }

  /**
   * 停止定期同步
   */
  stopPeriodicSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
      this.syncInterval = null
    }
  }

  /**
   * 添加数据到同步队列
   * @param {string} key 数据键
   * @param {any} data 数据
   * @param {string} operation 操作类型 ('create', 'update', 'delete')
   */
  addToSyncQueue(key, data, operation = 'update') {
    const syncItem = {
      id: this.generateSyncId(),
      key,
      data,
      operation,
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: 3
    }

    this.syncQueue.push(syncItem)
    
    // 立即尝试同步（如果在线）
    if (networkManager.getNetworkStatus().isOnline) {
      this.processSyncQueue()
    }
  }

  /**
   * 处理同步队列
   */
  async processSyncQueue() {
    if (this.isSyncing || this.syncQueue.length === 0) {
      return
    }

    this.isSyncing = true
    console.log(`Processing ${this.syncQueue.length} sync items`)

    const processedItems = []
    const failedItems = []

    for (const item of this.syncQueue) {
      try {
        await this.syncItemToServer(item)
        processedItems.push(item)
      } catch (error) {
        item.retryCount++
        
        if (item.retryCount >= item.maxRetries) {
          console.error('Sync item failed permanently:', item, error)
          failedItems.push(item)
        } else {
          console.warn('Sync item failed, will retry:', item, error)
        }
      }
    }

    // 移除已处理和永久失败的项目
    this.syncQueue = this.syncQueue.filter(item => 
      !processedItems.includes(item) && !failedItems.includes(item)
    )

    this.isSyncing = false
    
    // 记录同步结果
    if (processedItems.length > 0 || failedItems.length > 0) {
      this.recordSyncResult({
        timestamp: Date.now(),
        processed: processedItems.length,
        failed: failedItems.length,
        remaining: this.syncQueue.length
      })
    }
  }

  /**
   * 同步单个项目到服务器
   * @param {Object} item 同步项目
   */
  async syncItemToServer(item) {
    const { key, data, operation } = item
    
    // 在开发环境中跳过服务器同步
    console.log(`Development mode: skipping sync for ${key}`);
    return;
    
    // 生产环境的同步代码（暂时注释）
    /*
    let url = `/sync/${key}`
    let method = 'POST'
    
    switch (operation) {
      case 'create':
        method = 'POST'
        break
      case 'update':
        method = 'PUT'
        break
      case 'delete':
        method = 'DELETE'
        break
    }

    const response = await wx.request({
      url: `${getApp().globalData.apiBaseUrl}${url}`,
      method,
      data: {
        data,
        timestamp: item.timestamp,
        clientId: this.getClientId()
      },
      header: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${wx.getStorageSync('token')}`
      }
    })

    if (response.statusCode !== 200) {
      throw new Error(`Sync failed with status ${response.statusCode}`)
    }

    console.log(`Synced ${key} to server successfully`)
    */
  }

  /**
   * 从服务器同步数据
   */
  async syncFromServer() {
    if (this.isSyncing) {
      return
    }

    try {
      this.isSyncing = true
      
      const lastSyncTime = wx.getStorageSync('last_sync_time') || 0
      
      // 在开发环境中跳过服务器同步
      console.log('Development mode: skipping server sync');
      return;
      
      // 生产环境的同步代码（暂时注释）
      /*
      const response = await wx.request({
        url: `${getApp().globalData.apiBaseUrl}/sync/pull`,
        method: 'GET',
        data: {
          since: lastSyncTime,
          clientId: this.getClientId()
        },
        header: {
          'Authorization': `Bearer ${wx.getStorageSync('token')}`
        }
      })
      */

      if (response.statusCode === 200 && response.data.success) {
        const serverData = response.data.data
        await this.applyServerChanges(serverData)
        
        // 更新最后同步时间
        wx.setStorageSync('last_sync_time', Date.now())
        
        console.log('Sync from server completed')
      }
    } catch (error) {
      errorHandler.handleError(error, {
        type: 'sync_from_server_failed',
        operation: 'syncFromServer'
      })
    } finally {
      this.isSyncing = false
    }
  }

  /**
   * 同步数据到服务器
   */
  async syncToServer() {
    if (this.syncQueue.length === 0) {
      return
    }

    await this.processSyncQueue()
  }

  /**
   * 应用服务器变更
   * @param {Array} serverChanges 服务器变更列表
   */
  async applyServerChanges(serverChanges) {
    for (const change of serverChanges) {
      try {
        await this.applyServerChange(change)
      } catch (error) {
        console.error('Failed to apply server change:', change, error)
      }
    }
  }

  /**
   * 应用单个服务器变更
   * @param {Object} change 变更对象
   */
  async applyServerChange(change) {
    const { key, data, operation, timestamp } = change
    
    // 检查是否是可同步的键
    if (!this.syncableKeys.includes(key)) {
      return
    }

    const localData = wx.getStorageSync(key)
    const localTimestamp = wx.getStorageSync(`${key}_modified`) || 0

    // 冲突检测
    if (localData && localTimestamp > timestamp) {
      await this.resolveConflict(key, localData, data, localTimestamp, timestamp)
      return
    }

    // 应用变更
    switch (operation) {
      case 'create':
      case 'update':
        wx.setStorageSync(key, data)
        wx.setStorageSync(`${key}_modified`, timestamp)
        break
      case 'delete':
        wx.removeStorageSync(key)
        wx.removeStorageSync(`${key}_modified`)
        break
    }

    console.log(`Applied server change for ${key}`)
  }

  /**
   * 解决数据冲突
   * @param {string} key 数据键
   * @param {any} localData 本地数据
   * @param {any} serverData 服务器数据
   * @param {number} localTimestamp 本地时间戳
   * @param {number} serverTimestamp 服务器时间戳
   */
  async resolveConflict(key, localData, serverData, localTimestamp, serverTimestamp) {
    console.log(`Resolving conflict for ${key}`)

    let resolvedData = null

    switch (this.conflictResolutionStrategy) {
      case 'server_wins':
        resolvedData = serverData
        break
      case 'client_wins':
        resolvedData = localData
        // 需要将本地数据同步到服务器
        this.addToSyncQueue(key, localData, 'update')
        break
      case 'merge':
        resolvedData = this.mergeData(localData, serverData)
        break
    }

    if (resolvedData !== null) {
      wx.setStorageSync(key, resolvedData)
      wx.setStorageSync(`${key}_modified`, Math.max(localTimestamp, serverTimestamp))
      
      // 记录冲突解决
      this.recordConflictResolution({
        key,
        timestamp: Date.now(),
        strategy: this.conflictResolutionStrategy,
        localTimestamp,
        serverTimestamp
      })
    }
  }

  /**
   * 合并数据
   * @param {any} localData 本地数据
   * @param {any} serverData 服务器数据
   * @returns {any} 合并后的数据
   */
  mergeData(localData, serverData) {
    // 简单的合并策略：对象属性级别合并
    if (typeof localData === 'object' && typeof serverData === 'object' && 
        localData !== null && serverData !== null && 
        !Array.isArray(localData) && !Array.isArray(serverData)) {
      
      return {
        ...serverData,
        ...localData
      }
    }

    // 对于其他类型，使用服务器数据
    return serverData
  }

  /**
   * 强制全量同步
   */
  async forceFullSync() {
    try {
      console.log('Starting force full sync')
      
      // 清除本地同步状态
      wx.removeStorageSync('last_sync_time')
      
      // 从服务器拉取所有数据
      await this.syncFromServer()
      
      // 推送所有本地数据到服务器
      for (const key of this.syncableKeys) {
        const data = wx.getStorageSync(key)
        if (data) {
          this.addToSyncQueue(key, data, 'update')
        }
      }
      
      await this.processSyncQueue()
      
      console.log('Force full sync completed')
      
      return {
        success: true
      }
    } catch (error) {
      errorHandler.handleError(error, {
        type: 'force_full_sync_failed',
        operation: 'forceFullSync'
      })
      
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * 获取客户端ID
   * @returns {string} 客户端ID
   */
  getClientId() {
    let clientId = wx.getStorageSync('client_id')
    
    if (!clientId) {
      clientId = `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      wx.setStorageSync('client_id', clientId)
    }
    
    return clientId
  }

  /**
   * 生成同步ID
   * @returns {string} 同步ID
   */
  generateSyncId() {
    return `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * 记录同步结果
   * @param {Object} result 同步结果
   */
  recordSyncResult(result) {
    try {
      const syncHistory = wx.getStorageSync('sync_history') || []
      syncHistory.push(result)
      
      // 只保留最近50次同步记录
      if (syncHistory.length > 50) {
        syncHistory.splice(0, syncHistory.length - 50)
      }
      
      wx.setStorageSync('sync_history', syncHistory)
    } catch (error) {
      console.error('Failed to record sync result:', error)
    }
  }

  /**
   * 记录冲突解决
   * @param {Object} conflict 冲突信息
   */
  recordConflictResolution(conflict) {
    try {
      const conflictHistory = wx.getStorageSync('conflict_history') || []
      conflictHistory.push(conflict)
      
      // 只保留最近20次冲突记录
      if (conflictHistory.length > 20) {
        conflictHistory.splice(0, conflictHistory.length - 20)
      }
      
      wx.setStorageSync('conflict_history', conflictHistory)
    } catch (error) {
      console.error('Failed to record conflict resolution:', error)
    }
  }

  /**
   * 获取同步状态
   * @returns {Object} 同步状态
   */
  getSyncStatus() {
    return {
      isSyncing: this.isSyncing,
      queueSize: this.syncQueue.length,
      lastSyncTime: wx.getStorageSync('last_sync_time') || 0,
      conflictResolutionStrategy: this.conflictResolutionStrategy
    }
  }

  /**
   * 设置冲突解决策略
   * @param {string} strategy 策略名称
   */
  setConflictResolutionStrategy(strategy) {
    if (['server_wins', 'client_wins', 'merge'].includes(strategy)) {
      this.conflictResolutionStrategy = strategy
      wx.setStorageSync('conflict_resolution_strategy', strategy)
    }
  }

  /**
   * 清除同步队列
   */
  clearSyncQueue() {
    this.syncQueue = []
    console.log('Sync queue cleared')
  }

  /**
   * 获取同步统计
   * @returns {Object} 统计信息
   */
  getSyncStats() {
    try {
      const syncHistory = wx.getStorageSync('sync_history') || []
      const conflictHistory = wx.getStorageSync('conflict_history') || []
      
      return {
        totalSyncs: syncHistory.length,
        totalConflicts: conflictHistory.length,
        queueSize: this.syncQueue.length,
        lastSyncTime: wx.getStorageSync('last_sync_time') || 0
      }
    } catch (error) {
      console.error('Failed to get sync stats:', error)
      return {
        totalSyncs: 0,
        totalConflicts: 0,
        queueSize: 0,
        lastSyncTime: 0
      }
    }
  }
}

// 创建全局数据同步管理器实例
const dataSync = new DataSync()

module.exports = dataSync