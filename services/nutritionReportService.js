// services/nutritionReportService.js
// 营养报告生成服务

const DietRecordRepository = require('../models/repositories/dietRecordRepository')
const NutritionCalculator = require('../utils/nutritionCalculator')
const NutritionChart = require('../utils/nutritionChart')

/**
 * 营养报告生成服务
 * 提供饮食数据统计分析和报告生成功能
 */
class NutritionReportService {
  
  constructor(database) {
    this.dietRecordRepo = new DietRecordRepository(database)
  }

  /**
   * 生成综合营养报告
   * @param {string} userId 用户ID
   * @param {object} options 报告选项
   * @returns {Promise<object>} 营养报告
   */
  async generateComprehensiveReport(userId, options = {}) {
    const {
      startDate,
      endDate,
      reportType = 'weekly', // weekly, monthly, quarterly
      includeCharts = true,
      includeTrends = true,
      includeRecommendations = true
    } = options

    try {
      // 获取日期范围
      const dateRange = this.getDateRange(reportType, startDate, endDate)
      
      // 获取饮食记录
      const records = await this.dietRecordRepo.findByUserAndDateRange(
        userId, 
        dateRange.startDate, 
        dateRange.endDate
      )

      if (records.length === 0) {
        return this.generateEmptyReport(dateRange, reportType)
      }

      // 生成报告各部分
      const [
        nutritionSummary,
        trendAnalysis,
        habitAnalysis,
        healthScore,
        recommendations,
        chartData
      ] = await Promise.all([
        this.generateNutritionSummary(records, dateRange),
        includeTrends ? this.generateTrendAnalysis(records, dateRange) : null,
        this.generateHabitAnalysis(records, dateRange),
        this.calculateHealthScore(records, dateRange),
        includeRecommendations ? this.generateRecommendations(records, userId) : null,
        includeCharts ? this.generateChartData(records, dateRange) : null
      ])

      return {
        reportId: this.generateReportId(userId, dateRange),
        userId,
        dateRange,
        reportType,
        generatedAt: new Date(),
        summary: {
          totalRecords: records.length,
          recordedDays: this.getRecordedDays(records),
          averageDailyRecords: Math.round((records.length / this.getDaysBetween(dateRange.startDate, dateRange.endDate)) * 10) / 10
        },
        nutritionSummary,
        trendAnalysis,
        habitAnalysis,
        healthScore,
        recommendations,
        chartData,
        metadata: {
          version: '1.0',
          includeCharts,
          includeTrends,
          includeRecommendations
        }
      }

    } catch (error) {
      console.error('生成营养报告失败:', error)
      throw new Error(`报告生成失败: ${error.message}`)
    }
  }

  /**
   * 生成营养摘要
   * @param {Array} records 饮食记录
   * @param {object} dateRange 日期范围
   * @returns {object} 营养摘要
   */
  async generateNutritionSummary(records, dateRange) {
    const totalNutrition = this.calculateTotalNutrition(records)
    const days = this.getDaysBetween(dateRange.startDate, dateRange.endDate)
    const averageNutrition = this.calculateAverageNutrition(totalNutrition, days)

    // 计算营养目标达成率
    const nutritionTargets = await this.getNutritionTargets() // 可以从用户配置获取
    const achievementRates = this.calculateAchievementRates(averageNutrition, nutritionTargets)

    // 营养密度分析
    const nutritionDensity = NutritionCalculator.calculateNutrientDensityScore(averageNutrition)
    
    // 宏量营养素分布
    const macroDistribution = NutritionCalculator.calculateCalorieDistribution(averageNutrition)

    return {
      totalNutrition,
      averageNutrition,
      nutritionTargets,
      achievementRates,
      nutritionDensity,
      macroDistribution,
      keyMetrics: {
        avgDailyCalories: Math.round(averageNutrition.calories),
        avgDailyProtein: Math.round(averageNutrition.protein * 10) / 10,
        avgDailyFiber: Math.round(averageNutrition.fiber * 10) / 10,
        avgDailyVitaminC: Math.round(averageNutrition.vitaminC * 10) / 10
      }
    }
  }

  /**
   * 生成趋势分析
   * @param {Array} records 饮食记录
   * @param {object} dateRange 日期范围
   * @returns {object} 趋势分析
   */
  async generateTrendAnalysis(records, dateRange) {
    // 按日期分组统计
    const dailyStats = this.groupRecordsByDate(records)
    
    // 计算各营养素趋势
    const trends = this.calculateNutrientTrends(dailyStats)
    
    // 体重趋势（如果有记录）
    const weightTrend = this.calculateWeightTrend(records)
    
    // 饮食规律性分析
    const regularityAnalysis = this.analyzeEatingRegularity(records)

    return {
      dailyStats,
      nutrientTrends: trends,
      weightTrend,
      regularityAnalysis,
      insights: this.generateTrendInsights(trends, regularityAnalysis)
    }
  }

  /**
   * 生成饮食习惯分析
   * @param {Array} records 饮食记录
   * @param {object} dateRange 日期范围
   * @returns {object} 习惯分析
   */
  async generateHabitAnalysis(records, dateRange) {
    // 餐次分布分析
    const mealDistribution = this.analyzeMealDistribution(records)
    
    // 食材偏好分析
    const ingredientPreferences = this.analyzeIngredientPreferences(records)
    
    // 用餐时间分析
    const mealTimingAnalysis = this.analyzeMealTiming(records)
    
    // 心情与饮食关联分析
    const moodFoodAnalysis = this.analyzeMoodFoodRelation(records)

    return {
      mealDistribution,
      ingredientPreferences,
      mealTimingAnalysis,
      moodFoodAnalysis,
      habitScore: this.calculateHabitScore(mealDistribution, mealTimingAnalysis),
      recommendations: this.generateHabitRecommendationsFromAnalysis(mealDistribution, mealTimingAnalysis)
    }
  }

