// utils/dataPreloader.js
// 数据预加载器

const http = require('./request')

class DataPreloader {
  constructor() {
    this.preloadQueue = []
    this.isPreloading = false
    this.preloadedData = new Map()
  }

  /**
   * 添加预加载任务
   * @param {string} key 数据键
   * @param {Function} loadFunction 加载函数
   * @param {Object} options 配置选项
   */
  addPreloadTask(key, loadFunction, options = {}) {
    const task = {
      key,
      loadFunction,
      priority: options.priority || 0,
      cacheTime: options.cacheTime || 30 * 60 * 1000,
      retryCount: options.retryCount || 2
    }
    
    this.preloadQueue.push(task)
    this.preloadQueue.sort((a, b) => b.priority - a.priority)
  }

  /**
   * 开始预加载
   */
  async startPreload() {
    if (this.isPreloading || this.preloadQueue.length === 0) {
      return
    }
    
    this.isPreloading = true
    console.log('Starting data preload...')
    
    // 并发预加载，但限制并发数
    const concurrency = 3
    const chunks = this.chunkArray(this.preloadQueue, concurrency)
    
    for (const chunk of chunks) {
      await Promise.allSettled(
        chunk.map(task => this.executePreloadTask(task))
      )
    }
    
    this.isPreloading = false
    this.preloadQueue = []
    console.log('Data preload completed')
  }

  /**
   * 执行预加载任务
   * @param {Object} task 预加载任务
   */
  async executePreloadTask(task) {
    let retryCount = 0
    
    while (retryCount <= task.retryCount) {
      try {
        console.log(`Preloading: ${task.key}`)
        const data = await task.loadFunction()
        
        if (data) {
          this.preloadedData.set(task.key, {
            data,
            timestamp: Date.now(),
            cacheTime: task.cacheTime
          })
          console.log(`Preloaded successfully: ${task.key}`)
        }
        
        break
      } catch (error) {
        retryCount++
        console.warn(`Preload failed (${retryCount}/${task.retryCount + 1}): ${task.key}`, error)
        
        if (retryCount <= task.retryCount) {
          // 指数退避重试
          await this.delay(Math.pow(2, retryCount) * 1000)
        }
      }
    }
  }

  /**
   * 获取预加载的数据
   * @param {string} key 数据键
   * @returns {any|null} 预加载的数据或null
   */
  getPreloadedData(key) {
    const cached = this.preloadedData.get(key)
    
    if (!cached) {
      return null
    }
    
    // 检查是否过期
    if (Date.now() - cached.timestamp > cached.cacheTime) {
      this.preloadedData.delete(key)
      return null
    }
    
    return cached.data
  }

  /**
   * 清除预加载数据
   * @param {string} key 可选，指定要清除的数据键
   */
  clearPreloadedData(key) {
    if (key) {
      this.preloadedData.delete(key)
    } else {
      this.preloadedData.clear()
    }
  }

  /**
   * 数组分块
   * @param {Array} array 原数组
   * @param {number} size 块大小
   * @returns {Array} 分块后的数组
   */
  chunkArray(array, size) {
    const chunks = []
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size))
    }
    return chunks
  }

  /**
   * 延迟函数
   * @param {number} ms 延迟毫秒数
   * @returns {Promise}
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * 预加载常用数据
   */
  preloadCommonData() {
    // 预加载用户信息
    this.addPreloadTask('userProfile', async () => {
      const userInfo = wx.getStorageSync('userInfo')
      if (userInfo && userInfo.id) {
        return await http.get(`/users/profile/${userInfo.id}`)
      }
      return null
    }, { priority: 10 })

    // 预加载食材分类
    this.addPreloadTask('ingredientCategories', async () => {
      return await http.get('/ingredients/categories')
    }, { priority: 8 })

    // 预加载知识分类
    this.addPreloadTask('knowledgeCategories', async () => {
      return await http.get('/knowledge/categories')
    }, { priority: 6 })

    // 预加载热门食材
    this.addPreloadTask('popularIngredients', async () => {
      return await http.get('/ingredients/popular', {}, { cacheTime: 60 * 60 * 1000 })
    }, { priority: 5 })

    // 预加载今日推荐
    this.addPreloadTask('todayRecommendations', async () => {
      const userInfo = wx.getStorageSync('userInfo')
      if (userInfo && userInfo.id) {
        return await http.get(`/recommendations/daily/${userInfo.id}`)
      }
      return null
    }, { priority: 9 })
  }

  /**
   * 获取预加载统计
   * @returns {Object} 统计信息
   */
  getStats() {
    return {
      queueLength: this.preloadQueue.length,
      preloadedCount: this.preloadedData.size,
      isPreloading: this.isPreloading
    }
  }
}

// 创建全局数据预加载器实例
const dataPreloader = new DataPreloader()

module.exports = dataPreloader