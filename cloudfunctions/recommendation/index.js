// cloudfunctions/recommendation/index.js
// 推荐系统云函数

const cloud = require('wx-server-sdk')

// 初始化云开发环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 获取数据库引用
const db = cloud.database()

/**
 * 云函数主入口
 */
exports.main = async (event, context) => {
  const { action, ...data } = event
  const { OPENID } = cloud.getWXContext()

  try {
    switch (action) {
      case 'getDailyRecommendations':
        return await handleGetDailyRecommendations(data, { OPENID })
      case 'saveFeedback':
        return await handleSaveFeedback(data, { OPENID })
      case 'getRecommendationHistory':
        return await handleGetRecommendationHistory(data, { OPENID })
      default:
        throw new Error(`未知的操作: ${action}`)
    }
  } catch (error) {
    console.error('推荐系统云函数执行失败:', error)
    return createResponse(false, null, error.message, 'FUNCTION_ERROR')
  }
}

/**
 * 处理获取每日推荐
 */
async function handleGetDailyRecommendations(data, context) {
  try {
    const { OPENID } = context
    const { date } = data
    
    // 检查是否已有推荐记录
    const targetDate = date || new Date().toISOString().split('T')[0]
    const existingRecommendation = await getRecommendationByDate(OPENID, targetDate)
    
    if (existingRecommendation) {
      return createResponse(true, existingRecommendation, '获取每日推荐成功')
    }
    
    // 如果没有现有推荐，生成新的推荐
    const user = await getUserProfile(OPENID)
    if (!user) {
      return createResponse(false, null, '用户不存在', 'USER_NOT_FOUND')
    }
    
    // 调用推荐算法生成推荐
    const recommendations = await generateRecommendations(user, targetDate)
    
    // 保存推荐记录
    await saveRecommendation(OPENID, targetDate, recommendations)
    
    return createResponse(true, recommendations, '生成每日推荐成功')
  } catch (error) {
    console.error('处理获取每日推荐失败:', error)
    return createResponse(false, null, '获取每日推荐失败', 'GET_RECOMMENDATIONS_ERROR')
  }
}

/**
 * 处理保存用户反馈
 */
async function handleSaveFeedback(data, context) {
  try {
    const { OPENID } = context
    const { recommendationId, feedbackType, comment } = data
    
    if (!recommendationId || !feedbackType) {
      return createResponse(false, null, '推荐ID和反馈类型不能为空', 'INVALID_INPUT')
    }
    
    // 保存用户反馈
    await saveUserFeedback(OPENID, recommendationId, feedbackType, comment)
    
    // 更新推荐算法模型（可选）
    await updateRecommendationModel(OPENID, recommendationId, feedbackType)
    
    return createResponse(true, null, '反馈保存成功')
  } catch (error) {
    console.error('处理保存反馈失败:', error)
    return createResponse(false, null, '保存反馈失败', 'SAVE_FEEDBACK_ERROR')
  }
}

/**
 * 处理获取推荐历史
 */
async function handleGetRecommendationHistory(data, context) {
  try {
    const { OPENID } = context
    const { startDate, endDate, limit = 7 } = data
    
    const history = await getRecommendationHistory(OPENID, startDate, endDate, limit)
    
    return createResponse(true, history, '获取推荐历史成功')
  } catch (error) {
    console.error('处理获取推荐历史失败:', error)
    return createResponse(false, null, '获取推荐历史失败', 'GET_HISTORY_ERROR')
  }
}

/**
 * 获取用户资料
 */
async function getUserProfile(openid) {
  try {
    const result = await db.collection('users').doc(openid).get()
    return result.data || null
  } catch (error) {
    console.error('获取用户资料失败:', error)
    return null
  }
}

/**
 * 获取指定日期的推荐记录
 */
async function getRecommendationByDate(openid, date) {
  try {
    const result = await db.collection('recommendations')
      .where({
        userId: openid,
        date: date
      })
      .limit(1)
      .get()
      
    return result.data.length > 0 ? result.data[0] : null
  } catch (error) {
    console.error('获取推荐记录失败:', error)
    return null
  }
}

/**
 * 保存推荐记录
 */
async function saveRecommendation(openid, date, recommendations) {
  try {
    await db.collection('recommendations').add({
      data: {
        userId: openid,
        date: date,
        recommendations: recommendations,
        createdAt: new Date()
      }
    })
  } catch (error) {
    console.error('保存推荐记录失败:', error)
    throw error
  }
}

