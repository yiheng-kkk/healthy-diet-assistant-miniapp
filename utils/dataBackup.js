// utils/dataBackup.js
// 数据备份和恢复管理器

const errorHandler = require('./errorHandler')

class DataBackup {
  constructor() {
    this.backupVersion = '1.0.0'
    this.maxBackupSize = 10 * 1024 * 1024 // 10MB
    this.backupKeys = [
      'userInfo',
      'userProfile',
      'dietRecords',
      'userPreferences',
      'favoriteIngredients',
      'knowledgeProgress',
      'recommendationHistory'
    ]
  }

  /**
   * 创建完整数据备份
   * @returns {Promise<Object>} 备份结果
   */
  async createFullBackup() {
    try {
      const backupData = {
        version: this.backupVersion,
        timestamp: Date.now(),
        deviceInfo: this.getDeviceInfo(),
        data: {}
      }

      // 收集所有需要备份的数据
      for (const key of this.backupKeys) {
        try {
          const data = wx.getStorageSync(key)
          if (data) {
            backupData.data[key] = data
          }
        } catch (error) {
          console.warn(`Failed to backup ${key}:`, error)
        }
      }

      // 添加数据完整性校验
      backupData.checksum = this.calculateChecksum(backupData.data)
      
      // 检查备份大小
      const backupSize = JSON.stringify(backupData).length
      if (backupSize > this.maxBackupSize) {
        throw new Error(`备份数据过大 (${Math.round(backupSize / 1024 / 1024)}MB)，超过限制`)
      }

      return {
        success: true,
        data: backupData,
        size: backupSize,
        itemCount: Object.keys(backupData.data).length
      }
    } catch (error) {
      errorHandler.handleError(error, {
        type: 'backup_creation_failed',
        operation: 'createFullBackup'
      })
      
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * 创建增量备份
   * @param {number} lastBackupTime 上次备份时间
   * @returns {Promise<Object>} 增量备份结果
   */
  async createIncrementalBackup(lastBackupTime) {
    try {
      const backupData = {
        version: this.backupVersion,
        timestamp: Date.now(),
        type: 'incremental',
        baseTimestamp: lastBackupTime,
        deviceInfo: this.getDeviceInfo(),
        data: {},
        changes: []
      }

      // 检查每个数据项的变更
      for (const key of this.backupKeys) {
        try {
          const data = wx.getStorageSync(key)
          const lastModified = wx.getStorageSync(`${key}_modified`) || 0
          
          if (data && lastModified > lastBackupTime) {
            backupData.data[key] = data
            backupData.changes.push({
              key,
              action: 'updated',
              timestamp: lastModified
            })
          }
        } catch (error) {
          console.warn(`Failed to check incremental backup for ${key}:`, error)
        }
      }

      backupData.checksum = this.calculateChecksum(backupData.data)

      return {
        success: true,
        data: backupData,
        size: JSON.stringify(backupData).length,
        changeCount: backupData.changes.length
      }
    } catch (error) {
      errorHandler.handleError(error, {
        type: 'incremental_backup_failed',
        operation: 'createIncrementalBackup'
      })
      
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * 上传备份到云端
   * @param {Object} backupData 备份数据
   * @returns {Promise<Object>} 上传结果
   */
  async uploadBackup(backupData) {
    try {
      // 压缩备份数据
      const compressedData = this.compressData(backupData)
      
      // 生成备份文件名
      const fileName = `backup_${Date.now()}_${this.generateBackupId()}.json`
      
      // 上传到微信云存储
      const uploadResult = await wx.cloud.uploadFile({
        cloudPath: `backups/${fileName}`,
        filePath: this.createTempFile(compressedData)
      })

      // 记录备份信息
      const backupInfo = {
        fileID: uploadResult.fileID,
        fileName,
        timestamp: backupData.timestamp,
        version: backupData.version,
        size: JSON.stringify(compressedData).length,
        checksum: backupData.checksum,
        type: backupData.type || 'full'
      }

      // 保存备份记录
      await this.saveBackupRecord(backupInfo)

      return {
        success: true,
        fileID: uploadResult.fileID,
        backupInfo
      }
    } catch (error) {
      errorHandler.handleError(error, {
        type: 'backup_upload_failed',
        operation: 'uploadBackup'
      })
      
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * 从云端下载备份
   * @param {string} fileID 文件ID
   * @returns {Promise<Object>} 下载结果
   */
  async downloadBackup(fileID) {
    try {
      // 下载备份文件
      const downloadResult = await wx.cloud.downloadFile({
        fileID
      })

      // 读取文件内容
      const backupData = this.readTempFile(downloadResult.tempFilePath)
      
      // 解压数据
      const decompressedData = this.decompressData(backupData)
      
      // 验证数据完整性
      const isValid = this.validateBackup(decompressedData)
      if (!isValid) {
        throw new Error('备份数据校验失败')
      }

      return {
        success: true,
        data: decompressedData
      }
    } catch (error) {
      errorHandler.handleError(error, {
        type: 'backup_download_failed',
        operation: 'downloadBackup',
        fileID
      })
      
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * 恢复数据
   * @param {Object} backupData 备份数据
   * @param {Object} options 恢复选项
   * @returns {Promise<Object>} 恢复结果
   */
  async restoreData(backupData, options = {}) {
    try {
      const {
        overwrite = false,
        selectiveRestore = false,
        selectedKeys = []
      } = options

      const restoreResult = {
        success: true,
        restored: [],
        skipped: [],
        errors: []
      }

      // 创建恢复前的备份
      if (overwrite) {
        const preRestoreBackup = await this.createFullBackup()
        if (preRestoreBackup.success) {
          wx.setStorageSync('pre_restore_backup', preRestoreBackup.data)
        }
      }

      // 确定要恢复的数据键
      const keysToRestore = selectiveRestore ? selectedKeys : Object.keys(backupData.data)

      // 恢复数据
      for (const key of keysToRestore) {
        try {
          const backupValue = backupData.data[key]
          if (backupValue === undefined) {
            restoreResult.skipped.push(key)
            continue
          }

          // 检查是否需要覆盖
          const existingValue = wx.getStorageSync(key)
          if (existingValue && !overwrite) {
            restoreResult.skipped.push(key)
            continue
          }

          // 恢复数据
          wx.setStorageSync(key, backupValue)
          wx.setStorageSync(`${key}_modified`, Date.now())
          
          restoreResult.restored.push(key)
        } catch (error) {
          console.error(`Failed to restore ${key}:`, error)
          restoreResult.errors.push({
            key,
            error: error.message
          })
        }
      }

      // 记录恢复操作
      this.recordRestoreOperation({
        timestamp: Date.now(),
        backupTimestamp: backupData.timestamp,
        restored: restoreResult.restored,
        errors: restoreResult.errors
      })

      return restoreResult
    } catch (error) {
      errorHandler.handleError(error, {
        type: 'data_restore_failed',
        operation: 'restoreData'
      })
      
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * 获取备份列表
   * @returns {Promise<Array>} 备份列表
   */
  async getBackupList() {
    try {
      const backupRecords = wx.getStorageSync('backup_records') || []
      
      // 按时间倒序排列
      backupRecords.sort((a, b) => b.timestamp - a.timestamp)
      
      return backupRecords
    } catch (error) {
      errorHandler.handleError(error, {
        type: 'get_backup_list_failed',
        operation: 'getBackupList'
      })
      
      return []
    }
  }

  /**
   * 删除备份
   * @param {string} fileID 文件ID
   * @returns {Promise<Object>} 删除结果
   */
  async deleteBackup(fileID) {
    try {
      // 从云存储删除文件
      await wx.cloud.deleteFile({
        fileList: [fileID]
      })

      // 从备份记录中移除
      const backupRecords = wx.getStorageSync('backup_records') || []
      const updatedRecords = backupRecords.filter(record => record.fileID !== fileID)
      wx.setStorageSync('backup_records', updatedRecords)

      return {
        success: true
      }
    } catch (error) {
      errorHandler.handleError(error, {
        type: 'backup_deletion_failed',
        operation: 'deleteBackup',
        fileID
      })
      
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * 自动备份
   * @returns {Promise<Object>} 自动备份结果
   */
  async autoBackup() {
    try {
      const lastBackupTime = wx.getStorageSync('last_backup_time') || 0
      const now = Date.now()
      const backupInterval = 24 * 60 * 60 * 1000 // 24小时

      // 检查是否需要备份
      if (now - lastBackupTime < backupInterval) {
        return {
          success: true,
          skipped: true,
          reason: 'Too soon for next backup'
        }
      }

      // 创建增量备份
      const backupResult = await this.createIncrementalBackup(lastBackupTime)
      if (!backupResult.success) {
        return backupResult
      }

      // 如果没有变更，跳过上传
      if (backupResult.changeCount === 0) {
        return {
          success: true,
          skipped: true,
          reason: 'No changes to backup'
        }
      }

      // 上传备份
      const uploadResult = await this.uploadBackup(backupResult.data)
      if (uploadResult.success) {
        wx.setStorageSync('last_backup_time', now)
      }

      return uploadResult
    } catch (error) {
      errorHandler.handleError(error, {
        type: 'auto_backup_failed',
        operation: 'autoBackup'
      })
      
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * 验证备份数据
   * @param {Object} backupData 备份数据
   * @returns {boolean} 是否有效
   */
  validateBackup(backupData) {
    try {
      // 检查基本结构
      if (!backupData || typeof backupData !== 'object') {
        return false
      }

      if (!backupData.version || !backupData.timestamp || !backupData.data) {
        return false
      }

      // 验证校验和
      const calculatedChecksum = this.calculateChecksum(backupData.data)
      if (backupData.checksum !== calculatedChecksum) {
        console.error('Backup checksum mismatch')
        return false
      }

      return true
    } catch (error) {
      console.error('Backup validation error:', error)
      return false
    }
  }

  /**
   * 计算数据校验和
   * @param {Object} data 数据对象
   * @returns {string} 校验和
   */
  calculateChecksum(data) {
    const str = JSON.stringify(data)
    let hash = 0
    
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // 转换为32位整数
    }
    
    return hash.toString(16)
  }

  /**
   * 压缩数据
   * @param {Object} data 原始数据
   * @returns {Object} 压缩后的数据
   */
  compressData(data) {
    // 简单的数据压缩：移除空值和重复数据
    const compressed = JSON.parse(JSON.stringify(data))
    
    // 这里可以实现更复杂的压缩算法
    return compressed
  }

  /**
   * 解压数据
   * @param {Object} compressedData 压缩的数据
   * @returns {Object} 解压后的数据
   */
  decompressData(compressedData) {
    // 对应压缩算法的解压
    return compressedData
  }

  /**
   * 获取设备信息
   * @returns {Object} 设备信息
   */
  getDeviceInfo() {
    try {
      // 使用新的API组合
      const deviceInfo = wx.getDeviceInfo();
      const appBaseInfo = wx.getAppBaseInfo();
      
      return {
        platform: deviceInfo.platform,
        system: deviceInfo.system,
        version: appBaseInfo.version,
        SDKVersion: appBaseInfo.SDKVersion
      }
    } catch (error) {
      console.warn('新API不可用，降级到旧API:', error);
      try {
        const systemInfo = wx.getSystemInfoSync()
        return {
          platform: systemInfo.platform,
          system: systemInfo.system,
          version: systemInfo.version,
          SDKVersion: systemInfo.SDKVersion
        }
      } catch (error) {
        return {}
      }
    }
  }

  /**
   * 生成备份ID
   * @returns {string} 备份ID
   */
  generateBackupId() {
    return Math.random().toString(36).substr(2, 9)
  }

  /**
   * 创建临时文件
   * @param {Object} data 数据
   * @returns {string} 临时文件路径
   */
  createTempFile(data) {
    const tempPath = `${wx.env.USER_DATA_PATH}/temp_backup_${Date.now()}.json`
    wx.getFileSystemManager().writeFileSync(tempPath, JSON.stringify(data))
    return tempPath
  }

  /**
   * 读取临时文件
   * @param {string} filePath 文件路径
   * @returns {Object} 文件数据
   */
  readTempFile(filePath) {
    const content = wx.getFileSystemManager().readFileSync(filePath, 'utf8')
    return JSON.parse(content)
  }

  /**
   * 保存备份记录
   * @param {Object} backupInfo 备份信息
   */
  async saveBackupRecord(backupInfo) {
    try {
      const backupRecords = wx.getStorageSync('backup_records') || []
      backupRecords.push(backupInfo)
      
      // 只保留最近20个备份记录
      if (backupRecords.length > 20) {
        backupRecords.splice(0, backupRecords.length - 20)
      }
      
      wx.setStorageSync('backup_records', backupRecords)
    } catch (error) {
      console.error('Failed to save backup record:', error)
    }
  }

  /**
   * 记录恢复操作
   * @param {Object} restoreInfo 恢复信息
   */
  recordRestoreOperation(restoreInfo) {
    try {
      const restoreHistory = wx.getStorageSync('restore_history') || []
      restoreHistory.push(restoreInfo)
      
      // 只保留最近10次恢复记录
      if (restoreHistory.length > 10) {
        restoreHistory.splice(0, restoreHistory.length - 10)
      }
      
      wx.setStorageSync('restore_history', restoreHistory)
    } catch (error) {
      console.error('Failed to record restore operation:', error)
    }
  }

  /**
   * 获取备份统计信息
   * @returns {Object} 统计信息
   */
  getBackupStats() {
    try {
      const backupRecords = wx.getStorageSync('backup_records') || []
      const restoreHistory = wx.getStorageSync('restore_history') || []
      const lastBackupTime = wx.getStorageSync('last_backup_time') || 0
      
      return {
        totalBackups: backupRecords.length,
        lastBackupTime,
        totalRestores: restoreHistory.length,
        totalBackupSize: backupRecords.reduce((sum, record) => sum + (record.size || 0), 0)
      }
    } catch (error) {
      console.error('Failed to get backup stats:', error)
      return {
        totalBackups: 0,
        lastBackupTime: 0,
        totalRestores: 0,
        totalBackupSize: 0
      }
    }
  }
}

// 创建全局数据备份管理器实例
const dataBackup = new DataBackup()

module.exports = dataBackup