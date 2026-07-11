// cloudfunctions/ingredient/index.js
// 食材管理云函数

const cloud = require('wx-server-sdk')
const Ingredient = require('../../models/Ingredient')
const IngredientRepository = require('../../models/repositories/ingredientRepository')

// 初始化云开发环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 获取数据库引用
const db = cloud.database()
const ingredientRepository = new IngredientRepository(db)

/**
 * 云函数主入口
 * 根据event.action分发到不同的处理函数
 */
exports.main = async (event, context) => {
  const { action, data } = event
  const { OPENID } = cloud.getWXContext()

  try {
    switch (action) {
      case 'search':
        return await searchIngredients(data)
      case 'getById':
        return await getIngredientById(data)
      case 'getPopular':
        return await getPopularIngredients(data)
      case 'getRecommended':
        return await getRecommendedIngredients(data)
      case 'getCategories':
        return await getCategories()
      case 'getByCategory':
        return await getIngredientsByCategory(data)
      case 'saveSearchHistory':
        return await saveSearchHistory(data, OPENID)
      case 'getSearchHistory':
        return await getSearchHistory(OPENID)
      case 'clearSearchHistory':
        return await clearSearchHistory(OPENID)
      case 'getSearchSuggestions':
        return await getSearchSuggestions(data)
      case 'getPopularSearches':
        return await getPopularSearches(data)
      case 'cacheSearchResults':
        return await cacheSearchResults(data, OPENID)
      default:
        throw new Error(`未知的操作: ${action}`)
    }
  } catch (error) {
    console.error('食材云函数执行失败:', error)
    return {
      success: false,
      error: error.message,
      code: error.code || 'UNKNOWN_ERROR'
    }
  }
}

/**
 * 搜索食材
 */
async function searchIngredients(data) {
  try {
    const { 
      keyword, 
      category = null, 
      dietaryTags = [], 
      excludeAllergens = [], 
      limit = 20, 
      offset = 0,
      fuzzySearch = true
    } = data

    if (!keyword || keyword.trim().length === 0) {
      return {
        success: false,
        error: '搜索关键词不能为空',
        code: 'EMPTY_KEYWORD'
      }
    }

    // 增强的搜索逻辑
    let ingredients = []
    
    if (fuzzySearch) {
      // 模糊搜索：支持拼音、别名、部分匹配
      ingredients = await performFuzzySearch(keyword.trim(), {
        category,
        dietaryTags,
        excludeAllergens,
        limit: limit * 2, // 获取更多结果用于排序
        offset
      })
    } else {
      // 精确搜索
      ingredients = await ingredientRepository.search(keyword, {
        category,
        dietaryTags,
        excludeAllergens,
        limit,
        offset
      })
    }

    // 按相关性排序并限制结果数量
    ingredients = ingredients.slice(0, limit)

    // 格式化返回数据
    const formattedIngredients = ingredients.map(ingredient => ({
      id: ingredient.id,
      name: ingredient.name,
      nameEn: ingredient.nameEn,
      aliases: ingredient.aliases,
      category: ingredient.category,
      imageUrl: ingredient.imageUrl,
      nutrition: {
        calories: ingredient.nutrition.calories,
        protein: ingredient.nutrition.protein,
        fat: ingredient.nutrition.fat,
        carbohydrates: ingredient.nutrition.carbohydrates,
        fiber: ingredient.nutrition.fiber
      },
      highlights: ingredient.getNutritionHighlights(),
      grade: ingredient.getNutritionGrade(),
      matchScore: ingredient._matchScore || 0
    }))

    // 记录搜索统计
    await recordSearchStats(keyword.trim(), formattedIngredients.length)

    return {
      success: true,
      data: {
        ingredients: formattedIngredients,
        total: formattedIngredients.length,
        hasMore: formattedIngredients.length === limit,
        searchTime: Date.now(),
        suggestions: await generateSearchSuggestions(keyword.trim(), formattedIngredients)
      }
    }
  } catch (error) {
    throw error
  }
}

/**
 * 根据ID获取食材详情
 */