/**
 * 生成推荐 - 完整推荐算法实现
 */
async function generateRecommendations(user, date) {
  try {
    // 1. 计算用户每日营养需求
    const nutritionNeeds = calculateNutritionNeeds(user)
    
    // 2. 分析用户偏好
    const userPreferences = await analyzeUserPreferences(user._openid)
    
    // 3. 生成各餐推荐
    const meals = {
      breakfast: await generateMealRecommendation('breakfast', nutritionNeeds, userPreferences),
      lunch: await generateMealRecommendation('lunch', nutritionNeeds, userPreferences),
      dinner: await generateMealRecommendation('dinner', nutritionNeeds, userPreferences),
      snack: await generateMealRecommendation('snack', nutritionNeeds, userPreferences)
    }
    
    // 4. 计算总营养和评分
    const totalNutrition = calculateTotalNutrition(meals)
    const score = calculateRecommendationScore(totalNutrition, nutritionNeeds)
    
    return {
      date: date,
      userId: user._openid,
      meals: meals,
      totalNutrition: totalNutrition,
      score: score,
      nutritionNeeds: nutritionNeeds
    }
  } catch (error) {
    console.error('生成推荐失败:', error)
    throw error
  }
}

/**
 * 计算营养需求
 */
function calculateNutritionNeeds(user) {
  // 简化版本：实际应实现完整的营养计算逻辑
  const { profile } = user
  const gender = profile.gender || 'male'
  const weight = profile.weight || 70
  const height = profile.height || 170
  const age = profile.age || 30
  const activityLevel = profile.activityLevel || 'moderate'
  
  // 基础代谢率计算
  let bmr
  if (gender === 'male') {
    bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age)
  } else {
    bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age)
  }
  
  // 活动系数
  const activityMultipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9
  }
  
  const totalCalories = Math.round(bmr * (activityMultipliers[activityLevel] || 1.55))
  
  return {
    calories: totalCalories,
    protein: Math.round(totalCalories * 0.15 / 4),
    fat: Math.round(totalCalories * 0.25 / 9),
    carbohydrates: Math.round(totalCalories * 0.60 / 4)
  }
}

/**
 * 生成单餐推荐 - 完整推荐算法实现
 */
async function generateMealRecommendation(mealType, nutritionNeeds, userPreferences) {
  try {
    // 餐食类型权重分配
    const mealTypeWeights = {
      breakfast: 0.25,
      lunch: 0.40,
      dinner: 0.30,
      snack: 0.05
    }
    
    // 计算该餐的营养目标
    const weight = mealTypeWeights[mealType] || 0.25
    const mealNutritionTarget = {
      calories: Math.round(nutritionNeeds.calories * weight),
      protein: Math.round(nutritionNeeds.protein * weight),
      fat: Math.round(nutritionNeeds.fat * weight),
      carbohydrates: Math.round(nutritionNeeds.carbohydrates * weight),
      fiber: Math.round((nutritionNeeds.fiber || 25) * weight)
    }
    
    // 获取候选食材
    const candidateIngredients = await getCandidateIngredients(mealType, userPreferences)
    
    // 生成推荐菜品组合
    const recommendedDishes = await generateDishCombinations(
      candidateIngredients,
      mealNutritionTarget,
      userPreferences,
      mealType
    )
    
    // 评分和排序
    const scoredDishes = recommendedDishes.map(dish => ({
      ...dish,
      score: calculateDishScore(dish, mealNutritionTarget, userPreferences)
    })).sort((a, b) => b.score - a.score)
    
    return {
      mealType,
      target: mealNutritionTarget,
      recommendations: scoredDishes.slice(0, 3), // 返回前3个推荐
      timestamp: new Date()
    }
  } catch (error) {
    console.error(`生成${mealType}推荐失败:`, error)
    return {
      mealType,
      target: calculateMealNutritionTarget(mealType, nutritionNeeds),
      recommendations: [],
      timestamp: new Date()
    }
  }
}

/**
 * 获取示例菜品
 */
