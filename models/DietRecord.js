// models/DietRecord.js
// 饮食记录数据模型

const NutritionCalculator = require('../utils/nutritionCalculator')

/**
 * 饮食记录数据模型
 * 用于记录用户的饮食摄入和营养统计
 */
class DietRecord {
  constructor(data = {}) {
    // 基本信息
    this.id = data.id || null
    this.userId = data.userId || '' // 用户ID
    this.date = data.date || new Date().toISOString().split('T')[0] // 记录日期 YYYY-MM-DD
    this.mealType = data.mealType || 'breakfast' // 餐次类型: breakfast, lunch, dinner, snack
    this.mealTime = data.mealTime || null // 用餐时间 HH:MM
    
    // 食材列表
    this.ingredients = data.ingredients || [] // [{ingredientId, ingredientName, weight, nutrition}]
    
    // 营养统计
    this.totalNutrition = data.totalNutrition || this.getEmptyNutrition()
    
    // 记录信息
    this.notes = data.notes || '' // 备注
    this.mood = data.mood || null // 用餐心情: happy, neutral, sad, stressed
    this.hungerLevel = data.hungerLevel || null // 饥饿程度 1-5
    this.satisfactionLevel = data.satisfactionLevel || null // 满足程度 1-5
    this.location = data.location || '' // 用餐地点
    this.companions = data.companions || [] // 用餐伙伴
    
    // 图片记录
    this.images = data.images || [] // 食物图片URL数组
    
    // 健康指标
    this.waterIntake = data.waterIntake || 0 // 饮水量(ml)
    this.exerciseMinutes = data.exerciseMinutes || 0 // 运动时间(分钟)
    this.sleepHours = data.sleepHours || null // 睡眠时间(小时)
    this.weight = data.weight || null // 当日体重(kg)
    
    // 系统字段
    this.source = data.source || 'manual' // 记录来源: manual, imported, recommended
    this.isComplete = data.isComplete !== undefined ? data.isComplete : true // 是否完整记录
    this.createdAt = data.createdAt || new Date()
    this.updatedAt = data.updatedAt || new Date()
    this.version = data.version || 1 // 数据版本
  }

  /**
   * 转换为数据库存储格式
   */
  toDocument() {
    return {
      userId: this.userId,
      date: this.date,
      mealType: this.mealType,
      mealTime: this.mealTime,
      ingredients: this.ingredients,
      totalNutrition: this.totalNutrition,
      notes: this.notes,
      mood: this.mood,
      hungerLevel: this.hungerLevel,
      satisfactionLevel: this.satisfactionLevel,
      location: this.location,
      companions: this.companions,
      images: this.images,
      waterIntake: this.waterIntake,
      exerciseMinutes: this.exerciseMinutes,
      sleepHours: this.sleepHours,
      weight: this.weight,
      source: this.source,
      isComplete: this.isComplete,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      version: this.version
    }
  }

  /**
   * 从数据库文档创建饮食记录实例
   */
  static fromDocument(doc) {
    return new DietRecord({
      id: doc._id,
      ...doc
    })
  }

  /**
   * 添加食材到记录
   * @param {object} ingredientData 食材数据 {ingredient, weight}
   */
  addIngredient(ingredientData) {
    const { ingredient, weight } = ingredientData

    if (!ingredient || !weight || weight <= 0) {
      throw new Error('无效的食材数据')
    }

    // 计算该食材的营养成分
    const nutrition = ingredient.calculateNutrition(weight)

    // 添加到食材列表
    const ingredientRecord = {
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      weight: weight,
      nutrition: nutrition,
      addedAt: new Date()
    }

    this.ingredients.push(ingredientRecord)

    // 重新计算总营养
    this.recalculateNutrition()
    this.updatedAt = new Date()
  }

  /**
   * 移除食材
   * @param {number} index 食材索引
   */
  removeIngredient(index) {
    if (index < 0 || index >= this.ingredients.length) {
      throw new Error('无效的食材索引')
    }

    this.ingredients.splice(index, 1)
    this.recalculateNutrition()
    this.updatedAt = new Date()
  }