  /**
   * 计算健康评分
   * @param {Array} records 饮食记录
   * @param {object} dateRange 日期范围
   * @returns {object} 健康评分
   */
  async calculateHealthScore(records, dateRange) {
    const scores = {
      nutrition: 0,
      variety: 0,
      regularity: 0,
      balance: 0
    }

    // 营养质量评分 (40%)
    const avgNutrition = this.calculateAverageNutrition(
      this.calculateTotalNutrition(records),
      this.getDaysBetween(dateRange.startDate, dateRange.endDate)
    )
    scores.nutrition = NutritionCalculator.calculateNutrientDensityScore(avgNutrition)

    // 食材多样性评分 (25%)
    const uniqueIngredients = this.getUniqueIngredients(records)
    scores.variety = Math.min(100, uniqueIngredients.length * 5)

    // 饮食规律性评分 (20%)
    scores.regularity = this.calculateRegularityScore(records)

    // 营养平衡评分 (15%)
    const balanceAnalysis = NutritionCalculator.calculateNutritionalBalance(
      avgNutrition, 
      await this.getNutritionTargets()
    )
    scores.balance = balanceAnalysis.overall

    // 计算总分
    const totalScore = Math.round(
      scores.nutrition * 0.4 + 
      scores.variety * 0.25 + 
      scores.regularity * 0.2 + 
      scores.balance * 0.15
    )

    return {
      totalScore,
      breakdown: scores,
      grade: this.getHealthGrade(totalScore),
      improvements: this.identifyImprovementAreas(scores)
    }
  }

