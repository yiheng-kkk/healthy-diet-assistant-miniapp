// utils/cacheManager.js
// 数据缓存管理器

class CacheManager {
  constructor() {
    this.cachePrefix = 'healthy_diet_cache_'
    this.defaultExpireTime = 30 * 60 * 1000 // 30分钟默认过期时间
    this.maxCacheSize = 50 // 最大缓存条目数
  }

  /**
   * 设置缓存
   * @param {string} key 缓存键
   * @param {any} data 缓存数据
   * @param {number} expireTime 过期时间(毫秒)
   */
  set(key, data, expireTime = this.defaultExpireTime) {
    try {
      const cacheKey = this.cachePrefix + key
      const cacheData = {
        data,
        timestamp: Date.now(),
        expireTime
      }
      
      wx.setStorageSync(cacheKey, cacheData)
      this.updateCacheIndex(key)
      this.cleanExpiredCache()
    } catch (error) {
      console.error('Cache set error:', error)
    }
  }

  /**
   * 获取缓存
   * @param {string} key 缓存键
   * @returns {any|null} 缓存数据或null
   */
  get(key) {
    try {
      const cacheKey = this.cachePrefix + key
      const cacheData = wx.getStorageSync(cacheKey)
      
      if (!cacheData) {
        return null
      }

      // 检查是否过期
      const now = Date.now()
      if (now - cacheData.timestamp > cacheData.expireTime) {
        this.remove(key)
        return null
      }

      return cacheData.data
    } catch (error) {
      console.error('Cache get error:', error)
      return null
    }
  }

  /**
   * 删除缓存
   * @param {string} key 缓存键
   */
  remove(key) {
    try {
      const cacheKey = this.cachePrefix + key
      wx.removeStorageSync(cacheKey)
      this.removeFromCacheIndex(key)
    } catch (error) {
      console.error('Cache remove error:', error)
    }
  }

  /**
   * 清空所有缓存
   */
  clear() {
    try {
      const cacheIndex = this.getCacheIndex()
      cacheIndex.forEach(key => {
        wx.removeStorageSync(this.cachePrefix + key)
      })
      wx.removeStorageSync(this.cachePrefix + 'index')
    } catch (error) {
      console.error('Cache clear error:', error)
    }
  }

  /**
   * 获取缓存大小
   * @returns {number} 缓存条目数量
   */
  size() {
    return this.getCacheIndex().length
  }

  /**
   * 检查缓存是否存在且未过期
   * @param {string} key 缓存键
   * @returns {boolean}
   */
  has(key) {
    return this.get(key) !== null
  }

  /**
   * 更新缓存索引
   * @param {string} key 缓存键
   */
  updateCacheIndex(key) {
    try {
      let cacheIndex = this.getCacheIndex()
      
      // 如果key已存在，先移除
      cacheIndex = cacheIndex.filter(item => item !== key)
      
      // 添加到索引开头
      cacheIndex.unshift(key)
      
      // 限制缓存数量
      if (cacheIndex.length > this.maxCacheSize) {
        const removedKeys = cacheIndex.splice(this.maxCacheSize)
        removedKeys.forEach(removedKey => {
          wx.removeStorageSync(this.cachePrefix + removedKey)
        })
      }
      
      wx.setStorageSync(this.cachePrefix + 'index', cacheIndex)
    } catch (error) {
      console.error('Update cache index error:', error)
    }
  }

  /**
   * 从缓存索引中移除
   * @param {string} key 缓存键
   */
  removeFromCacheIndex(key) {
    try {
      let cacheIndex = this.getCacheIndex()
      cacheIndex = cacheIndex.filter(item => item !== key)
      wx.setStorageSync(this.cachePrefix + 'index', cacheIndex)
    } catch (error) {
      console.error('Remove from cache index error:', error)
    }
  }

  /**
   * 获取缓存索引
   * @returns {Array} 缓存键数组
   */
  getCacheIndex() {
    try {
      return wx.getStorageSync(this.cachePrefix + 'index') || []
    } catch (error) {
      console.error('Get cache index error:', error)
      return []
    }
  }

  /**
   * 清理过期缓存
   */
  cleanExpiredCache() {
    try {
      const cacheIndex = this.getCacheIndex()
      const validKeys = []
      
      cacheIndex.forEach(key => {
        if (this.get(key) !== null) {
          validKeys.push(key)
        }
      })
      
      wx.setStorageSync(this.cachePrefix + 'index', validKeys)
    } catch (error) {
      console.error('Clean expired cache error:', error)
    }
  }

  /**
   * 获取缓存统计信息
   * @returns {Object} 缓存统计
   */
  getStats() {
    const cacheIndex = this.getCacheIndex()
    let totalSize = 0
    let expiredCount = 0
    
    cacheIndex.forEach(key => {
      try {
        const cacheData = wx.getStorageSync(this.cachePrefix + key)
        if (cacheData) {
          totalSize += JSON.stringify(cacheData).length
          const now = Date.now()
          if (now - cacheData.timestamp > cacheData.expireTime) {
            expiredCount++
          }
        }
      } catch (error) {
        console.error('Get cache stats error:', error)
      }
    })
    
    return {
      totalItems: cacheIndex.length,
      totalSize,
      expiredCount,
      maxSize: this.maxCacheSize
    }
  }
}

// 创建全局缓存管理器实例
const cacheManager = new CacheManager()

module.exports = cacheManager