  /**
   * 更新食材重量
   * @param {number} index 食材索引
   * @param {number} newWeight 新重量
   * @param {object} ingredient 食材对象（用于重新计算营养）
   */
  updateIngredientWeight(index, newWeight, ingredient) {
    if (index < 0 || index >= this.ingredients.length) {
      throw new Error('无效的食材索引')
    }

    if (!newWeight || newWeight <= 0) {
      throw new Error('无效的重量')
    }

    // 更新重量和营养成分
    this.ingredients[index].weight = newWeight
    this.ingredients[index].nutrition = ingredient.calculateNutrition(newWeight)

    this.recalculateNutrition()
    this.updatedAt = new Date()
  }

  /**
   * 重新计算总营养成分
   */
  recalculateNutrition() {
    // 使用营养计算器计算总营养
    const ingredientsForCalculation = this.ingredients.map(item => ({
      ingredient: { calculateNutrition: (weight) => item.nutrition },
      weight: 1 // 因为nutrition已经是计算后的值，所以weight设为1
    }))

    this.totalNutrition = NutritionCalculator.calculateTotalNutrition(
      this.ingredients.map(item => ({
        ingredient: { nutrition: item.nutrition },
        weight: 1 // 营养成分已经按重量计算过了
      }))
    )
  }

  /**
   * 获取空的营养成分对象
   */
  getEmptyNutrition() {
    return NutritionCalculator.getEmptyNutrition()
  }

  /**
   * 获取营养摘要
   */
  getNutritionSummary() {
    const nutrition = this.totalNutrition
    
    return {
      calories: Math.round(nutrition.calories),
      macros: {
        protein: Math.round(nutrition.protein * 10) / 10,
        fat: Math.round(nutrition.fat * 10) / 10,
        carbohydrates: Math.round(nutrition.carbohydrates * 10) / 10,
        fiber: Math.round(nutrition.fiber * 10) / 10
      },
      keyVitamins: {
        vitaminC: Math.round(nutrition.vitaminC * 10) / 10,
        vitaminA: Math.round(nutrition.vitaminA),
        vitaminD: Math.round(nutrition.vitaminD * 10) / 10
      },
      keyMinerals: {
        calcium: Math.round(nutrition.calcium),
        iron: Math.round(nutrition.iron * 10) / 10,
        potassium: Math.round(nutrition.potassium),
        sodium: Math.round(nutrition.sodium)
      }
    }
  }

  /**
   * 获取热量分布
   */
  getCalorieDistribution() {
    return NutritionCalculator.calculateCalorieDistribution(this.totalNutrition)
  }

  /**
   * 计算营养密度评分
   */
  getNutrientDensityScore() {
    return NutritionCalculator.calculateNutrientDensityScore(this.totalNutrition)
  }

  /**
   * 获取餐次类型的中文名称
   */
  getMealTypeName() {
    const mealTypeNames = {
      breakfast: '早餐',
      lunch: '午餐',
      dinner: '晚餐',
      snack: '加餐'
    }
    return mealTypeNames[this.mealType] || this.mealType
  }

  /**
   * 获取心情的中文名称
   */
  getMoodName() {
    if (!this.mood) return null
    
    const moodNames = {
      happy: '愉快',
      neutral: '一般',
      sad: '沮丧',
      stressed: '压力大'
    }
    return moodNames[this.mood] || this.mood
  }

  /**
   * 检查记录是否完整
   */
  checkCompleteness() {
    const hasIngredients = this.ingredients.length > 0
    const hasBasicInfo = this.date && this.mealType
    const hasNutrition = this.totalNutrition.calories > 0

    this.isComplete = hasIngredients && hasBasicInfo && hasNutrition
    return this.isComplete
  }

  /**
   * 获取记录统计信息
   */
  getStatistics() {
    return {
      ingredientCount: this.ingredients.length,
      totalWeight: this.ingredients.reduce((sum, item) => sum + item.weight, 0),
      totalCalories: Math.round(this.totalNutrition.calories),
      averageCaloriesPerIngredient: this.ingredients.length > 0 
        ? Math.round(this.totalNutrition.calories / this.ingredients.length)
        : 0,
      nutritionDensityScore: this.getNutrientDensityScore(),
      hasImages: this.images.length > 0,
      hasMoodData: this.mood !== null,
      hasHealthData: this.hungerLevel !== null || this.satisfactionLevel !== null
    }
  }