function getSampleDishes(mealType, targetCalories) {
  // 模拟数据
  if (mealType === 'breakfast') {
    return [{
      name: '燕麦牛奶粥',
      calories: Math.round(targetCalories * 0.7),
      protein: Math.round(targetCalories * 0.15 / 4),
      ingredients: ['燕麦', '牛奶', '香蕉'],
      preparationTime: 10,
      difficulty: '简单',
      instructions: '1. 将燕麦和牛奶混合煮沸\n2. 加入切片香蕉\n3. 煮至燕麦软糯即可食用'
    }]
  } else if (mealType === 'lunch') {
    return [{
      name: '鸡胸肉蔬菜沙拉',
      calories: Math.round(targetCalories * 0.6),
      protein: Math.round(targetCalories * 0.25 / 4),
      ingredients: ['鸡胸肉', '生菜', '西红柿', '黄瓜'],
      preparationTime: 20,
      difficulty: '中等',
      instructions: '1. 鸡胸肉煮熟切片\n2. 蔬菜洗净切块\n3. 加入橄榄油和柠檬汁拌匀'
    }]
  } else if (mealType === 'dinner') {
    return [{
      name: '清蒸鲈鱼配糙米饭',
      calories: Math.round(targetCalories * 0.65),
      protein: Math.round(targetCalories * 0.2 / 4),
      ingredients: ['鲈鱼', '糙米饭', '西兰花'],
      preparationTime: 30,
      difficulty: '中等',
      instructions: '1. 鲈鱼清洗干净，加入姜片上锅蒸熟\n2. 西兰花焯水\n3. 配糙米饭食用'
    }]
  } else {
    return [{
      name: '坚果水果拼盘',
      calories: Math.round(targetCalories * 0.8),
      protein: Math.round(targetCalories * 0.1 / 4),
      ingredients: ['杏仁', '核桃', '苹果'],
      preparationTime: 5,
      difficulty: '简单',
      instructions: '1. 水果切片\n2. 与坚果混合即可食用'
    }]
  }
}

/**
 * 保存用户反馈
 */
async function saveUserFeedback(openid, recommendationId, feedbackType, comment) {
  try {
    await db.collection('recommendation_feedback').add({
      data: {
        userId: openid,
        recommendationId: recommendationId,
        feedbackType: feedbackType,
        comment: comment || '',
        createdAt: new Date()
      }
    })
  } catch (error) {
    console.error('保存用户反馈失败:', error)
    throw error
  }
}

/**
 * 更新推荐模型
 */
async function updateRecommendationModel(openid, recommendationId, feedbackType) {
  // 这里应实现推荐模型的更新逻辑
  // 例如：记录用户偏好，调整推荐权重等
  console.log('更新推荐模型', { openid, recommendationId, feedbackType })
  return true
}

/**
 * 获取推荐历史
 */
async function getRecommendationHistory(openid, startDate, endDate, limit) {
  try {
    let query = {
      userId: openid
    }
    
    if (startDate && endDate) {
      query.date = {
        $gte: startDate,
        $lte: endDate
      }
    }
    
    const result = await db.collection('recommendations')
      .where(query)
      .orderBy('date', 'desc')
      .limit(limit)
      .get()
      
    return result.data || []
  } catch (error) {
    console.error('获取推荐历史失败:', error)
    return []
  }
}

/**
 * 分析用户偏好
 */
async function analyzeUserPreferences(openid) {
  try {
    const user = await getUserProfile(openid)
    if (!user) return getDefaultPreferences()
    
    // 获取用户最近的饮食记录
    const recentRecords = await db.collection('diet_records')
      .where({ userId: openid })
      .orderBy('date', 'desc')
      .limit(30)
      .get()
    
    // 基础偏好设置
    const preferences = {
      cuisineTypes: user.preferences?.cuisineTypes || [],
      dislikedIngredients: user.preferences?.dislikedIngredients || [],
      allergies: user.profile?.allergies || [],
      dietaryRestrictions: user.profile?.dietaryRestrictions || [],
      preferredIngredients: [],
      nutritionPreferences: {},
      mealTimePreferences: user.preferences?.mealTimes || {}
    }
    
    // 从历史记录分析偏好
    if (recentRecords.data && recentRecords.data.length > 0) {
      const ingredientFrequency = {}
      const nutritionTrends = {
        calories: [],
        protein: [],
        fat: [],
        carbohydrates: []
      }
      
      recentRecords.data.forEach(record => {
        if (record.meals) {
          record.meals.forEach(meal => {
            if (meal.ingredients) {
              meal.ingredients.forEach(item => {
                const ingredientName = item.name || item.ingredientName
                if (ingredientName) {
                  ingredientFrequency[ingredientName] = (ingredientFrequency[ingredientName] || 0) + 1
                }
              })
            }
          })
        }
        
        // 收集营养趋势数据
        if (record.dailyTotals) {
          nutritionTrends.calories.push(record.dailyTotals.calories || 0)
          nutritionTrends.protein.push(record.dailyTotals.protein || 0)
          nutritionTrends.fat.push(record.dailyTotals.fat || 0)
          nutritionTrends.carbohydrates.push(record.dailyTotals.carbohydrates || 0)
        }
      })
      
      // 提取最常用的食材作为偏好
      preferences.preferredIngredients = Object.entries(ingredientFrequency)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 20)
        .map(([ingredient]) => ingredient)
      
      // 分析营养偏好
      Object.keys(nutritionTrends).forEach(nutrient => {
        const values = nutritionTrends[nutrient].filter(v => v > 0)
        if (values.length > 0) {
          preferences.nutritionPreferences[nutrient] = {
            average: values.reduce((a, b) => a + b, 0) / values.length,
            trend: calculateTrend(values)
          }
        }
      })
    }
    
    return preferences
  } catch (error) {
    console.error('分析用户偏好失败:', error)
    return getDefaultPreferences()
  }
}