  /**
   * 生成个性化建议
   * @param {Array} records 饮食记录
   * @param {string} userId 用户ID
   * @returns {Array} 建议列表
   */
  async generateRecommendations(records, userId) {
    const recommendations = []

    // 营养缺乏建议
    const nutritionDeficiencies = await this.identifyNutritionDeficiencies(records)
    recommendations.push(...this.generateNutritionRecommendations(nutritionDeficiencies))

    // 饮食习惯建议
    const habitIssues = this.identifyHabitIssues(records)
    recommendations.push(...this.generateHabitRecommendations(habitIssues))

    // 食材多样性建议
    const varietyRecommendations = this.generateVarietyRecommendations(records)
    recommendations.push(...varietyRecommendations)

    // 根据优先级排序
    return recommendations.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 }
      return priorityOrder[b.priority] - priorityOrder[a.priority]
    }).slice(0, 10) // 最多返回10条建议
  }

  /**
   * 生成图表数据
   * @param {Array} records 饮食记录
   * @param {object} dateRange 日期范围
   * @returns {object} 图表数据
   */
  async generateChartData(records, dateRange) {
    const avgNutrition = this.calculateAverageNutrition(
      this.calculateTotalNutrition(records),
      this.getDaysBetween(dateRange.startDate, dateRange.endDate)
    )

    return {
      // 宏量营养素饼图
      macronutrientPie: NutritionChart.generatePieChart(avgNutrition),
      
      // 营养密度雷达图
      nutritionRadar: NutritionChart.generateRadarChart(avgNutrition),
      
      // 维生素和矿物质柱状图
      vitaminMineralBars: NutritionChart.generateBarChart(avgNutrition),
      
      // 营养进度条
      nutritionProgress: NutritionChart.generateProgressBars(avgNutrition),
      
      // 热量趋势图
      calorieTrend: this.generateCalorieTrendChart(records),
      
      // 餐次分布图
      mealDistribution: this.generateMealDistributionChart(records)
    }
  }

  /**
   * 计算总营养
   * @param {Array} records 饮食记录
   * @returns {object} 总营养成分
   */
  calculateTotalNutrition(records) {
    const totalNutrition = NutritionCalculator.getEmptyNutrition()

    records.forEach(record => {
      Object.keys(record.totalNutrition).forEach(nutrient => {
        if (typeof record.totalNutrition[nutrient] === 'number') {
          totalNutrition[nutrient] += record.totalNutrition[nutrient]
        }
      })
    })

    return totalNutrition
  }

  /**
   * 计算平均营养
   * @param {object} totalNutrition 总营养
   * @param {number} days 天数
   * @returns {object} 平均营养
   */
  calculateAverageNutrition(totalNutrition, days) {
    if (days === 0) return NutritionCalculator.getEmptyNutrition()

    const avgNutrition = {}
    Object.keys(totalNutrition).forEach(nutrient => {
      avgNutrition[nutrient] = totalNutrition[nutrient] / days
    })

    return avgNutrition
  }

  /**
   * 按日期分组记录
   * @param {Array} records 饮食记录
   * @returns {object} 按日期分组的记录
   */
  groupRecordsByDate(records) {
    const grouped = {}

    records.forEach(record => {
      if (!grouped[record.date]) {
        grouped[record.date] = []
      }
      grouped[record.date].push(record)
    })

    // 计算每日营养统计
    Object.keys(grouped).forEach(date => {
      const dayRecords = grouped[date]
      const dayNutrition = this.calculateTotalNutrition(dayRecords)
      
      grouped[date] = {
        records: dayRecords,
        nutrition: dayNutrition,
        recordCount: dayRecords.length,
        mealTypes: [...new Set(dayRecords.map(r => r.mealType))]
      }
    })

    return grouped
  }

  /**
   * 计算营养素趋势
   * @param {object} dailyStats 每日统计
   * @returns {object} 趋势分析
   */
  calculateNutrientTrends(dailyStats) {
    const dates = Object.keys(dailyStats).sort()
    const trends = {}
    const nutrients = ['calories', 'protein', 'fat', 'carbohydrates', 'fiber', 'vitaminC']

    nutrients.forEach(nutrient => {
      const values = dates.map(date => dailyStats[date].nutrition[nutrient] || 0)
      trends[nutrient] = this.calculateTrendDirection(values)
    })

    return trends
  }

  /**
   * 计算趋势方向
   * @param {Array} values 数值数组
   * @returns {object} 趋势信息
   */
  calculateTrendDirection(values) {
    if (values.length < 2) {
      return { direction: 'stable', change: 0, confidence: 'low' }
    }

    // 简单线性回归计算趋势
    const n = values.length
    const sumX = (n * (n - 1)) / 2
    const sumY = values.reduce((sum, val) => sum + val, 0)
    const sumXY = values.reduce((sum, val, index) => sum + val * index, 0)
    const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX)
    const changePercent = values[0] !== 0 ? (slope / values[0]) * 100 : 0

    let direction = 'stable'
    if (Math.abs(changePercent) > 5) {
      direction = changePercent > 0 ? 'increasing' : 'decreasing'
    }

    return {
      direction,
      change: Math.round(changePercent * 10) / 10,
      confidence: Math.abs(changePercent) > 10 ? 'high' : 'medium'
    }
  }

  /**
   * 分析餐次分布
   * @param {Array} records 饮食记录
   * @returns {object} 餐次分布分析
   */
  analyzeMealDistribution(records) {
    const distribution = {
      breakfast: { count: 0, calories: 0, percentage: 0 },
      lunch: { count: 0, calories: 0, percentage: 0 },
      dinner: { count: 0, calories: 0, percentage: 0 },
      snack: { count: 0, calories: 0, percentage: 0 }
    }

    let totalCalories = 0

    records.forEach(record => {
      const mealType = record.mealType
      const calories = record.totalNutrition.calories || 0
      
      if (distribution[mealType]) {
        distribution[mealType].count++
        distribution[mealType].calories += calories
        totalCalories += calories
      }
    })

    // 计算百分比
    Object.keys(distribution).forEach(mealType => {
      const data = distribution[mealType]
      data.percentage = totalCalories > 0 ? Math.round((data.calories / totalCalories) * 100) : 0
      data.averageCalories = data.count > 0 ? Math.round(data.calories / data.count) : 0
    })

    return {
      distribution,
      totalRecords: records.length,
      totalCalories: Math.round(totalCalories),
      mostFrequentMeal: this.getMostFrequentMeal(distribution),
      recommendations: this.generateMealDistributionRecommendations(distribution)
    }
  }

  /**
   * 获取营养目标
   * @returns {object} 营养目标
   */
  async getNutritionTargets() {
    // 这里可以根据用户信息（年龄、性别、活动水平等）计算个性化目标
    // 目前返回通用成人目标值
    return {
      calories: 2000,
      protein: 50,
      fat: 65,
      carbohydrates: 300,
      fiber: 25,
      vitaminA: 900,
      vitaminC: 90,
      vitaminD: 15,
      calcium: 1000,
      iron: 18,
      potassium: 3500,
      sodium: 2300
    }
  }

  /**
   * 计算达成率
   * @param {object} actual 实际摄入
   * @param {object} targets 目标值
   * @returns {object} 达成率
   */
  calculateAchievementRates(actual, targets) {
    const rates = {}

    Object.keys(targets).forEach(nutrient => {
      const actualValue = actual[nutrient] || 0
      const targetValue = targets[nutrient]
      
      rates[nutrient] = {
        actual: Math.round(actualValue * 100) / 100,
        target: targetValue,
        rate: targetValue > 0 ? Math.round((actualValue / targetValue) * 100) : 0,
        status: this.getNutrientStatus(actualValue, targetValue, nutrient)
      }
    })

    return rates
  }

  /**
   * 获取营养素状态
   * @param {number} actual 实际值
   * @param {number} target 目标值
   * @param {string} nutrient 营养素名称
   * @returns {string} 状态
   */
  getNutrientStatus(actual, target, nutrient) {
    const rate = actual / target

    // 对于钠等需要限制的营养素
    if (['sodium', 'saturatedFat', 'sugar'].includes(nutrient)) {
      if (rate <= 0.8) return 'excellent'
      if (rate <= 1.0) return 'good'
      if (rate <= 1.2) return 'caution'
      return 'excessive'
    }

    // 对于其他营养素
    if (rate >= 1.0) return 'excellent'
    if (rate >= 0.8) return 'good'
    if (rate >= 0.6) return 'moderate'
    if (rate >= 0.4) return 'low'
    return 'deficient'
  }

  /**
   * 生成报告ID
   * @param {string} userId 用户ID
   * @param {object} dateRange 日期范围
   * @returns {string} 报告ID
   */
  generateReportId(userId, dateRange) {
    const timestamp = Date.now()
    const dateStr = `${dateRange.startDate}_${dateRange.endDate}`
    return `report_${userId}_${dateStr}_${timestamp}`
  }

  /**
   * 获取日期范围
   * @param {string} reportType 报告类型
   * @param {string} startDate 开始日期
   * @param {string} endDate 结束日期
   * @returns {object} 日期范围
   */
  getDateRange(reportType, startDate, endDate) {
    if (startDate && endDate) {
      return { startDate, endDate }
    }

    const now = new Date()
    let start, end

    switch (reportType) {
      case 'weekly':
        start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        end = now
        break
      case 'monthly':
        start = new Date(now.getFullYear(), now.getMonth(), 1)
        end = now
        break
      case 'quarterly':
        const quarter = Math.floor(now.getMonth() / 3)
        start = new Date(now.getFullYear(), quarter * 3, 1)
        end = now
        break
      default:
        start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        end = now
    }

    return {
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0]
    }
  }

  /**
   * 获取记录天数
   * @param {Array} records 饮食记录
   * @returns {number} 记录天数
   */
  getRecordedDays(records) {
    const uniqueDates = new Set(records.map(record => record.date))
    return uniqueDates.size
  }

  /**
   * 计算两个日期之间的天数
   * @param {string} startDate 开始日期
   * @param {string} endDate 结束日期
   * @returns {number} 天数
   */
  getDaysBetween(startDate, endDate) {
    const start = new Date(startDate)
    const end = new Date(endDate)
    const diffTime = Math.abs(end - start)
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
  }

  /**
   * 生成空报告
   * @param {object} dateRange 日期范围
   * @param {string} reportType 报告类型
   * @returns {object} 空报告
   */
  generateEmptyReport(dateRange, reportType) {
    return {
      reportId: `empty_${Date.now()}`,
      dateRange,
      reportType,
      generatedAt: new Date(),
      isEmpty: true,
      message: '该时间段内没有饮食记录',
      suggestions: [
        {
          type: 'action',
          priority: 'high',
          title: '开始记录饮食',
          message: '建议开始记录您的日常饮食，以便生成个性化的营养分析报告'
        }
      ]
    }
  }

  /**
   * 获取健康等级
   * @param {number} score 评分
   * @returns {object} 等级信息
   */
  getHealthGrade(score) {
    if (score >= 90) {
      return { grade: 'A+', label: '优秀', color: '#52C41A', description: '营养状况非常好' }
    } else if (score >= 80) {
      return { grade: 'A', label: '良好', color: '#73D13D', description: '营养状况良好' }
    } else if (score >= 70) {
      return { grade: 'B', label: '一般', color: '#FFC107', description: '营养状况一般' }
    } else if (score >= 60) {
      return { grade: 'C', label: '需改善', color: '#FF9800', description: '营养状况需要改善' }
    } else {
      return { grade: 'D', label: '较差', color: '#F44336', description: '营养状况较差，建议咨询专业人士' }
    }
  }

  // 其他辅助方法...
  getMostFrequentMeal(distribution) {
    let maxCount = 0
    let mostFrequent = 'breakfast'
    
    Object.keys(distribution).forEach(mealType => {
      if (distribution[mealType].count > maxCount) {
        maxCount = distribution[mealType].count
        mostFrequent = mealType
      }
    })
    
    const mealNames = {
      breakfast: '早餐',
      lunch: '午餐', 
      dinner: '晚餐',
      snack: '加餐'
    }
    
    return mealNames[mostFrequent] || mostFrequent
  }

  generateMealDistributionRecommendations(distribution) {
    const recommendations = []
    const total = Object.values(distribution).reduce((sum, meal) => sum + meal.count, 0)
    
    if (total === 0) return recommendations

    // 检查是否缺少主要餐次
    ['breakfast', 'lunch', 'dinner'].forEach(mealType => {
      const percentage = (distribution[mealType].count / total) * 100
      if (percentage < 10) {
        const mealNames = { breakfast: '早餐', lunch: '午餐', dinner: '晚餐' }
        recommendations.push({
          type: 'meal_frequency',
          priority: 'medium',
          message: `建议增加${mealNames[mealType]}的记录频率`
        })
      }
    })

    return recommendations
  }

  /**
   * 分析食材偏好
   * @param {Array} records 饮食记录
   * @returns {object} 食材偏好分析
   */
  analyzeIngredientPreferences(records) {
    const ingredientFreq = {}
    const categoryFreq = {}

    records.forEach(record => {
      record.ingredients.forEach(ingredient => {
        // 统计食材频率
        const name = ingredient.ingredientName
        if (!ingredientFreq[name]) {
          ingredientFreq[name] = {
            name,
            count: 0,
            totalWeight: 0,
            avgCalories: 0,
            lastUsed: record.date
          }
        }
        
        ingredientFreq[name].count++
        ingredientFreq[name].totalWeight += ingredient.weight
        ingredientFreq[name].avgCalories += ingredient.nutrition.calories || 0
        
        if (record.date > ingredientFreq[name].lastUsed) {
          ingredientFreq[name].lastUsed = record.date
        }
      })
    })

    // 计算平均值并排序
    const topIngredients = Object.values(ingredientFreq)
      .map(item => ({
        ...item,
        avgWeight: Math.round(item.totalWeight / item.count),
        avgCalories: Math.round(item.avgCalories / item.count)
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    return {
      topIngredients,
      totalUniqueIngredients: Object.keys(ingredientFreq).length,
      diversityScore: Math.min(100, Object.keys(ingredientFreq).length * 5),
      recommendations: this.generateIngredientRecommendations(topIngredients)
    }
  }

  /**
   * 分析用餐时间
   * @param {Array} records 饮食记录
   * @returns {object} 用餐时间分析
   */
  analyzeMealTiming(records) {
    const timingData = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: []
    }

    records.forEach(record => {
      if (record.mealTime && timingData[record.mealType]) {
        const [hours, minutes] = record.mealTime.split(':').map(Number)
        const timeInMinutes = hours * 60 + minutes
        timingData[record.mealType].push(timeInMinutes)
      }
    })

    const analysis = {}
    Object.keys(timingData).forEach(mealType => {
      const times = timingData[mealType]
      if (times.length > 0) {
        const avgTime = times.reduce((sum, time) => sum + time, 0) / times.length
        const avgHours = Math.floor(avgTime / 60)
        const avgMinutes = Math.round(avgTime % 60)
        
        analysis[mealType] = {
          count: times.length,
          averageTime: `${avgHours.toString().padStart(2, '0')}:${avgMinutes.toString().padStart(2, '0')}`,
          consistency: this.calculateTimeConsistency(times),
          recommendation: this.getTimingRecommendation(mealType, avgTime)
        }
      }
    })

    return {
      mealTiming: analysis,
      overallConsistency: this.calculateOverallConsistency(analysis),
      recommendations: this.generateTimingRecommendations(analysis)
    }
  }

  /**
   * 分析心情与饮食关联
   * @param {Array} records 饮食记录
   * @returns {object} 心情饮食分析
   */
  analyzeMoodFoodRelation(records) {
    const moodData = {
      happy: { count: 0, avgCalories: 0, foods: [] },
      neutral: { count: 0, avgCalories: 0, foods: [] },
      sad: { count: 0, avgCalories: 0, foods: [] },
      stressed: { count: 0, avgCalories: 0, foods: [] }
    }

    records.forEach(record => {
      if (record.mood && moodData[record.mood]) {
        const mood = record.mood
        moodData[mood].count++
        moodData[mood].avgCalories += record.totalNutrition.calories || 0
        
        // 记录该心情下的食材
        record.ingredients.forEach(ingredient => {
          moodData[mood].foods.push(ingredient.ingredientName)
        })
      }
    })

    // 计算平均值和分析
    Object.keys(moodData).forEach(mood => {
      const data = moodData[mood]
      if (data.count > 0) {
        data.avgCalories = Math.round(data.avgCalories / data.count)
        
        // 统计该心情下最常吃的食物
        const foodFreq = {}
        data.foods.forEach(food => {
          foodFreq[food] = (foodFreq[food] || 0) + 1
        })
        
        data.topFoods = Object.entries(foodFreq)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 3)
          .map(([food, count]) => ({ food, count }))
      }
    })

    return {
      moodData,
      insights: this.generateMoodFoodInsights(moodData),
      recommendations: this.generateMoodFoodRecommendations(moodData)
    }
  }

  /**
   * 计算规律性评分
   * @param {Array} records 饮食记录
   * @returns {number} 规律性评分
   */
  calculateRegularityScore(records) {
    let score = 0
    
    // 记录频率评分 (40%)
    const recordedDays = this.getRecordedDays(records)
    const totalDays = 7 // 假设评估一周的规律性
    const frequencyScore = Math.min(100, (recordedDays / totalDays) * 100)
    score += frequencyScore * 0.4

    // 餐次完整性评分 (35%)
    const mealCompleteness = this.calculateMealCompleteness(records)
    score += mealCompleteness * 0.35

    // 时间规律性评分 (25%)
    const timeRegularity = this.calculateTimeRegularity(records)
    score += timeRegularity * 0.25

    return Math.round(score)
  }

  /**
   * 识别营养缺乏
   * @param {Array} records 饮食记录
   * @returns {Array} 营养缺乏列表
   */
  async identifyNutritionDeficiencies(records) {
    const avgNutrition = this.calculateAverageNutrition(
      this.calculateTotalNutrition(records),
      this.getRecordedDays(records)
    )
    
    const targets = await this.getNutritionTargets()
    const deficiencies = []

    Object.keys(targets).forEach(nutrient => {
      const actual = avgNutrition[nutrient] || 0
      const target = targets[nutrient]
      const rate = actual / target

      if (rate < 0.6) {
        deficiencies.push({
          nutrient,
          actual: Math.round(actual * 100) / 100,
          target,
          deficitPercentage: Math.round((1 - rate) * 100),
          severity: rate < 0.3 ? 'severe' : rate < 0.5 ? 'moderate' : 'mild'
        })
      }
    })

    return deficiencies.sort((a, b) => b.deficitPercentage - a.deficitPercentage)
  }

  /**
   * 生成营养建议
   * @param {Array} deficiencies 营养缺乏列表
   * @returns {Array} 营养建议
   */
  generateNutritionRecommendations(deficiencies) {
    const recommendations = []
    
    const foodSources = {
      protein: ['鸡胸肉', '鱼类', '豆腐', '鸡蛋'],
      fiber: ['燕麦', '苹果', '西兰花', '豆类'],
      vitaminC: ['橙子', '草莓', '西红柿', '青椒'],
      calcium: ['牛奶', '酸奶', '芝麻', '绿叶蔬菜'],
      iron: ['瘦肉', '菠菜', '黑豆', '坚果'],
      potassium: ['香蕉', '土豆', '菠菜', '牛油果']
    }

    deficiencies.forEach(deficiency => {
      const { nutrient, severity, deficitPercentage } = deficiency
      const sources = foodSources[nutrient] || []
      
      recommendations.push({
        type: 'nutrition',
        priority: severity === 'severe' ? 'high' : severity === 'moderate' ? 'medium' : 'low',
        title: `增加${NutritionCalculator.getNutrientName(nutrient)}摄入`,
        message: `当前摄入不足${deficitPercentage}%，建议多食用：${sources.join('、')}`,
        nutrient,
        severity,
        suggestedFoods: sources
      })
    })

    return recommendations
  }

  /**
   * 生成多样性建议
   * @param {Array} records 饮食记录
   * @returns {Array} 多样性建议
   */
  generateVarietyRecommendations(records) {
    const uniqueIngredients = this.getUniqueIngredients(records)
    const recommendations = []

    if (uniqueIngredients.length < 15) {
      recommendations.push({
        type: 'variety',
        priority: 'medium',
        title: '增加食材多样性',
        message: `当前使用了${uniqueIngredients.length}种食材，建议尝试更多不同类型的食物`,
        suggestions: [
          '尝试不同颜色的蔬菜',
          '添加更多种类的蛋白质来源',
          '尝试不同的全谷物',
          '增加坚果和种子类食物'
        ]
      })
    }

    // 检查是否缺少某些食物类别
    const categories = this.categorizeIngredients(uniqueIngredients)
    const missingCategories = this.identifyMissingCategories(categories)
    
    missingCategories.forEach(category => {
      recommendations.push({
        type: 'category',
        priority: 'low',
        title: `增加${category.name}类食物`,
        message: category.suggestion,
        category: category.key
      })
    })

    return recommendations
  }

  /**
   * 生成热量趋势图表数据
   * @param {Array} records 饮食记录
   * @returns {object} 图表数据
   */
  generateCalorieTrendChart(records) {
    const dailyCalories = {}
    
    records.forEach(record => {
      const date = record.date
      if (!dailyCalories[date]) {
        dailyCalories[date] = 0
      }
      dailyCalories[date] += record.totalNutrition.calories || 0
    })

    const chartData = Object.keys(dailyCalories)
      .sort()
      .map(date => ({
        date,
        calories: Math.round(dailyCalories[date])
      }))

    return {
      type: 'line',
      data: chartData,
      options: {
        title: '每日热量摄入趋势',
        xAxis: 'date',
        yAxis: 'calories',
        unit: 'kcal',
        color: '#FF6B6B'
      }
    }
  }

  /**
   * 生成餐次分布图表数据
   * @param {Array} records 饮食记录
   * @returns {object} 图表数据
   */
  generateMealDistributionChart(records) {
    const distribution = {
      breakfast: 0,
      lunch: 0,
      dinner: 0,
      snack: 0
    }

    records.forEach(record => {
      if (distribution[record.mealType] !== undefined) {
        distribution[record.mealType] += record.totalNutrition.calories || 0
      }
    })

    const chartData = Object.keys(distribution).map(mealType => ({
      name: this.getMealTypeName(mealType),
      value: Math.round(distribution[mealType]),
      color: this.getMealTypeColor(mealType)
    })).filter(item => item.value > 0)

    return {
      type: 'pie',
      data: chartData,
      options: {
        title: '餐次热量分布',
        showLegend: true,
        showLabels: true
      }
    }
  }

  /**
   * 获取餐次类型中文名称
   * @param {string} mealType 餐次类型
   * @returns {string} 中文名称
   */
  getMealTypeName(mealType) {
    const names = {
      breakfast: '早餐',
      lunch: '午餐',
      dinner: '晚餐',
      snack: '加餐'
    }
    return names[mealType] || mealType
  }

  /**
   * 获取餐次类型颜色
   * @param {string} mealType 餐次类型
   * @returns {string} 颜色值
   */
  getMealTypeColor(mealType) {
    const colors = {
      breakfast: '#FFD93D',
      lunch: '#6BCF7F',
      dinner: '#4D96FF',
      snack: '#FF6B6B'
    }
    return colors[mealType] || '#E0E0E0'
  }

  /**
   * 获取唯一食材
   * @param {Array} records 饮食记录
   * @returns {Array} 唯一食材列表
   */
  getUniqueIngredients(records) {
    const ingredients = new Set()
    
    records.forEach(record => {
      record.ingredients.forEach(ingredient => {
        ingredients.add(ingredient.ingredientName)
      })
    })

    return Array.from(ingredients)
  }

  /**
   * 计算时间一致性
   * @param {Array} times 时间数组（分钟）
   * @returns {number} 一致性评分
   */
  calculateTimeConsistency(times) {
    if (times.length < 2) return 100

    const avg = times.reduce((sum, time) => sum + time, 0) / times.length
    const variance = times.reduce((sum, time) => sum + Math.pow(time - avg, 2), 0) / times.length
    const stdDev = Math.sqrt(variance)

    // 标准差越小，一致性越高
    // 30分钟内的变化认为是高一致性
    return Math.max(0, 100 - (stdDev / 30) * 100)
  }

  /**
   * 获取用餐时间建议
   * @param {string} mealType 餐次类型
   * @param {number} avgTime 平均时间（分钟）
   * @returns {string} 建议
   */
  getTimingRecommendation(mealType, avgTime) {
    const idealTimes = {
      breakfast: { min: 6 * 60, max: 9 * 60, ideal: '7:00-8:00' },
      lunch: { min: 11 * 60, max: 14 * 60, ideal: '12:00-13:00' },
      dinner: { min: 17 * 60, max: 20 * 60, ideal: '18:00-19:00' },
      snack: { min: 9 * 60, max: 22 * 60, ideal: '根据需要' }
    }

    const ideal = idealTimes[mealType]
    if (!ideal) return '时间合理'

    if (avgTime < ideal.min) {
      return `建议稍晚一些，理想时间：${ideal.ideal}`
    } else if (avgTime > ideal.max) {
      return `建议稍早一些，理想时间：${ideal.ideal}`
    } else {
      return '时间合理'
    }
  }

  /**
   * 识别改进领域
   * @param {object} scores 各项评分
   * @returns {Array} 改进建议
   */
  identifyImprovementAreas(scores) {
    const improvements = []
    
    if (scores.nutrition < 70) {
      improvements.push({
        area: 'nutrition',
        priority: 'high',
        message: '提高食物营养质量，选择营养密度更高的食材'
      })
    }
    
    if (scores.variety < 60) {
      improvements.push({
        area: 'variety',
        priority: 'medium',
        message: '增加食材多样性，尝试更多不同类型的食物'
      })
    }
    
    if (scores.regularity < 70) {
      improvements.push({
        area: 'regularity',
        priority: 'medium',
        message: '保持规律的饮食时间和频率'
      })
    }
    
    if (scores.balance < 60) {
      improvements.push({
        area: 'balance',
        priority: 'high',
        message: '调整营养素比例，实现更好的营养平衡'
      })
    }

    return improvements
  }

  /**
   * 计算体重趋势
   * @param {Array} records 饮食记录
   * @returns {object} 体重趋势
   */
  calculateWeightTrend(records) {
    const weightData = records
      .filter(record => record.weight && record.weight > 0)
      .map(record => ({
        date: record.date,
        weight: record.weight
      }))
      .sort((a, b) => a.date.localeCompare(b.date))

    if (weightData.length < 2) {
      return {
        hasData: false,
        message: '体重数据不足，无法分析趋势'
      }
    }

    const weights = weightData.map(item => item.weight)
    const trend = this.calculateTrendDirection(weights)

    return {
      hasData: true,
      dataPoints: weightData.length,
      startWeight: weights[0],
      endWeight: weights[weights.length - 1],
      weightChange: weights[weights.length - 1] - weights[0],
      trend: trend.direction,
      changeRate: trend.change
    }
  }

  /**
   * 分析饮食规律性
   * @param {Array} records 饮食记录
   * @returns {object} 规律性分析
   */
  analyzeEatingRegularity(records) {
    // 按日期分组
    const dailyRecords = {}
    records.forEach(record => {
      if (!dailyRecords[record.date]) {
        dailyRecords[record.date] = []
      }
      dailyRecords[record.date].push(record)
    })

    const dates = Object.keys(dailyRecords).sort()
    
    // 计算每日记录数的一致性
    const dailyCounts = dates.map(date => dailyRecords[date].length)
    const avgDailyRecords = dailyCounts.reduce((sum, count) => sum + count, 0) / dailyCounts.length
    const countVariance = dailyCounts.reduce((sum, count) => sum + Math.pow(count - avgDailyRecords, 2), 0) / dailyCounts.length
    const countConsistency = Math.max(0, 100 - (Math.sqrt(countVariance) / avgDailyRecords) * 100)

    // 计算餐次时间的一致性
    const mealTimeConsistency = this.calculateMealTimeConsistency(records)

    return {
      recordedDays: dates.length,
      averageDailyRecords: Math.round(avgDailyRecords * 10) / 10,
      countConsistency: Math.round(countConsistency),
      mealTimeConsistency: Math.round(mealTimeConsistency),
      overallRegularity: Math.round((countConsistency + mealTimeConsistency) / 2),
      recommendations: this.generateRegularityRecommendations(countConsistency, mealTimeConsistency)
    }
  }

  /**
   * 计算餐次时间一致性
   * @param {Array} records 饮食记录
   * @returns {number} 时间一致性评分
   */
  calculateMealTimeConsistency(records) {
    const mealTimes = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: []
    }

    records.forEach(record => {
      if (record.mealTime && mealTimes[record.mealType]) {
        const [hours, minutes] = record.mealTime.split(':').map(Number)
        const timeInMinutes = hours * 60 + minutes
        mealTimes[record.mealType].push(timeInMinutes)
      }
    })

    let totalConsistency = 0
    let mealTypesWithData = 0

    Object.keys(mealTimes).forEach(mealType => {
      const times = mealTimes[mealType]
      if (times.length > 1) {
        const consistency = this.calculateTimeConsistency(times)
        totalConsistency += consistency
        mealTypesWithData++
      }
    })

    return mealTypesWithData > 0 ? totalConsistency / mealTypesWithData : 50
  }

  /**
   * 生成趋势洞察
   * @param {object} trends 趋势数据
   * @param {object} regularityAnalysis 规律性分析
   * @returns {Array} 洞察列表
   */
  generateTrendInsights(trends, regularityAnalysis) {
    const insights = []

    // 营养素趋势洞察
    Object.keys(trends).forEach(nutrient => {
      const trend = trends[nutrient]
      if (trend.confidence === 'high') {
        if (trend.direction === 'increasing') {
          insights.push({
            type: 'trend',
            nutrient,
            message: `${NutritionCalculator.getNutrientName(nutrient)}摄入呈上升趋势，增长${Math.abs(trend.change)}%`
          })
        } else if (trend.direction === 'decreasing') {
          insights.push({
            type: 'trend',
            nutrient,
            message: `${NutritionCalculator.getNutrientName(nutrient)}摄入呈下降趋势，减少${Math.abs(trend.change)}%`
          })
        }
      }
    })

    // 规律性洞察
    if (regularityAnalysis.overallRegularity < 60) {
      insights.push({
        type: 'regularity',
        message: '饮食规律性较低，建议保持固定的用餐时间和频率'
      })
    } else if (regularityAnalysis.overallRegularity > 80) {
      insights.push({
        type: 'regularity',
        message: '饮食规律性良好，继续保持规律的饮食习惯'
      })
    }

    return insights
  }

  /**
   * 生成心情饮食洞察
   * @param {object} moodData 心情数据
   * @returns {Array} 洞察列表
   */
  generateMoodFoodInsights(moodData) {
    const insights = []
    
    // 找出热量最高和最低的心情状态
    const moodCalories = Object.keys(moodData)
      .filter(mood => moodData[mood].count > 0)
      .map(mood => ({
        mood,
        avgCalories: moodData[mood].avgCalories,
        count: moodData[mood].count
      }))
      .sort((a, b) => b.avgCalories - a.avgCalories)

    if (moodCalories.length >= 2) {
      const highest = moodCalories[0]
      const lowest = moodCalories[moodCalories.length - 1]
      
      if (highest.avgCalories - lowest.avgCalories > 200) {
        insights.push({
          type: 'mood_calories',
          message: `${this.getMoodName(highest.mood)}时平均摄入${highest.avgCalories}千卡，比${this.getMoodName(lowest.mood)}时多${highest.avgCalories - lowest.avgCalories}千卡`
        })
      }
    }

    // 压力状态下的饮食分析
    if (moodData.stressed && moodData.stressed.count > 0) {
      const stressedFoods = moodData.stressed.topFoods
      if (stressedFoods.length > 0) {
        insights.push({
          type: 'stress_eating',
          message: `压力状态下最常食用：${stressedFoods.map(f => f.food).join('、')}`
        })
      }
    }

    return insights
  }

  /**
   * 生成心情饮食建议
   * @param {object} moodData 心情数据
   * @returns {Array} 建议列表
   */
  generateMoodFoodRecommendations(moodData) {
    const recommendations = []

    // 如果压力状态下热量摄入过高
    if (moodData.stressed && moodData.stressed.avgCalories > 600) {
      recommendations.push({
        type: 'mood',
        priority: 'medium',
        title: '管理压力性进食',
        message: '压力状态下热量摄入较高，建议选择低热量的健康零食'
      })
    }

    // 如果情绪低落时饮食不规律
    if (moodData.sad && moodData.sad.count > 0 && moodData.sad.avgCalories < 300) {
      recommendations.push({
        type: 'mood',
        priority: 'medium',
        title: '关注情绪性厌食',
        message: '情绪低落时摄入较少，注意保证基本营养需求'
      })
    }

    return recommendations
  }

  /**
   * 获取心情中文名称
   * @param {string} mood 心情英文
   * @returns {string} 中文名称
   */
  getMoodName(mood) {
    const names = {
      happy: '愉快',
      neutral: '一般',
      sad: '沮丧',
      stressed: '压力大'
    }
    return names[mood] || mood
  }

  /**
   * 计算餐次完整性
   * @param {Array} records 饮食记录
   * @returns {number} 完整性评分
   */
  calculateMealCompleteness(records) {
    const dailyMeals = {}
    
    records.forEach(record => {
      if (!dailyMeals[record.date]) {
        dailyMeals[record.date] = new Set()
      }
      dailyMeals[record.date].add(record.mealType)
    })

    const dates = Object.keys(dailyMeals)
    if (dates.length === 0) return 0

    let totalCompleteness = 0
    dates.forEach(date => {
      const mealTypes = dailyMeals[date]
      const mainMeals = ['breakfast', 'lunch', 'dinner'].filter(meal => mealTypes.has(meal))
      const completeness = (mainMeals.length / 3) * 100
      totalCompleteness += completeness
    })

    return totalCompleteness / dates.length
  }

  /**
   * 计算时间规律性
   * @param {Array} records 饮食记录
   * @returns {number} 时间规律性评分
   */
  calculateTimeRegularity(records) {
    return this.calculateMealTimeConsistency(records)
  }

  /**
   * 识别习惯问题
   * @param {Array} records 饮食记录
   * @returns {Array} 问题列表
   */
  identifyHabitIssues(records) {
    const issues = []
    
    // 检查是否经常跳过早餐
    const breakfastRecords = records.filter(r => r.mealType === 'breakfast')
    const totalDays = this.getRecordedDays(records)
    
    if (breakfastRecords.length / totalDays < 0.5) {
      issues.push({
        type: 'skipped_meals',
        meal: 'breakfast',
        severity: 'medium',
        message: '经常跳过早餐'
      })
    }

    // 检查是否晚餐过晚
    const lateNightRecords = records.filter(record => {
      if (record.mealTime && record.mealType === 'dinner') {
        const [hours] = record.mealTime.split(':').map(Number)
        return hours >= 20 // 晚上8点后
      }
      return false
    })

    if (lateNightRecords.length > records.filter(r => r.mealType === 'dinner').length * 0.3) {
      issues.push({
        type: 'late_eating',
        severity: 'low',
        message: '晚餐时间偏晚'
      })
    }

    return issues
  }

  /**
   * 生成习惯建议
   * @param {Array} issues 习惯问题
   * @returns {Array} 建议列表
   */
  generateHabitRecommendations(issues) {
    return issues.map(issue => ({
      type: 'habit',
      priority: issue.severity === 'high' ? 'high' : issue.severity === 'medium' ? 'medium' : 'low',
      title: this.getIssueTitle(issue.type),
      message: issue.message,
      suggestions: this.getIssueSuggestions(issue.type)
    }))
  }

  /**
   * 获取问题标题
   * @param {string} issueType 问题类型
   * @returns {string} 标题
   */
  getIssueTitle(issueType) {
    const titles = {
      skipped_meals: '避免跳餐',
      late_eating: '调整用餐时间',
      irregular_timing: '保持规律作息'
    }
    return titles[issueType] || '改善饮食习惯'
  }

  /**
   * 获取问题建议
   * @param {string} issueType 问题类型
   * @returns {Array} 建议列表
   */
  getIssueSuggestions(issueType) {
    const suggestions = {
      skipped_meals: [
        '设置用餐提醒',
        '准备简单的早餐选项',
        '前一晚准备好食材'
      ],
      late_eating: [
        '提前安排晚餐时间',
        '选择易消化的食物',
        '避免睡前3小时进食'
      ],
      irregular_timing: [
        '制定固定的用餐时间表',
        '使用手机提醒功能',
        '逐步调整作息时间'
      ]
    }
    return suggestions[issueType] || []
  }

  /**
   * 计算总体一致性
   * @param {object} analysis 时间分析
   * @returns {number} 总体一致性评分
   */
  calculateOverallConsistency(analysis) {
    const consistencyScores = Object.values(analysis)
      .filter(meal => meal.consistency !== undefined)
      .map(meal => meal.consistency)

    if (consistencyScores.length === 0) return 0

    return consistencyScores.reduce((sum, score) => sum + score, 0) / consistencyScores.length
  }

  /**
   * 生成时间建议
   * @param {object} analysis 时间分析
   * @returns {Array} 建议列表
   */
  generateTimingRecommendations(analysis) {
    const recommendations = []

    Object.keys(analysis).forEach(mealType => {
      const meal = analysis[mealType]
      if (meal.consistency < 70) {
        recommendations.push({
          type: 'timing',
          priority: 'low',
          title: `保持${this.getMealTypeName(mealType)}时间规律`,
          message: `建议固定${this.getMealTypeName(mealType)}时间，当前一致性较低`
        })
      }
    })

    return recommendations
  }

  /**
   * 生成食材建议
   * @param {Array} topIngredients 常用食材
   * @returns {Array} 建议列表
   */
  generateIngredientRecommendations(topIngredients) {
    const recommendations = []

    if (topIngredients.length < 10) {
      recommendations.push({
        type: 'variety',
        priority: 'medium',
        title: '增加食材多样性',
        message: `当前常用食材${topIngredients.length}种，建议尝试更多不同的食材`
      })
    }

    // 检查是否过度依赖某种食材
    if (topIngredients.length > 0) {
      const topIngredient = topIngredients[0]
      const totalUsage = topIngredients.reduce((sum, ing) => sum + ing.count, 0)
      const topUsageRate = topIngredient.count / totalUsage

      if (topUsageRate > 0.3) {
        recommendations.push({
          type: 'balance',
          priority: 'low',
          title: '平衡食材使用',
          message: `${topIngredient.name}使用频率较高(${Math.round(topUsageRate * 100)}%)，建议适当减少并尝试其他食材`
        })
      }
    }

    return recommendations
  }

  /**
   * 食材分类
   * @param {Array} ingredients 食材列表
   * @returns {object} 分类结果
   */
  categorizeIngredients(ingredients) {
    // 简化的食材分类逻辑
    const categories = {
      vegetables: [],
      fruits: [],
      grains: [],
      proteins: [],
      dairy: [],
      nuts: [],
      others: []
    }

    // 这里可以根据食材名称进行简单分类
    // 实际应用中可能需要更复杂的分类逻辑
    ingredients.forEach(ingredient => {
      categories.others.push(ingredient)
    })

    return categories
  }

  /**
   * 识别缺失的食物类别
   * @param {object} categories 食物分类
   * @returns {Array} 缺失类别
   */
  identifyMissingCategories(categories) {
    const missing = []
    
    if (categories.vegetables.length === 0) {
      missing.push({
        key: 'vegetables',
        name: '蔬菜',
        suggestion: '建议增加各种颜色的蔬菜，提供丰富的维生素和矿物质'
      })
    }

    if (categories.fruits.length === 0) {
      missing.push({
        key: 'fruits',
        name: '水果',
        suggestion: '建议每天食用新鲜水果，补充维生素C和膳食纤维'
      })
    }

    return missing
  }

  /**
   * 生成规律性建议
   * @param {number} countConsistency 数量一致性
   * @param {number} timeConsistency 时间一致性
   * @returns {Array} 建议列表
   */
  generateRegularityRecommendations(countConsistency, timeConsistency) {
    const recommendations = []

    if (countConsistency < 70) {
      recommendations.push({
        type: 'frequency',
        priority: 'medium',
        title: '保持记录频率',
        message: '建议每天保持相似的记录数量，养成规律的饮食习惯'
      })
    }

    if (timeConsistency < 70) {
      recommendations.push({
        type: 'timing',
        priority: 'medium',
        title: '固定用餐时间',
        message: '建议每天在相近的时间用餐，有助于消化和营养吸收'
      })
    }

    return recommendations
  }

  /**
   * 计算饮食习惯评分
   * @param {object} mealDistribution 餐次分布
   * @param {object} mealTimingAnalysis 用餐时间分析
   * @returns {number} 习惯评分
   */
  calculateHabitScore(mealDistribution, mealTimingAnalysis) {
    let score = 0
    
    // 餐次分布评分 (50%)
    const distribution = mealDistribution.distribution
    const mainMeals = ['breakfast', 'lunch', 'dinner']
    let mealScore = 0
    
    mainMeals.forEach(mealType => {
      if (distribution[mealType] && distribution[mealType].count > 0) {
        mealScore += 33.33 // 每个主餐33.33分
      }
    })
    
    score += mealScore * 0.5

    // 时间规律性评分 (50%)
    const timingScore = mealTimingAnalysis.overallConsistency || 50
    score += timingScore * 0.5

    return Math.round(score)
  }

  /**
   * 从分析结果生成习惯建议
   * @param {object} mealDistribution 餐次分布
   * @param {object} mealTimingAnalysis 用餐时间分析
   * @returns {Array} 建议列表
   */
  generateHabitRecommendationsFromAnalysis(mealDistribution, mealTimingAnalysis) {
    const recommendations = []

    // 基于餐次分布的建议
    if (mealDistribution.recommendations) {
      recommendations.push(...mealDistribution.recommendations)
    }

    // 基于时间分析的建议
    if (mealTimingAnalysis.recommendations) {
      recommendations.push(...mealTimingAnalysis.recommendations)
    }

    return recommendations
  }
}

module.exports = NutritionReportService