async function getIngredientById(data) {
  try {
    const { ingredientId } = data

    if (!ingredientId) {
      return {
        success: false,
        error: '食材ID不能为空',
        code: 'MISSING_INGREDIENT_ID'
      }
    }

    const ingredient = await ingredientRepository.findById(ingredientId)

    if (!ingredient) {
      return {
        success: false,
        error: '食材不存在',
        code: 'INGREDIENT_NOT_FOUND'
      }
    }

    // 返回完整的食材信息
    return {
      success: true,
      data: {
        id: ingredient.id,
        name: ingredient.name,
        nameEn: ingredient.nameEn,
        aliases: ingredient.aliases,
        category: ingredient.category,
        subcategory: ingredient.subcategory,
        description: ingredient.description,
        imageUrl: ingredient.imageUrl,
        nutrition: ingredient.nutrition,
        healthBenefits: ingredient.healthBenefits,
        allergens: ingredient.allergens,
        dietaryTags: ingredient.dietaryTags,
        glycemicIndex: ingredient.glycemicIndex,
        servingSize: ingredient.servingSize,
        servingUnit: ingredient.servingUnit,
        commonPortions: ingredient.commonPortions,
        preparationMethods: ingredient.preparationMethods,
        storageInstructions: ingredient.storageInstructions,
        seasonality: ingredient.seasonality,
        highlights: ingredient.getNutritionHighlights(),
        grade: ingredient.getNutritionGrade(),
        portions: ingredient.getPortionNutrition()
      }
    }
  } catch (error) {
    throw error
  }
}

/**
 * 获取热门食材
 */
async function getPopularIngredients(data) {
  try {
    const { limit = 20 } = data

    const ingredients = await ingredientRepository.getPopularIngredients(limit)

    const formattedIngredients = ingredients.map(ingredient => ({
      id: ingredient.id,
      name: ingredient.name,
      category: ingredient.category,
      imageUrl: ingredient.imageUrl,
      nutrition: {
        calories: ingredient.nutrition.calories,
        protein: ingredient.nutrition.protein
      },
      grade: ingredient.getNutritionGrade()
    }))

    return {
      success: true,
      data: formattedIngredients
    }
  } catch (error) {
    throw error
  }
}

/**
 * 获取推荐食材
 */
async function getRecommendedIngredients(data) {
  try {
    const { 
      dietaryRestrictions = [], 
      allergies = [], 
      limit = 10 
    } = data

    const ingredients = await ingredientRepository.getRecommendedIngredients(
      dietaryRestrictions, 
      allergies, 
      limit
    )

    const formattedIngredients = ingredients.map(ingredient => ({
      id: ingredient.id,
      name: ingredient.name,
      category: ingredient.category,
      imageUrl: ingredient.imageUrl,
      nutrition: {
        calories: ingredient.nutrition.calories,
        protein: ingredient.nutrition.protein
      },
      highlights: ingredient.getNutritionHighlights(),
      grade: ingredient.getNutritionGrade(),
      reason: getRecommendationReason(ingredient)
    }))

    return {
      success: true,
      data: formattedIngredients
    }
  } catch (error) {
    throw error
  }
}

/**
 * 获取食材分类
 */
async function getCategories() {
  try {
    const categories = await ingredientRepository.getCategories()

    return {
      success: true,
      data: categories
    }
  } catch (error) {
    throw error
  }
}

/**
 * 根据分类获取食材
 */
async function getIngredientsByCategory(data) {
  try {
    const { 
      category, 
      limit = 50, 
      offset = 0, 
      sortBy = 'name', 
      sortOrder = 'asc' 
    } = data

    if (!category) {
      return {
        success: false,
        error: '分类不能为空',
        code: 'MISSING_CATEGORY'
      }
    }

    const ingredients = await ingredientRepository.findByCategory(category, {
      limit,
      offset,
      sortBy,
      sortOrder
    })

    const formattedIngredients = ingredients.map(ingredient => ({
      id: ingredient.id,
      name: ingredient.name,
      imageUrl: ingredient.imageUrl,
      nutrition: {
        calories: ingredient.nutrition.calories,
        protein: ingredient.nutrition.protein
      },
      grade: ingredient.getNutritionGrade()
    }))

    return {
      success: true,
      data: {
        ingredients: formattedIngredients,
        hasMore: formattedIngredients.length === limit
      }
    }
  } catch (error) {
    throw error
  }
}

/**
 * 保存搜索历史
 */