/**
 * 获取默认偏好设置
 */
function getDefaultPreferences() {
  return {
    cuisineTypes: [],
    dislikedIngredients: [],
    allergies: [],
    dietaryRestrictions: [],
    preferredIngredients: [],
    nutritionPreferences: {},
    mealTimePreferences: {}
  }
}

/**
 * 计算数值趋势
 */
function calculateTrend(values) {
  if (values.length < 2) return 'stable'
  
  const firstHalf = values.slice(0, Math.floor(values.length / 2))
  const secondHalf = values.slice(Math.floor(values.length / 2))
  
  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length
  
  const change = (secondAvg - firstAvg) / firstAvg
  
  if (change > 0.1) return 'increasing'
  if (change < -0.1) return 'decreasing'
  return 'stable'
}

/**
 * 获取候选食材
 */
async function getCandidateIngredients(mealType, userPreferences) {
  try {
    // 基础查询条件
    const excludedIngredients = [
      ...userPreferences.dislikedIngredients,
      ...userPreferences.allergies
    ]
    
    // 根据餐食类型筛选合适的食材类别
    const mealTypeCategories = {
      breakfast: ['谷物', '蛋类', '奶制品', '水果', '坚果'],
      lunch: ['肉类', '蔬菜', '谷物', '豆类', '水果'],
      dinner: ['肉类', '蔬菜', '谷物', '豆类', '汤类'],
      snack: ['水果', '坚果', '奶制品', '小食']
    }
    
    const categories = mealTypeCategories[mealType] || ['蔬菜', '谷物', '肉类']
    
    // 从数据库获取食材
    const result = await db.collection('ingredients')
      .where({
        category: db.command.in(categories)
      })
      .limit(100)
      .get()
    
    let ingredients = result.data || []
    
    // 过滤不喜欢和过敏的食材
    ingredients = ingredients.filter(ingredient => 
      !excludedIngredients.includes(ingredient.name)
    )
    
    // 根据用户偏好调整权重
    ingredients = ingredients.map(ingredient => {
      let preferenceScore = 0.5 // 基础分数
      
      // 偏好食材加分
      if (userPreferences.preferredIngredients.includes(ingredient.name)) {
        preferenceScore += 0.3
      }
      
      // 应季食材加分
      const currentMonth = new Date().getMonth() + 1
      if (ingredient.seasonality && ingredient.seasonality.includes(currentMonth.toString())) {
        preferenceScore += 0.2
      }
      
      return {
        ...ingredient,
        preferenceScore
      }
    })
    
    return ingredients.sort((a, b) => b.preferenceScore - a.preferenceScore)
  } catch (error) {
    console.error('获取候选食材失败:', error)
    return []
  }
}

/**
 * 生成菜品组合
 */
async function generateDishCombinations(ingredients, nutritionTarget, userPreferences, mealType) {
  const dishes = []
  const maxDishes = 5
  
  // 预定义的菜品模板
  const dishTemplates = getDishTemplates(mealType)
  
  for (let i = 0; i < Math.min(maxDishes, dishTemplates.length); i++) {
    const template = dishTemplates[i]
    const dish = await createDishFromTemplate(template, ingredients, nutritionTarget)
    
    if (dish) {
      dishes.push(dish)
    }
  }
  
  // 如果模板生成的菜品不够，使用算法生成
  while (dishes.length < maxDishes && ingredients.length > 0) {
    const dish = generateOptimalDish(ingredients, nutritionTarget, userPreferences)
    if (dish) {
      dishes.push(dish)
    } else {
      break
    }
  }
  
  return dishes
}

