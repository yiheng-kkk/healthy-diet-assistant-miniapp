// utils/request.js
// 网络请求封装

const app = getApp()
const cacheManager = require('./cacheManager')
const errorHandler = require('./errorHandler')
const networkManager = require('./networkManager')

// 请求配置
const config = {
  baseURL: 'https://api.example.com', // 开发环境使用模拟URL
  timeout: 10000,
  header: {
    'Content-Type': 'application/json'
  }
}

// 请求拦截器
const requestInterceptor = (options) => {
  // 添加loading
  wx.showLoading({
    title: '加载中...',
    mask: true
  })

  // 添加token
  const token = wx.getStorageSync('token')
  if (token) {
    options.header = {
      ...options.header,
      'Authorization': `Bearer ${token}`
    }
  }

  return options
}

// 响应拦截器
const responseInterceptor = (response) => {
  wx.hideLoading()

  const { statusCode, data } = response

  // HTTP状态码检查
  if (statusCode >= 200 && statusCode < 300) {
    // 业务状态码检查
    if (data.code === 0 || data.success) {
      return data
    } else {
      // 业务错误处理
      handleBusinessError(data)
      return Promise.reject(data)
    }
  } else {
    // HTTP错误处理
    handleHttpError(statusCode)
    return Promise.reject(response)
  }
}

// 错误处理
const handleHttpError = (statusCode, context = {}) => {
  const error = {
    statusCode,
    type: 'http_error',
    context
  }
  
  // 特殊处理401错误
  if (statusCode === 401) {
    // 清除token并跳转到登录页
    wx.removeStorageSync('token')
    wx.removeStorageSync('userInfo')
    wx.reLaunch({
      url: '/pages/login/login'
    })
    return
  }
  
  // 使用全局错误处理器
  errorHandler.handleError(error, context)
}

const handleBusinessError = (data, context = {}) => {
  const error = {
    ...data,
    type: 'business_error',
    context
  }
  
  // 使用全局错误处理器
  errorHandler.handleError(error, context)
}

// 网络状态检查
const checkNetwork = () => {
  return new Promise((resolve, reject) => {
    const networkStatus = networkManager.getNetworkStatus()
    
    if (!networkStatus.isOnline) {
      const error = new Error('网络连接失败')
      error.type = 'network_error'
      reject(error)
    } else {
      resolve(networkStatus.networkType)
    }
  })
}

// 生成缓存键
const generateCacheKey = (url, method, data) => {
  const key = `${method}_${url}_${JSON.stringify(data || {})}`
  return key.replace(/[^a-zA-Z0-9_]/g, '_')
}

// 获取模拟数据
const getMockData = (url, method, data) => {
  // 食材分类模拟数据
  if (url === '/ingredients/categories') {
    return {
      success: true,
      data: [
        { id: '1', name: '谷物类', icon: '🌾', count: 15 },
        { id: '2', name: '蔬菜类', icon: '🥬', count: 25 },
        { id: '3', name: '水果类', icon: '🍎', count: 20 },
        { id: '4', name: '肉类', icon: '🥩', count: 12 },
        { id: '5', name: '鱼类', icon: '🐟', count: 8 },
        { id: '6', name: '蛋奶类', icon: '🥛', count: 10 },
        { id: '7', name: '坚果类', icon: '🥜', count: 6 },
        { id: '8', name: '调味品', icon: '🧂', count: 15 }
      ]
    }
  }

  // 用户资料模拟数据
  if (url === '/user/profile') {
    return {
      success: true,
      data: {
        id: 'demo_user_123',
        name: '演示用户',
        avatar: '/images/default-avatar.png',
        age: 28,
        gender: 'male',
        height: 175,
        weight: 70,
        activityLevel: 'moderate',
        goals: ['weight_loss', 'health_improvement'],
        preferences: {
          cuisineTypes: ['chinese', 'mediterranean'],
          dietaryRestrictions: ['vegetarian'],
          allergies: ['peanuts']
        }
      }
    }
  }

  // 今日推荐模拟数据
  if (url === '/recommendations/today') {
    return {
      success: true,
      data: [
        {
          id: 'rec_1',
          title: '营养均衡早餐',
          description: '燕麦粥配新鲜水果，提供丰富的纤维和维生素',
          imageUrl: '/images/breakfast.jpg',
          nutritionScore: 4.5,
          difficulty: '简单',
          preparationTime: 15,
          calories: 320,
          protein: 12,
          fat: 8,
          carbohydrates: 45
        },
        {
          id: 'rec_2',
          title: '健康午餐搭配',
          description: '糙米饭配清炒时蔬，营养丰富又美味',
          imageUrl: '/images/lunch.jpg',
          nutritionScore: 4.2,
          difficulty: '中等',
          preparationTime: 25,
          calories: 450,
          protein: 18,
          fat: 12,
          carbohydrates: 55
        }
      ]
    }
  }

  // 知识分类模拟数据
  if (url === '/knowledge/categories') {
    return {
      success: true,
      data: [
        { id: '1', name: '营养基础', icon: '📚', count: 12 },
        { id: '2', name: '健康饮食', icon: '🥗', count: 18 },
        { id: '3', name: '减肥瘦身', icon: '⚖️', count: 15 },
        { id: '4', name: '增肌健身', icon: '💪', count: 10 },
        { id: '5', name: '特殊人群', icon: '👥', count: 8 },
        { id: '6', name: '食材百科', icon: '🥬', count: 25 }
      ]
    }
  }

  // 热门食材模拟数据
  if (url === '/ingredients/popular') {
    return {
      success: true,
      data: [
        { id: '1', name: '鸡胸肉', category: '肉类', calories: 165, protein: 31, fat: 3.6 },
        { id: '2', name: '西兰花', category: '蔬菜类', calories: 34, protein: 2.8, fat: 0.4 },
        { id: '3', name: '燕麦', category: '谷物类', calories: 389, protein: 16.9, fat: 6.9 },
        { id: '4', name: '三文鱼', category: '鱼类', calories: 208, protein: 25, fat: 12 },
        { id: '5', name: '鸡蛋', category: '蛋奶类', calories: 155, protein: 12.6, fat: 11.3 },
        { id: '6', name: '菠菜', category: '蔬菜类', calories: 23, protein: 2.9, fat: 0.4 },
        { id: '7', name: '红薯', category: '蔬菜类', calories: 86, protein: 1.6, fat: 0.1 },
        { id: '8', name: '杏仁', category: '坚果类', calories: 579, protein: 21.2, fat: 49.9 }
      ]
    }
  }

  // 默认返回null，表示不使用模拟数据
  return null
}

