// services/ingredientService.js
// 食材服务层 - 前端API接口

const util = require('../utils/util')

/**
 * 食材服务类
 * 提供食材相关的API调用接口
 */
class IngredientService {

  /**
   * 搜索食材
   * @param {string} keyword 搜索关键词
   * @param {object} options 搜索选项
   * @returns {Promise<object>} 搜索结果
   */
  static async searchIngredients(keyword, options = {}) {
    try {
      const {
        category = null,
        dietaryTags = [],
        excludeAllergens = [],
        limit = 20,
        offset = 0,
        showLoading = true
      } = options

      if (showLoading) {
        wx.showLoading({ title: '搜索中...' })
      }

      const result = await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'search',
          data: {
            keyword: keyword.trim(),
            category,
            dietaryTags,
            excludeAllergens,
            limit,
            offset
          }
        }
      })

      if (showLoading) {
        wx.hideLoading()
      }

      if (result.result.success) {
        // 保存搜索历史
        if (keyword.trim()) {
          this.saveSearchHistory(keyword.trim())
        }

        return {
          success: true,
          data: result.result.data
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      if (options.showLoading) {
        wx.hideLoading()
      }
      console.error('搜索食材失败:', error)
      
      if (error.message !== 'EMPTY_KEYWORD') {
        util.showError('搜索失败，请重试')
      }
      
      throw error
    }
  }

  /**
   * 根据ID获取食材详情
   * @param {string} ingredientId 食材ID
   * @returns {Promise<object>} 食材详情
   */
  static async getIngredientById(ingredientId) {
    try {
      wx.showLoading({ title: '加载中...' })

      const result = await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'getById',
          data: { ingredientId }
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        return {
          success: true,
          data: result.result.data
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      wx.hideLoading()
      console.error('获取食材详情失败:', error)
      util.showError('加载失败，请重试')
      throw error
    }
  }

  /**
   * 获取热门食材
   * @param {number} limit 数量限制
   * @returns {Promise<object>} 热门食材列表
   */
  static async getPopularIngredients(limit = 20) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'getPopular',
          data: { limit }
        }
      })

      if (result.result.success) {
        return {
          success: true,
          data: result.result.data
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      console.error('获取热门食材失败:', error)
      // 热门食材加载失败不显示错误提示，返回空数组
      return {
        success: false,
        data: []
      }
    }
  }

  /**
   * 获取推荐食材
   * @param {object} userPreferences 用户偏好
   * @returns {Promise<object>} 推荐食材列表
   */
  static async getRecommendedIngredients(userPreferences = {}) {
    try {
      const {
        dietaryRestrictions = [],
        allergies = [],
        limit = 10
      } = userPreferences

      const result = await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'getRecommended',
          data: {
            dietaryRestrictions,
            allergies,
            limit
          }
        }
      })

      if (result.result.success) {
        return {
          success: true,
          data: result.result.data
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      console.error('获取推荐食材失败:', error)
      // 推荐食材加载失败不显示错误提示，返回空数组
      return {
        success: false,
        data: []
      }
    }
  }

  /**
   * 获取食材分类
   * @returns {Promise<object>} 分类列表
   */
  static async getCategories() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'getCategories'
        }
      })

      if (result.result.success) {
        return {
          success: true,
          data: result.result.data
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      console.error('获取食材分类失败:', error)
      // 返回默认分类
      return {
        success: false,
        data: this.getDefaultCategories()
      }
    }
  }

  /**
   * 根据分类获取食材
   * @param {string} category 分类
   * @param {object} options 查询选项
   * @returns {Promise<object>} 食材列表
   */
  static async getIngredientsByCategory(category, options = {}) {
    try {
      const {
        limit = 50,
        offset = 0,
        sortBy = 'name',
        sortOrder = 'asc'
      } = options

      wx.showLoading({ title: '加载中...' })

      const result = await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'getByCategory',
          data: {
            category,
            limit,
            offset,
            sortBy,
            sortOrder
          }
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        return {
          success: true,
          data: result.result.data
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      wx.hideLoading()
      console.error('获取分类食材失败:', error)
      util.showError('加载失败，请重试')
      throw error
    }
  }

  /**
   * 保存搜索历史
   * @param {string} keyword 搜索关键词
   * @returns {Promise<void>}
   */
  static async saveSearchHistory(keyword) {
    try {
      await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'saveSearchHistory',
          data: { keyword }
        }
      })
    } catch (error) {
      console.error('保存搜索历史失败:', error)
      // 搜索历史保存失败不影响主要功能，静默处理
    }
  }

  /**
   * 获取搜索历史
   * @returns {Promise<Array>} 搜索历史列表
   */
  static async getSearchHistory() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'getSearchHistory'
        }
      })

      if (result.result.success) {
        return result.result.data
      } else {
        return []
      }
    } catch (error) {
      console.error('获取搜索历史失败:', error)
      return []
    }
  }

  /**
   * 清除搜索历史
   * @returns {Promise<boolean>} 是否成功
   */
  static async clearSearchHistory() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'clearSearchHistory'
        }
      })

      if (result.result.success) {
        util.showSuccess('搜索历史已清除')
        return true
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      console.error('清除搜索历史失败:', error)
      util.showError('清除失败，请重试')
      return false
    }
  }

  /**
   * 获取搜索建议
   * @param {string} keyword 关键词
   * @returns {Promise<Array>} 建议列表
   */
  static async getSearchSuggestions(keyword) {
    try {
      if (!keyword || keyword.length < 2) {
        return []
      }

      // 使用专门的建议接口
      const result = await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'getSearchSuggestions',
          data: { keyword, limit: 8 }
        }
      })

      if (result.result.success) {
        return result.result.data.map(suggestion => ({
          keyword: suggestion.text,
          type: suggestion.type,
          category: suggestion.category,
          score: suggestion.score
        }))
      }

      return []
    } catch (error) {
      console.error('获取搜索建议失败:', error)
      // 降级到简单搜索
      return await this.getFallbackSuggestions(keyword)
    }
  }

  /**
   * 获取降级搜索建议
   * @param {string} keyword 关键词
   * @returns {Promise<Array>} 建议列表
   */
  static async getFallbackSuggestions(keyword) {
    try {
      const result = await this.searchIngredients(keyword, {
        limit: 6,
        showLoading: false,
        fuzzySearch: false
      })

      if (result.success) {
        return result.data.ingredients.map(ingredient => ({
          keyword: ingredient.name,
          type: 'ingredient',
          category: ingredient.category,
          score: 50
        }))
      }

      return []
    } catch (error) {
      console.error('获取降级搜索建议失败:', error)
      return []
    }
  }

  /**
   * 计算食材营养成分
   * @param {string} ingredientId 食材ID
   * @param {number} weight 重量(g)
   * @returns {Promise<object>} 营养成分
   */
  static async calculateNutrition(ingredientId, weight) {
    try {
      const ingredientResult = await this.getIngredientById(ingredientId)
      
      if (!ingredientResult.success) {
        throw new Error('食材不存在')
      }

      const ingredient = ingredientResult.data
      const ratio = weight / 100 // 基于100g的比例

      const nutrition = {}
      Object.keys(ingredient.nutrition).forEach(key => {
        nutrition[key] = Math.round(ingredient.nutrition[key] * ratio * 100) / 100
      })

      return {
        success: true,
        data: {
          ingredientName: ingredient.name,
          weight,
          nutrition
        }
      }
    } catch (error) {
      console.error('计算营养成分失败:', error)
      throw error
    }
  }

  /**
   * 格式化营养信息显示
   * @param {object} nutrition 营养信息
   * @returns {object} 格式化后的营养信息
   */
  static formatNutritionDisplay(nutrition) {
    return {
      calories: `${nutrition.calories || 0} 千卡`,
      protein: `${nutrition.protein || 0} g`,
      fat: `${nutrition.fat || 0} g`,
      carbohydrates: `${nutrition.carbohydrates || 0} g`,
      fiber: `${nutrition.fiber || 0} g`,
      sugar: `${nutrition.sugar || 0} g`,
      sodium: `${nutrition.sodium || 0} mg`,
      calcium: `${nutrition.calcium || 0} mg`,
      iron: `${nutrition.iron || 0} mg`,
      vitaminC: `${nutrition.vitaminC || 0} mg`
    }
  }

  /**
   * 获取营养等级颜色
   * @param {string} grade 营养等级
   * @returns {string} 颜色值
   */
  static getGradeColor(grade) {
    const colorMap = {
      'A': '#52C41A', // 成功绿色
      'B': '#73D13D', // 浅成功绿色
      'C': '#FFC107', // 黄色
      'D': '#FF9800', // 橙色
      'F': '#F44336'  // 红色
    }
    return colorMap[grade] || '#9E9E9E'
  }

  /**
   * 获取营养等级描述
   * @param {string} grade 营养等级
   * @returns {string} 描述文本
   */
  static getGradeDescription(grade) {
    const descriptionMap = {
      'A': '营养价值极高',
      'B': '营养价值较高',
      'C': '营养价值一般',
      'D': '营养价值较低',
      'F': '营养价值很低'
    }
    return descriptionMap[grade] || '未评级'
  }

  /**
   * 获取默认分类（离线使用）
   * @returns {Array} 默认分类列表
   */
  static getDefaultCategories() {
    return [
      { id: 'vegetables', name: '蔬菜类', nameEn: 'Vegetables' },
      { id: 'fruits', name: '水果类', nameEn: 'Fruits' },
      { id: 'grains', name: '谷物类', nameEn: 'Grains' },
      { id: 'meat', name: '肉类', nameEn: 'Meat' },
      { id: 'seafood', name: '海鲜类', nameEn: 'Seafood' },
      { id: 'dairy', name: '乳制品', nameEn: 'Dairy' },
      { id: 'eggs', name: '蛋类', nameEn: 'Eggs' },
      { id: 'nuts', name: '坚果类', nameEn: 'Nuts' },
      { id: 'legumes', name: '豆类', nameEn: 'Legumes' },
      { id: 'oils', name: '油脂类', nameEn: 'Oils' }
    ]
  }

  /**
   * 验证搜索关键词
   * @param {string} keyword 关键词
   * @returns {object} 验证结果
   */
  static validateSearchKeyword(keyword) {
    const errors = []

    if (!keyword || keyword.trim().length === 0) {
      errors.push('请输入搜索关键词')
    } else if (keyword.trim().length > 50) {
      errors.push('搜索关键词不能超过50个字符')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 获取食材图标
   * @param {string} category 分类
   * @returns {string} 图标emoji
   */
  static getCategoryIcon(category) {
    const iconMap = {
      'vegetables': '🥬',
      'fruits': '🍎',
      'grains': '🌾',
      'meat': '🥩',
      'seafood': '🐟',
      'dairy': '🥛',
      'eggs': '🥚',
      'nuts': '🥜',
      'legumes': '🫘',
      'oils': '🫒',
      'beverages': '🥤',
      'herbs': '🌿',
      'spices': '🌶️',
      'condiments': '🧂',
      'other': '🍽️'
    }
    return iconMap[category] || '🍽️'
  }

  /**
   * 缓存热门食材到本地
   * @param {Array} ingredients 食材列表
   */
  static cachePopularIngredients(ingredients) {
    try {
      util.setStorage('popularIngredients', ingredients, 3600000) // 缓存1小时
    } catch (error) {
      console.error('缓存热门食材失败:', error)
    }
  }

  /**
   * 从本地获取缓存的热门食材
   * @returns {Array} 缓存的食材列表
   */
  static getCachedPopularIngredients() {
    try {
      return util.getStorage('popularIngredients', [])
    } catch (error) {
      console.error('获取缓存的热门食材失败:', error)
      return []
    }
  }

  /**
   * 获取热门搜索关键词
   * @param {number} limit 数量限制
   * @returns {Promise<Array>} 热门搜索列表
   */
  static async getPopularSearches(limit = 10) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'getPopularSearches',
          data: { limit, days: 7 }
        }
      })

      if (result.result.success) {
        return result.result.data
      }

      return []
    } catch (error) {
      console.error('获取热门搜索失败:', error)
      return []
    }
  }

  /**
   * 缓存搜索结果
   * @param {string} keyword 搜索关键词
   * @param {Array} results 搜索结果
   * @returns {Promise<boolean>} 是否成功
   */
  static async cacheSearchResults(keyword, results) {
    try {
      await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'cacheSearchResults',
          data: {
            keyword,
            results,
            expireTime: 3600000 // 1小时
          }
        }
      })
      return true
    } catch (error) {
      console.error('缓存搜索结果失败:', error)
      return false
    }
  }

  /**
   * 智能搜索（支持模糊匹配、拼音等）
   * @param {string} keyword 搜索关键词
   * @param {object} options 搜索选项
   * @returns {Promise<object>} 搜索结果
   */
  static async smartSearch(keyword, options = {}) {
    try {
      const {
        category = null,
        dietaryTags = [],
        excludeAllergens = [],
        limit = 20,
        offset = 0,
        showLoading = true,
        enableCache = true
      } = options

      if (showLoading) {
        wx.showLoading({ title: '智能搜索中...' })
      }

      const result = await wx.cloud.callFunction({
        name: 'ingredient',
        data: {
          action: 'search',
          data: {
            keyword: keyword.trim(),
            category,
            dietaryTags,
            excludeAllergens,
            limit,
            offset,
            fuzzySearch: true
          }
        }
      })

      if (showLoading) {
        wx.hideLoading()
      }

      if (result.result.success) {
        // 保存搜索历史
        if (keyword.trim()) {
          this.saveSearchHistory(keyword.trim())
        }

        // 缓存搜索结果
        if (enableCache && result.result.data.ingredients.length > 0) {
          this.cacheSearchResults(keyword.trim(), result.result.data.ingredients)
        }

        return {
          success: true,
          data: result.result.data
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      if (options.showLoading) {
        wx.hideLoading()
      }
      console.error('智能搜索失败:', error)
      
      if (error.message !== 'EMPTY_KEYWORD') {
        util.showError('搜索失败，请重试')
      }
      
      throw error
    }
  }

  /**
   * 获取搜索建议（增强版）
   * @param {string} keyword 关键词
   * @param {object} options 选项
   * @returns {Promise<Array>} 建议列表
   */
  static async getEnhancedSearchSuggestions(keyword, options = {}) {
    try {
      if (!keyword || keyword.length < 1) {
        // 返回热门搜索作为建议
        const popularSearches = await this.getPopularSearches(5)
        return popularSearches.map(item => ({
          keyword: item.keyword,
          type: 'popular',
          category: 'hot',
          count: item.count
        }))
      }

      if (keyword.length < 2) {
        return []
      }

      const suggestions = await this.getSearchSuggestions(keyword)
      
      // 添加搜索历史匹配
      const searchHistory = await this.getSearchHistory()
      const historyMatches = searchHistory
        .filter(historyItem => 
          historyItem.toLowerCase().includes(keyword.toLowerCase())
        )
        .slice(0, 3)
        .map(historyItem => ({
          keyword: historyItem,
          type: 'history',
          category: 'recent',
          score: 70
        }))

      // 合并并去重
      const allSuggestions = [...suggestions, ...historyMatches]
      const uniqueSuggestions = []
      const seenKeywords = new Set()

      for (const suggestion of allSuggestions) {
        if (!seenKeywords.has(suggestion.keyword)) {
          seenKeywords.add(suggestion.keyword)
          uniqueSuggestions.push(suggestion)
        }
      }

      // 按分数排序
      uniqueSuggestions.sort((a, b) => (b.score || 0) - (a.score || 0))

      return uniqueSuggestions.slice(0, options.limit || 8)
    } catch (error) {
      console.error('获取增强搜索建议失败:', error)
      return []
    }
  }

  /**
   * 搜索性能优化
   * @param {string} keyword 关键词
   * @returns {Promise<object>} 优化后的搜索结果
   */
  static async optimizedSearch(keyword, options = {}) {
    try {
      // 检查本地缓存
      const cacheKey = `search_${keyword.toLowerCase().trim()}`
      const cachedResult = util.getStorage(cacheKey)
      
      if (cachedResult && Date.now() - cachedResult.timestamp < 300000) { // 5分钟缓存
        return {
          success: true,
          data: cachedResult.data,
          fromCache: true
        }
      }

      // 执行搜索
      const result = await this.smartSearch(keyword, options)
      
      if (result.success) {
        // 缓存结果
        util.setStorage(cacheKey, {
          data: result.data,
          timestamp: Date.now()
        }, 300000) // 5分钟过期
      }

      return result
    } catch (error) {
      console.error('优化搜索失败:', error)
      throw error
    }
  }
}

module.exports = IngredientService