/**
 * 获取菜品模板
 */
function getDishTemplates(mealType) {
  const templates = {
    breakfast: [
      {
        name: '营养早餐',
        categories: ['谷物', '蛋类', '奶制品'],
        ratios: [0.5, 0.3, 0.2]
      },
      {
        name: '水果燕麦',
        categories: ['谷物', '水果', '坚果'],
        ratios: [0.6, 0.3, 0.1]
      }
    ],
    lunch: [
      {
        name: '均衡午餐',
        categories: ['肉类', '蔬菜', '谷物'],
        ratios: [0.3, 0.4, 0.3]
      },
      {
        name: '素食午餐',
        categories: ['豆类', '蔬菜', '谷物'],
        ratios: [0.3, 0.4, 0.3]
      }
    ],
    dinner: [
      {
        name: '清淡晚餐',
        categories: ['蔬菜', '肉类', '汤类'],
        ratios: [0.5, 0.3, 0.2]
      },
      {
        name: '营养晚餐',
        categories: ['蔬菜', '豆类', '谷物'],
        ratios: [0.4, 0.3, 0.3]
      }
    ],
    snack: [
      {
        name: '健康零食',
        categories: ['水果', '坚果'],
        ratios: [0.7, 0.3]
      }
    ]
  }
  
  return templates[mealType] || []
}

/**
 * 从模板创建菜品
 */
async function createDishFromTemplate(template, ingredients, nutritionTarget) {
  try {
    const dishIngredients = []
    let totalCalories = 0
    
    for (let i = 0; i < template.categories.length; i++) {
      const category = template.categories[i]
      const ratio = template.ratios[i]
      const targetCalories = nutritionTarget.calories * ratio
      
      // 从该类别中选择最佳食材
      const categoryIngredients = ingredients.filter(ing => ing.category === category)
      if (categoryIngredients.length === 0) continue
      
      const selectedIngredient = categoryIngredients[0] // 选择评分最高的
      const quantity = Math.round((targetCalories / (selectedIngredient.nutrition?.calories || 100)) * 100)
      
      if (quantity > 0 && quantity <= 500) { // 合理的数量范围
        dishIngredients.push({
          ingredient: selectedIngredient,
          quantity: quantity,
          calories: Math.round(((selectedIngredient.nutrition?.calories || 100) * quantity) / 100)
        })
        totalCalories += dishIngredients[dishIngredients.length - 1].calories
      }
    }
    
    if (dishIngredients.length === 0) return null
    
    return {
      name: template.name,
      ingredients: dishIngredients,
      nutrition: calculateDishNutrition(dishIngredients),
      preparationTime: estimatePreparationTime(dishIngredients),
      difficulty: estimateDifficulty(dishIngredients),
      instructions: generateInstructions(template.name, dishIngredients)
    }
  } catch (error) {
    console.error('从模板创建菜品失败:', error)
    return null
  }
}

/**
 * 生成最优菜品
 */
function generateOptimalDish(ingredients, nutritionTarget, userPreferences) {
  try {
    // 使用贪心算法选择食材组合
    const selectedIngredients = []
    let remainingCalories = nutritionTarget.calories
    const usedIngredients = new Set()
    
    // 按营养密度和偏好分数排序
    const sortedIngredients = ingredients
      .filter(ing => !usedIngredients.has(ing._id))
      .map(ing => ({
        ...ing,
        nutritionDensity: calculateNutritionDensity(ing),
        combinedScore: ing.preferenceScore * 0.6 + calculateNutritionDensity(ing) * 0.4
      }))
      .sort((a, b) => b.combinedScore - a.combinedScore)
    
    for (const ingredient of sortedIngredients.slice(0, 4)) { // 最多4种食材
      if (remainingCalories <= 0) break
      
      const optimalQuantity = Math.min(
        Math.round((remainingCalories / (ingredient.nutrition?.calories || 100)) * 100),
        200 // 最大200g
      )
      
      if (optimalQuantity >= 10) { // 最少10g
        selectedIngredients.push({
          ingredient: ingredient,
          quantity: optimalQuantity,
          calories: Math.round(((ingredient.nutrition?.calories || 100) * optimalQuantity) / 100)
        })
        remainingCalories -= selectedIngredients[selectedIngredients.length - 1].calories
        usedIngredients.add(ingredient._id)
      }
    }
    
    if (selectedIngredients.length === 0) return null
    
    return {
      name: generateDishName(selectedIngredients),
      ingredients: selectedIngredients,
      nutrition: calculateDishNutrition(selectedIngredients),
      preparationTime: estimatePreparationTime(selectedIngredients),
      difficulty: estimateDifficulty(selectedIngredients),
      instructions: generateInstructions('自定义搭配', selectedIngredients)
    }
  } catch (error) {
    console.error('生成最优菜品失败:', error)
    return null
  }
}