  /**
   * 验证记录数据
   */
  validate() {
    const errors = []

    // 必填字段验证
    if (!this.userId || this.userId.trim().length === 0) {
      errors.push('用户ID不能为空')
    }

    if (!this.date) {
      errors.push('记录日期不能为空')
    } else {
      // 验证日期格式
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/
      if (!dateRegex.test(this.date)) {
        errors.push('日期格式不正确，应为YYYY-MM-DD')
      }
    }

    if (!this.mealType) {
      errors.push('餐次类型不能为空')
    } else {
      const validMealTypes = ['breakfast', 'lunch', 'dinner', 'snack']
      if (!validMealTypes.includes(this.mealType)) {
        errors.push('无效的餐次类型')
      }
    }

    // 食材验证
    if (this.ingredients.length === 0) {
      errors.push('至少需要添加一种食材')
    } else {
      this.ingredients.forEach((ingredient, index) => {
        if (!ingredient.ingredientId) {
          errors.push(`食材${index + 1}缺少ID`)
        }
        if (!ingredient.weight || ingredient.weight <= 0) {
          errors.push(`食材${index + 1}重量无效`)
        }
        if (!ingredient.nutrition) {
          errors.push(`食材${index + 1}缺少营养数据`)
        }
      })
    }

    // 可选字段验证
    if (this.mealTime) {
      const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
      if (!timeRegex.test(this.mealTime)) {
        errors.push('用餐时间格式不正确，应为HH:MM')
      }
    }

    if (this.hungerLevel !== null) {
      if (!Number.isInteger(this.hungerLevel) || this.hungerLevel < 1 || this.hungerLevel > 5) {
        errors.push('饥饿程度应为1-5的整数')
      }
    }

    if (this.satisfactionLevel !== null) {
      if (!Number.isInteger(this.satisfactionLevel) || this.satisfactionLevel < 1 || this.satisfactionLevel > 5) {
        errors.push('满足程度应为1-5的整数')
      }
    }

    if (this.waterIntake < 0) {
      errors.push('饮水量不能为负数')
    }

    if (this.exerciseMinutes < 0) {
      errors.push('运动时间不能为负数')
    }

    if (this.sleepHours !== null && (this.sleepHours < 0 || this.sleepHours > 24)) {
      errors.push('睡眠时间应在0-24小时之间')
    }

    if (this.weight !== null && (this.weight <= 0 || this.weight > 500)) {
      errors.push('体重应在0-500kg之间')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 更新记录信息
   * @param {object} updateData 更新数据
   */
  update(updateData) {
    // 允许更新的字段
    const allowedFields = [
      'mealTime', 'notes', 'mood', 'hungerLevel', 'satisfactionLevel',
      'location', 'companions', 'images', 'waterIntake', 'exerciseMinutes',
      'sleepHours', 'weight'
    ]

    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        this[field] = updateData[field]
      }
    })