// 基础请求方法
const request = (options) => {
  return new Promise(async (resolve, reject) => {
    try {
      const method = options.method || 'GET'
      const cacheKey = generateCacheKey(options.url, method, options.data)
      
      // 检查缓存（仅对GET请求启用缓存）
      if (method === 'GET' && options.useCache !== false) {
        const cachedData = cacheManager.get(cacheKey)
        if (cachedData) {
          console.log('Using cached data for:', options.url)
          resolve(cachedData)
          return
        }
      }

      // 开发环境使用模拟数据
      if (wx.getAccountInfoSync().miniProgram.envVersion === 'develop') {
        console.log('Development mode: using mock data for:', options.url)
        const mockData = getMockData(options.url, method, options.data)
        if (mockData) {
          // 缓存模拟数据
          if (method === 'GET') {
            cacheManager.set(cacheKey, mockData)
          }
          resolve(mockData)
          return
        }
      }

      // 如果不在开发环境或没有模拟数据，跳过网络请求
      console.log('Skipping network request for:', options.url)
      resolve({
        success: true,
        data: [],
        message: '开发环境使用模拟数据'
      })
      return

      // 检查网络状态
      await checkNetwork()

      // 请求拦截
      const requestOptions = requestInterceptor({
        url: config.baseURL + options.url,
        method,
        data: options.data || {},
        header: {
          ...config.header,
          ...options.header
        },
        timeout: options.timeout || config.timeout
      })

      // 发起请求
      wx.request({
        ...requestOptions,
        success: (response) => {
          try {
            const result = responseInterceptor(response)
            
            // 缓存GET请求的成功响应
            if (method === 'GET' && options.useCache !== false && result) {
              const cacheTime = options.cacheTime || 30 * 60 * 1000 // 默认30分钟
              cacheManager.set(cacheKey, result, cacheTime)
            }
            
            resolve(result)
          } catch (error) {
            reject(error)
          }
        },
        fail: (error) => {
          wx.hideLoading()
          
          const requestContext = {
            url: options.url,
            method,
            data: options.data
          }
          
          // 网络失败时尝试使用缓存数据
          if (method === 'GET' && options.useCache !== false) {
            const cachedData = cacheManager.get(cacheKey)
            if (cachedData) {
              console.log('Using cached data due to network failure:', options.url)
              wx.showToast({
                title: '网络异常，显示缓存数据',
                icon: 'none',
                duration: 1500
              })
              resolve(cachedData)
              return
            }
          }
          
          // 如果是非GET请求且网络异常，加入离线队列
          if (method !== 'GET' && !networkManager.getNetworkStatus().isOnline) {
            networkManager.addToOfflineQueue({
              url: requestOptions.url,
              method,
              data: requestOptions.data,
              header: requestOptions.header
            })
          }
          
          // 使用全局错误处理器
          errorHandler.handleError(error, requestContext)
          reject(error)
        }
      })
    } catch (error) {
      reject(error)
    }
  })
}

// 便捷方法
const http = {
  get: (url, params = {}, options = {}) => {
    return request({
      url,
      method: 'GET',
      data: params,
      ...options
    })
  },

  post: (url, data = {}, options = {}) => {
    return request({
      url,
      method: 'POST',
      data,
      ...options
    })
  },

  put: (url, data = {}, options = {}) => {
    return request({
      url,
      method: 'PUT',
      data,
      ...options
    })
  },

  delete: (url, data = {}, options = {}) => {
    return request({
      url,
      method: 'DELETE',
      data,
      ...options
    })
  }
}

// 设置基础URL
http.setBaseURL = (baseURL) => {
  config.baseURL = baseURL
}

// 缓存管理方法
http.cache = {
  // 清除指定URL的缓存
  clear: (url, method = 'GET', data = {}) => {
    const cacheKey = generateCacheKey(url, method, data)
    cacheManager.remove(cacheKey)
  },
  
  // 清除所有缓存
  clearAll: () => {
    cacheManager.clear()
  },
  
  // 获取缓存统计
  getStats: () => {
    return cacheManager.getStats()
  },
  
  // 预加载数据到缓存
  preload: async (url, params = {}, options = {}) => {
    try {
      await http.get(url, params, { ...options, useCache: true })
    } catch (error) {
      console.warn('Preload failed:', url, error)
    }
  }
}

module.exports = http