async function saveSearchHistory(data, openid) {
  try {
    const { keyword } = data

    if (!keyword || keyword.trim().length === 0) {
      return {
        success: false,
        error: '搜索关键词不能为空',
        code: 'EMPTY_KEYWORD'
      }
    }

    // 获取用户搜索历史
    const historyCollection = db.collection('search_history')
    const userHistory = await historyCollection
      .where({ openid })
      .orderBy('createdAt', 'desc')
      .get()

    let historyRecords = userHistory.data || []

    // 移除重复的关键词
    historyRecords = historyRecords.filter(record => record.keyword !== keyword)

    // 添加新的搜索记录到开头
    historyRecords.unshift({
      keyword,
      createdAt: new Date()
    })

    // 限制历史记录数量（最多保留20条）
    if (historyRecords.length > 20) {
      historyRecords = historyRecords.slice(0, 20)
    }

    // 更新或创建用户搜索历史
    const existingHistory = await historyCollection
      .where({ openid })
      .limit(1)
      .get()

    if (existingHistory.data.length > 0) {
      // 更新现有记录
      await historyCollection.doc(existingHistory.data[0]._id).update({
        data: {
          history: historyRecords,
          updatedAt: new Date()
        }
      })
    } else {
      // 创建新记录
      await historyCollection.add({
        data: {
          openid,
          history: historyRecords,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      })
    }

    return {
      success: true,
      data: historyRecords.map(record => record.keyword)
    }
  } catch (error) {
    throw error
  }
}

/**
 * 获取搜索历史
 */
async function getSearchHistory(openid) {
  try {
    const historyCollection = db.collection('search_history')
    const result = await historyCollection
      .where({ openid })
      .limit(1)
      .get()

    if (result.data.length === 0) {
      return {
        success: true,
        data: []
      }
    }

    const historyData = result.data[0]
    const keywords = historyData.history.map(record => record.keyword)

    return {
      success: true,
      data: keywords
    }
  } catch (error) {
    throw error
  }
}

/**
 * 清除搜索历史
 */
async function clearSearchHistory(openid) {
  try {
    const historyCollection = db.collection('search_history')
    const result = await historyCollection
      .where({ openid })
      .get()

    // 删除所有搜索历史记录
    const deletePromises = result.data.map(record => 
      historyCollection.doc(record._id).remove()
    )

    await Promise.all(deletePromises)

    return {
      success: true,
      message: '搜索历史已清除'
    }
  } catch (error) {
    throw error
  }
}

/**
 * 执行模糊搜索
 */
async function performFuzzySearch(keyword, options) {
  try {
    const { category, dietaryTags, excludeAllergens, limit, offset } = options
    
    // 构建查询条件
    let query = db.collection('ingredients').where({ isActive: true })
    
    if (category) {
      query = query.where({ category })
    }
    
    // 获取所有可能匹配的食材
    const result = await query.limit(500).get() // 增加查询数量用于模糊匹配
    
    let ingredients = result.data.map(doc => 
      Ingredient.fromDocument({ _id: doc._id, ...doc })
    )
    
    // 客户端模糊匹配和评分
    const lowerKeyword = keyword.toLowerCase()
    const matchedIngredients = []
    
    for (const ingredient of ingredients) {
      const matchScore = calculateFuzzyMatchScore(ingredient, lowerKeyword)
      if (matchScore > 0) {
        ingredient._matchScore = matchScore
        matchedIngredients.push(ingredient)
      }
    }
    
    // 按匹配分数排序
    matchedIngredients.sort((a, b) => b._matchScore - a._matchScore)
    
    // 应用饮食限制过滤
    let filteredIngredients = matchedIngredients
    
    if (dietaryTags.length > 0) {
      filteredIngredients = filteredIngredients.filter(ingredient => 
        dietaryTags.every(tag => ingredient.dietaryTags.includes(tag))
      )
    }
    
    if (excludeAllergens.length > 0) {
      filteredIngredients = filteredIngredients.filter(ingredient => 
        !ingredient.containsAllergens(excludeAllergens)
      )
    }
    
    return filteredIngredients.slice(offset, offset + limit)
    
  } catch (error) {
    console.error('模糊搜索失败:', error)
    // 降级到普通搜索
    return await ingredientRepository.search(keyword, options)
  }
}

/**
 * 计算模糊匹配分数
 */
function calculateFuzzyMatchScore(ingredient, keyword) {
  let score = 0
  
  // 名称匹配
  const name = ingredient.name.toLowerCase()
  if (name === keyword) {
    score += 100 // 完全匹配
  } else if (name.startsWith(keyword)) {
    score += 80 // 开头匹配
  } else if (name.includes(keyword)) {
    score += 60 // 包含匹配
  } else if (isSubsequence(keyword, name)) {
    score += 40 // 子序列匹配
  }
  
  // 别名匹配
  for (const alias of ingredient.aliases) {
    const aliasLower = alias.toLowerCase()
    if (aliasLower === keyword) {
      score += 90
    } else if (aliasLower.includes(keyword)) {
      score += 50
    }
  }
  
  // 英文名匹配
  if (ingredient.nameEn) {
    const nameEn = ingredient.nameEn.toLowerCase()
    if (nameEn.includes(keyword)) {
      score += 30
    }
  }
  
  // 分类匹配
  if (ingredient.category.toLowerCase().includes(keyword)) {
    score += 20
  }
  
  // 拼音匹配（简单实现）
  if (containsPinyin(ingredient.name, keyword)) {
    score += 25
  }
  
  // 营养等级加权
  const gradeBonus = { 'A': 10, 'B': 8, 'C': 5, 'D': 2, 'F': 0 }
  score += gradeBonus[ingredient.getNutritionGrade()] || 0
  
  return score
}

/**
 * 检查是否为子序列匹配
 */
function isSubsequence(keyword, text) {
  let i = 0
  for (let j = 0; j < text.length && i < keyword.length; j++) {
    if (keyword[i] === text[j]) {
      i++
    }
  }
  return i === keyword.length
}

/**
 * 简单的拼音匹配检查
 */
function containsPinyin(chineseName, keyword) {
  // 简单的拼音首字母匹配
  const pinyinMap = {
    '苹': 'p', '果': 'g', '香': 'x', '蕉': 'j', '西': 'x', '红': 'h', '柿': 's',
    '胡': 'h', '萝': 'l', '卜': 'b', '鸡': 'j', '蛋': 'd', '牛': 'n', '奶': 'n',
    '大': 'd', '米': 'm', '白': 'b', '菜': 'c', '土': 't', '豆': 'd'
  }
  
  let pinyin = ''
  for (const char of chineseName) {
    pinyin += pinyinMap[char] || ''
  }
  
  return pinyin.includes(keyword.toLowerCase())
}

/**
 * 生成搜索建议
 */
async function generateSearchSuggestions(keyword, searchResults) {
  const suggestions = []
  
  // 基于搜索结果生成建议
  const categories = [...new Set(searchResults.map(item => item.category))]
  for (const category of categories.slice(0, 3)) {
    suggestions.push({
      text: `${keyword} ${category}`,
      type: 'category',
      category
    })
  }
  
  // 相关食材建议
  for (const result of searchResults.slice(0, 5)) {
    if (result.name !== keyword) {
      suggestions.push({
        text: result.name,
        type: 'ingredient',
        category: result.category
      })
    }
  }
  
  return suggestions.slice(0, 8)
}

/**
 * 记录搜索统计
 */
async function recordSearchStats(keyword, resultCount) {
  try {
    const statsCollection = db.collection('search_stats')
    const today = new Date().toISOString().split('T')[0]
    
    // 更新或创建搜索统计
    const existingStats = await statsCollection
      .where({ keyword, date: today })
      .limit(1)
      .get()
    
    if (existingStats.data.length > 0) {
      // 更新现有统计
      await statsCollection.doc(existingStats.data[0]._id).update({
        data: {
          searchCount: db.command.inc(1),
          lastResultCount: resultCount,
          updatedAt: new Date()
        }
      })
    } else {
      // 创建新统计
      await statsCollection.add({
        data: {
          keyword,
          date: today,
          searchCount: 1,
          lastResultCount: resultCount,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      })
    }
  } catch (error) {
    console.error('记录搜索统计失败:', error)
    // 统计失败不影响主要功能
  }
}

/**
 * 获取搜索建议
 */
async function getSearchSuggestions(data) {
  try {
    const { keyword, limit = 8 } = data
    
    if (!keyword || keyword.trim().length < 2) {
      return {
        success: true,
        data: []
      }
    }
    
    const suggestions = []
    const lowerKeyword = keyword.toLowerCase().trim()
    
    // 从食材名称生成建议
    const ingredientsResult = await db.collection('ingredients')
      .where({ isActive: true })
      .limit(100)
      .get()
    
    for (const doc of ingredientsResult.data) {
      const ingredient = Ingredient.fromDocument({ _id: doc._id, ...doc })
      
      // 名称匹配
      if (ingredient.name.toLowerCase().includes(lowerKeyword)) {
        suggestions.push({
          text: ingredient.name,
          type: 'ingredient',
          category: ingredient.category,
          score: calculateSuggestionScore(ingredient.name, lowerKeyword)
        })
      }
      
      // 别名匹配
      for (const alias of ingredient.aliases) {
        if (alias.toLowerCase().includes(lowerKeyword)) {
          suggestions.push({
            text: alias,
            type: 'alias',
            category: ingredient.category,
            score: calculateSuggestionScore(alias, lowerKeyword)
          })
        }
      }
    }
    
    // 从搜索历史生成建议
    const historyResult = await db.collection('search_stats')
      .where({
        keyword: db.RegExp({
          regexp: lowerKeyword,
          options: 'i'
        })
      })
      .orderBy('searchCount', 'desc')
      .limit(20)
      .get()
    
    for (const doc of historyResult.data) {
      if (doc.keyword.toLowerCase().includes(lowerKeyword)) {
        suggestions.push({
          text: doc.keyword,
          type: 'history',
          category: 'popular',
          score: doc.searchCount + calculateSuggestionScore(doc.keyword, lowerKeyword)
        })
      }
    }
    
    // 去重并排序
    const uniqueSuggestions = []
    const seenTexts = new Set()
    
    for (const suggestion of suggestions) {
      if (!seenTexts.has(suggestion.text)) {
        seenTexts.add(suggestion.text)
        uniqueSuggestions.push(suggestion)
      }
    }
    
    uniqueSuggestions.sort((a, b) => b.score - a.score)
    
    return {
      success: true,
      data: uniqueSuggestions.slice(0, limit)
    }
    
  } catch (error) {
    console.error('获取搜索建议失败:', error)
    return {
      success: false,
      data: []
    }
  }
}

/**
 * 计算建议分数
 */
function calculateSuggestionScore(text, keyword) {
  const lowerText = text.toLowerCase()
  const lowerKeyword = keyword.toLowerCase()
  
  if (lowerText === lowerKeyword) return 100
  if (lowerText.startsWith(lowerKeyword)) return 80
  if (lowerText.includes(lowerKeyword)) return 60
  return 0
}

/**
 * 获取热门搜索
 */
async function getPopularSearches(data) {
  try {
    const { limit = 10, days = 7 } = data
    
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    const startDateStr = startDate.toISOString().split('T')[0]
    
    // 聚合最近几天的搜索统计
    const statsResult = await db.collection('search_stats')
      .where({
        date: db.command.gte(startDateStr)
      })
      .get()
    
    // 按关键词聚合搜索次数
    const keywordStats = {}
    for (const doc of statsResult.data) {
      if (keywordStats[doc.keyword]) {
        keywordStats[doc.keyword] += doc.searchCount
      } else {
        keywordStats[doc.keyword] = doc.searchCount
      }
    }
    
    // 转换为数组并排序
    const popularSearches = Object.entries(keywordStats)
      .map(([keyword, count]) => ({ keyword, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit)
    
    return {
      success: true,
      data: popularSearches
    }
    
  } catch (error) {
    console.error('获取热门搜索失败:', error)
    return {
      success: false,
      data: []
    }
  }
}

/**
 * 缓存搜索结果
 */
async function cacheSearchResults(data, openid) {
  try {
    const { keyword, results, expireTime = 3600000 } = data // 默认1小时过期
    
    const cacheCollection = db.collection('search_cache')
    const cacheKey = `${openid}_${keyword.toLowerCase().trim()}`
    
    // 删除旧的缓存
    await cacheCollection.where({ cacheKey }).remove()
    
    // 创建新缓存
    await cacheCollection.add({
      data: {
        cacheKey,
        keyword,
        results,
        openid,
        createdAt: new Date(),
        expireAt: new Date(Date.now() + expireTime)
      }
    })
    
    return {
      success: true,
      message: '缓存已保存'
    }
    
  } catch (error) {
    console.error('缓存搜索结果失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

/**
 * 获取推荐理由
 */
function getRecommendationReason(ingredient) {
  const highlights = ingredient.getNutritionHighlights()
  const grade = ingredient.getNutritionGrade()

  if (grade === 'A' || grade === 'B') {
    return '营养价值高'
  }

  if (highlights.some(h => h.type === 'protein')) {
    return '富含蛋白质'
  }

  if (highlights.some(h => h.type === 'fiber')) {
    return '富含膳食纤维'
  }

  if (highlights.some(h => h.type === 'vitaminC')) {
    return '富含维生素C'
  }

  if (highlights.some(h => h.type === 'calories')) {
    return '低热量食材'
  }

  return '营养均衡'
}