/**
 * 计算营养密度
 */
function calculateNutritionDensity(ingredient) {
  const nutrition = ingredient.nutrition
  if (!nutrition || !nutrition.calories || nutrition.calories === 0) return 0
  
  // 计算每卡路里的营养价值
  const proteinScore = (nutrition.protein || 0) / nutrition.calories
  const fiberScore = (nutrition.fiber || 0) / nutrition.calories
  const vitaminScore = ((nutrition.vitamins?.vitaminC || 0) + (nutrition.vitamins?.vitaminA || 0)) / nutrition.calories
  const mineralScore = ((nutrition.minerals?.calcium || 0) + (nutrition.minerals?.iron || 0)) / nutrition.calories
  
  return (proteinScore * 4 + fiberScore * 2 + vitaminScore * 0.1 + mineralScore * 0.01) * 100
}

/**
 * 生成菜品名称
 */
function generateDishName(ingredients) {
  if (ingredients.length === 1) {
    return ingredients[0].ingredient.name
  }
  
  const mainIngredients = ingredients
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 2)
    .map(item => item.ingredient.name)
  
  return mainIngredients.join('') + '搭配'
}

/**
 * 计算菜品营养
 */
function calculateDishNutrition(ingredients) {
  const nutrition = {
    calories: 0,
    protein: 0,
    fat: 0,
    carbohydrates: 0,
    fiber: 0,
    vitamins: {},
    minerals: {}
  }
  
  ingredients.forEach(item => {
    const { ingredient, quantity } = item
    const factor = quantity / 100 // 转换为每100g的倍数
    const ingredientNutrition = ingredient.nutrition || {}
    
    nutrition.calories += (ingredientNutrition.calories || 0) * factor
    nutrition.protein += (ingredientNutrition.protein || 0) * factor
    nutrition.fat += (ingredientNutrition.fat || 0) * factor
    nutrition.carbohydrates += (ingredientNutrition.carbohydrates || 0) * factor
    nutrition.fiber += (ingredientNutrition.fiber || 0) * factor
    
    // 维生素
    if (ingredientNutrition.vitamins) {
      Object.keys(ingredientNutrition.vitamins).forEach(vitamin => {
        nutrition.vitamins[vitamin] = (nutrition.vitamins[vitamin] || 0) + 
          (ingredientNutrition.vitamins[vitamin] || 0) * factor
      })
    }
    
    // 矿物质
    if (ingredientNutrition.minerals) {
      Object.keys(ingredientNutrition.minerals).forEach(mineral => {
        nutrition.minerals[mineral] = (nutrition.minerals[mineral] || 0) + 
          (ingredientNutrition.minerals[mineral] || 0) * factor
      })
    }
  })
  
  // 四舍五入
  Object.keys(nutrition).forEach(key => {
    if (typeof nutrition[key] === 'number') {
      nutrition[key] = Math.round(nutrition[key] * 10) / 10
    }
  })
  
  return nutrition
}

/**
 * 估算准备时间
 */
function estimatePreparationTime(ingredients) {
  const baseTime = 5 // 基础时间
  const timePerIngredient = 3 // 每种食材增加的时间
  
  // 根据食材类型调整时间
  let complexityTime = 0
  ingredients.forEach(item => {
    const category = item.ingredient.category
    if (['肉类', '豆类'].includes(category)) {
      complexityTime += 10 // 需要更多处理时间
    } else if (['蔬菜'].includes(category)) {
      complexityTime += 5 // 需要清洗切配
    }
  })
  
  return Math.min(baseTime + ingredients.length * timePerIngredient + complexityTime, 60)
}

/**
 * 估算难度
 */