    this.updatedAt = new Date()
    this.version += 1
  }

  /**
   * 复制记录（用于创建相似记录）
   * @param {object} overrides 覆盖数据
   * @returns {DietRecord} 新的记录实例
   */
  clone(overrides = {}) {
    const clonedData = {
      ...this.toDocument(),
      id: null, // 新记录没有ID
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 1,
      ...overrides
    }

    return new DietRecord(clonedData)
  }

  /**
   * 导出为JSON格式
   */
  toJSON() {
    return {
      id: this.id,
      date: this.date,
      mealType: this.mealType,
      mealTypeName: this.getMealTypeName(),
      mealTime: this.mealTime,
      ingredients: this.ingredients.map(ingredient => ({
        name: ingredient.ingredientName,
        weight: ingredient.weight,
        calories: Math.round(ingredient.nutrition.calories)
      })),
      nutritionSummary: this.getNutritionSummary(),
      calorieDistribution: this.getCalorieDistribution(),
      notes: this.notes,
      mood: this.mood,
      moodName: this.getMoodName(),
      statistics: this.getStatistics(),
      createdAt: this.createdAt
    }
  }

  /**
   * 获取记录的搜索关键词
   */
  getSearchKeywords() {
    const keywords = [
      this.getMealTypeName(),
      this.date,
      ...this.ingredients.map(item => item.ingredientName),
      this.location,
      this.notes
    ].filter(keyword => keyword && keyword.toString().trim().length > 0)

    return [...new Set(keywords)] // 去重
  }

  /**
   * 比较两个记录的营养差异
   * @param {DietRecord} otherRecord 另一个记录
   * @returns {object} 比较结果
   */
  compareNutrition(otherRecord) {
    return NutritionCalculator.compareNutrition(
      this.totalNutrition,
      otherRecord.totalNutrition
    )
  }

  /**
   * 获取记录的健康评分
   * @returns {object} 健康评分信息
   */
  getHealthScore() {
    let score = 0
    const factors = []

    // 营养密度评分 (40%)
    const densityScore = this.getNutrientDensityScore()
    score += densityScore * 0.4
    factors.push({
      name: '营养密度',
      score: densityScore,
      weight: 0.4,
      description: densityScore >= 70 ? '营养密度高' : densityScore >= 40 ? '营养密度中等' : '营养密度较低'
    })

    // 食材多样性 (20%)
    const diversityScore = Math.min(100, this.ingredients.length * 20)
    score += diversityScore * 0.2
    factors.push({
      name: '食材多样性',
      score: diversityScore,
      weight: 0.2,
      description: `包含${this.ingredients.length}种食材`
    })

    // 心情状态 (20%)
    let moodScore = 50 // 默认中等
    if (this.mood === 'happy') moodScore = 100
    else if (this.mood === 'neutral') moodScore = 70
    else if (this.mood === 'sad') moodScore = 30
    else if (this.mood === 'stressed') moodScore = 20

    score += moodScore * 0.2
    factors.push({
      name: '用餐心情',
      score: moodScore,
      weight: 0.2,
      description: this.getMoodName() || '未记录'
    })

    // 满足程度 (20%)
    let satisfactionScore = 50 // 默认中等
    if (this.satisfactionLevel) {
      satisfactionScore = this.satisfactionLevel * 20
    }

    score += satisfactionScore * 0.2
    factors.push({
      name: '满足程度',
      score: satisfactionScore,
      weight: 0.2,
      description: this.satisfactionLevel ? `${this.satisfactionLevel}/5` : '未记录'
    })

    return {
      totalScore: Math.round(score),
      factors,
      grade: this.getScoreGrade(score),
      recommendations: this.generateHealthRecommendations(score, factors)
    }
  }

  /**
   * 获取评分等级
   * @param {number} score 评分
   * @returns {object} 等级信息
   */
  getScoreGrade(score) {
    if (score >= 90) {
      return { grade: 'A', label: '优秀', color: '#1677FF' }
    } else if (score >= 80) {
      return { grade: 'B', label: '良好', color: '#4096FF' }
    } else if (score >= 70) {
      return { grade: 'C', label: '一般', color: '#FFC107' }
    } else if (score >= 60) {
      return { grade: 'D', label: '需改善', color: '#FF9800' }
    } else {
      return { grade: 'F', label: '较差', color: '#F44336' }
    }
  }

  /**
   * 生成健康建议
   * @param {number} totalScore 总评分
   * @param {Array} factors 评分因子
   * @returns {Array} 建议数组
   */
  generateHealthRecommendations(totalScore, factors) {
    const recommendations = []

    // 基于各个因子的建议
    factors.forEach(factor => {
      if (factor.score < 60) {
        switch (factor.name) {
          case '营养密度':
            recommendations.push({
              type: 'nutrition',
              priority: 'high',
              message: '建议增加富含维生素和矿物质的食材，如深色蔬菜和水果'
            })
            break
          case '食材多样性':
            recommendations.push({
              type: 'variety',
              priority: 'medium',
              message: '尝试在每餐中包含更多种类的食材，增加营养多样性'
            })
            break
          case '用餐心情':
            recommendations.push({
              type: 'mood',
              priority: 'medium',
              message: '注意用餐环境和心情，愉快的用餐有助于消化和营养吸收'
            })
            break
          case '满足程度':
            recommendations.push({
              type: 'satisfaction',
              priority: 'low',
              message: '适当调整食物分量和搭配，提高用餐满足感'
            })
            break
        }
      }
    })

    // 基于总评分的建议
    if (totalScore < 70) {
      recommendations.push({
        type: 'overall',
        priority: 'high',
        message: '整体饮食质量有待提高，建议咨询营养师制定个性化饮食计划'
      })
    }

    return recommendations
  }
}

module.exports = DietRecord