function estimateDifficulty(ingredients) {
  let difficultyScore = 0
  
  ingredients.forEach(item => {
    const category = item.ingredient.category
    if (['肉类', '豆类'].includes(category)) {
      difficultyScore += 2
    } else if (['蔬菜', '谷物'].includes(category)) {
      difficultyScore += 1
    }
  })
  
  if (difficultyScore <= 2) return '简单'
  if (difficultyScore <= 4) return '中等'
  return '困难'
}

/**
 * 生成制作说明
 */
function generateInstructions(dishName, ingredients) {
  const steps = ['准备所需食材：']
  
  ingredients.forEach(item => {
    steps.push(`${item.ingredient.name} ${item.quantity}g`)
  })
  
  steps.push('', '制作步骤：')
  steps.push('1. 将所有食材清洗干净')
  steps.push('2. 根据食材特性进行适当的切配处理')
  steps.push('3. 按照营养搭配原则进行烹饪')
  steps.push('4. 注意火候和调味，保持营养成分')
  
  return steps.join('\n')
}

/**
 * 计算菜品评分
 */
function calculateDishScore(dish, nutritionTarget, userPreferences) {
  let score = 0
  const weights = {
    nutrition: 0.4,      // 营养匹配度权重
    preference: 0.3,     // 用户偏好权重
    balance: 0.2,        // 营养平衡权重
    variety: 0.1         // 食材多样性权重
  }
  
  // 1. 营养匹配度评分 (0-40分)
  const nutritionScore = calculateNutritionMatchScore(dish.nutrition, nutritionTarget)
  score += nutritionScore * weights.nutrition
  
  // 2. 用户偏好评分 (0-30分)
  const preferenceScore = calculatePreferenceScore(dish, userPreferences)
  score += preferenceScore * weights.preference
  
  // 3. 营养平衡评分 (0-20分)
  const balanceScore = calculateNutritionBalanceScore(dish.nutrition)
  score += balanceScore * weights.balance
  
  // 4. 食材多样性评分 (0-10分)
  const varietyScore = calculateVarietyScore(dish.ingredients)
  score += varietyScore * weights.variety
  
  return Math.round(score)
}

/**
 * 计算营养匹配度评分
 */
function calculateNutritionMatchScore(dishNutrition, target) {
  const nutrients = ['calories', 'protein', 'fat', 'carbohydrates']
  let totalScore = 0
  let validNutrients = 0
  
  nutrients.forEach(nutrient => {
    if (target[nutrient] && target[nutrient] > 0) {
      const actual = dishNutrition[nutrient] || 0
      const targetValue = target[nutrient]
      
      // 计算偏差百分比
      const deviation = Math.abs(actual - targetValue) / targetValue
      
      // 偏差越小分数越高，最大偏差50%以内给分
      let nutrientScore = 0
      if (deviation <= 0.1) {
        nutrientScore = 100 // 偏差10%以内满分
      } else if (deviation <= 0.2) {
        nutrientScore = 80  // 偏差20%以内80分
      } else if (deviation <= 0.3) {
        nutrientScore = 60  // 偏差30%以内60分
      } else if (deviation <= 0.5) {
        nutrientScore = 40  // 偏差50%以内40分
      }
      
      totalScore += nutrientScore
      validNutrients++
    }
  })
  
  return validNutrients > 0 ? totalScore / validNutrients : 0
}

/**
 * 计算用户偏好评分
 */
function calculatePreferenceScore(dish, userPreferences) {
  let score = 50 // 基础分数
  
  dish.ingredients.forEach(item => {
    const ingredientName = item.ingredient.name
    
    // 偏好食材加分
    if (userPreferences.preferredIngredients.includes(ingredientName)) {
      score += 15
    }
    
    // 不喜欢的食材扣分
    if (userPreferences.dislikedIngredients.includes(ingredientName)) {
      score -= 30
    }
    
    // 过敏食材严重扣分
    if (userPreferences.allergies.includes(ingredientName)) {
      score -= 50
    }
  })
  
  // 应季食材加分
  const currentMonth = new Date().getMonth() + 1
  dish.ingredients.forEach(item => {
    if (item.ingredient.seasonality && 
        item.ingredient.seasonality.includes(currentMonth.toString())) {
      score += 5
    }
  })
  
  return Math.max(0, Math.min(100, score))
}

/**
 * 计算营养平衡评分
 */
function calculateNutritionBalanceScore(nutrition) {
  let score = 0
  
  // 检查三大营养素比例
  const totalCalories = nutrition.calories || 0
  if (totalCalories > 0) {
    const proteinCalories = (nutrition.protein || 0) * 4
    const fatCalories = (nutrition.fat || 0) * 9
    const carbCalories = (nutrition.carbohydrates || 0) * 4
    
    const proteinRatio = proteinCalories / totalCalories
    const fatRatio = fatCalories / totalCalories
    const carbRatio = carbCalories / totalCalories
    
    // 理想比例：蛋白质15-25%，脂肪20-35%，碳水化合物45-65%
    let balanceScore = 100
    
    if (proteinRatio < 0.10 || proteinRatio > 0.30) balanceScore -= 20
    if (fatRatio < 0.15 || fatRatio > 0.40) balanceScore -= 20
    if (carbRatio < 0.40 || carbRatio > 0.70) balanceScore -= 20
    
    score += Math.max(0, balanceScore) * 0.7
  }
  
  // 微量营养素加分
  if (nutrition.fiber && nutrition.fiber > 2) score += 10
  if (nutrition.vitamins && Object.keys(nutrition.vitamins).length > 2) score += 10
  if (nutrition.minerals && Object.keys(nutrition.minerals).length > 2) score += 10
  
  return Math.min(100, score)
}

/**
 * 计算食材多样性评分
 */
function calculateVarietyScore(ingredients) {
  const categories = new Set()
  ingredients.forEach(item => {
    categories.add(item.ingredient.category)
  })
  
  // 食材种类越多分数越高
  const varietyScore = Math.min(categories.size * 25, 100)
  
  // 食材数量适中加分
  let quantityScore = 0
  if (ingredients.length >= 2 && ingredients.length <= 4) {
    quantityScore = 20
  } else if (ingredients.length === 1 || ingredients.length === 5) {
    quantityScore = 10
  }
  
  return Math.min(100, varietyScore * 0.8 + quantityScore)
}

/**
 * 计算总营养
 */
function calculateTotalNutrition(meals) {
  const total = {
    calories: 0,
    protein: 0,
    fat: 0,
    carbohydrates: 0,
    fiber: 0,
    vitamins: {},
    minerals: {}
  }
  
  Object.values(meals).forEach(meal => {
    if (meal.recommendations) {
      meal.recommendations.forEach(dish => {
        const nutrition = dish.nutrition || {}
        total.calories += nutrition.calories || 0
        total.protein += nutrition.protein || 0
        total.fat += nutrition.fat || 0
        total.carbohydrates += nutrition.carbohydrates || 0
        total.fiber += nutrition.fiber || 0
        
        // 合并维生素
        if (nutrition.vitamins) {
          Object.keys(nutrition.vitamins).forEach(vitamin => {
            total.vitamins[vitamin] = (total.vitamins[vitamin] || 0) + nutrition.vitamins[vitamin]
          })
        }
        
        // 合并矿物质
        if (nutrition.minerals) {
          Object.keys(nutrition.minerals).forEach(mineral => {
            total.minerals[mineral] = (total.minerals[mineral] || 0) + nutrition.minerals[mineral]
          })
        }
      })
    }
  })
  
  // 四舍五入
  Object.keys(total).forEach(key => {
    if (typeof total[key] === 'number') {
      total[key] = Math.round(total[key] * 10) / 10
    }
  })
  
  return total
}

/**
 * 计算推荐总评分
 */
function calculateRecommendationScore(totalNutrition, nutritionNeeds) {
  return calculateNutritionMatchScore(totalNutrition, nutritionNeeds)
}

/**
 * 计算餐食营养目标
 */
function calculateMealNutritionTarget(mealType, nutritionNeeds) {
  const mealTypeWeights = {
    breakfast: 0.25,
    lunch: 0.40,
    dinner: 0.30,
    snack: 0.05
  }
  
  const weight = mealTypeWeights[mealType] || 0.25
  
  return {
    calories: Math.round(nutritionNeeds.calories * weight),
    protein: Math.round(nutritionNeeds.protein * weight),
    fat: Math.round(nutritionNeeds.fat * weight),
    carbohydrates: Math.round(nutritionNeeds.carbohydrates * weight),
    fiber: Math.round((nutritionNeeds.fiber || 25) * weight)
  }
}

/**
 * 创建响应对象
 */
function createResponse(success, data = null, message = '', code = null) {
  const response = {
    success,
    timestamp: Date.now()
  }
  
  if (success) {
    response.data = data
    response.message = message || '操作成功'
  } else {
    response.error = message || '操作失败'
    if (code) {
      response.code = code
    }
  }
  
  return response
}