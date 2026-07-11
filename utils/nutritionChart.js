// utils/nutritionChart.js
// 营养成分图表工具

/**
 * 营养图表工具类
 * 用于生成营养成分的可视化数据
 */
class NutritionChart {
  
  /**
   * 生成营养成分饼图数据
   * @param {object} nutrition 营养成分数据
   * @returns {object} 图表配置
   */
  static generatePieChart(nutrition) {
    const macronutrients = [
      { name: '蛋白质', value: nutrition.protein, color: '#FF6B6B' },
      { name: '脂肪', value: nutrition.fat, color: '#4ECDC4' },
      { name: '碳水化合物', value: nutrition.carbohydrates, color: '#45B7D1' },
      { name: '其他', value: Math.max(0, 100 - nutrition.protein - nutrition.fat - nutrition.carbohydrates), color: '#E0E0E0' }
    ].filter(item => item.value > 0)

    return {
      type: 'pie',
      data: macronutrients,
      options: {
        title: '宏量营养素分布',
        showLegend: true,
        showLabels: true,
        centerText: `${nutrition.calories} 千卡`
      }
    }
  }

  /**
   * 生成营养密度雷达图数据
   * @param {object} nutrition 营养成分数据
   * @returns {object} 图表配置
   */
  static generateRadarChart(nutrition) {
    const nutrients = [
      { name: '蛋白质', value: this.getNutrientScore(nutrition.protein, 'protein'), max: 100 },
      { name: '维生素A', value: this.getNutrientScore(nutrition.vitaminA, 'vitaminA'), max: 100 },
      { name: '维生素C', value: this.getNutrientScore(nutrition.vitaminC, 'vitaminC'), max: 100 },
      { name: '钙', value: this.getNutrientScore(nutrition.calcium, 'calcium'), max: 100 },
      { name: '铁', value: this.getNutrientScore(nutrition.iron, 'iron'), max: 100 },
      { name: '膳食纤维', value: this.getNutrientScore(nutrition.fiber, 'fiber'), max: 100 }
    ]

    return {
      type: 'radar',
      data: nutrients,
      options: {
        title: '营养密度分析',
        showGrid: true,
        gridColor: '#E0E0E0',
        fillColor: 'rgba(76, 175, 80, 0.2)',
        strokeColor: '#1677FF'
      }
    }
  }

  /**
   * 生成营养素柱状图数据
   * @param {object} nutrition 营养成分数据
   * @returns {object} 图表配置
   */
  static generateBarChart(nutrition) {
    const vitamins = [
      { name: '维生素A', value: nutrition.vitaminA, unit: 'μg', color: '#FFEAA7' },
      { name: '维生素C', value: nutrition.vitaminC, unit: 'mg', color: '#DDA0DD' },
      { name: '维生素D', value: nutrition.vitaminD, unit: 'μg', color: '#98D8C8' },
      { name: '维生素E', value: nutrition.vitaminE, unit: 'mg', color: '#F7DC6F' }
    ].filter(item => item.value > 0)

    const minerals = [
      { name: '钙', value: nutrition.calcium, unit: 'mg', color: '#AED6F1' },
      { name: '铁', value: nutrition.iron, unit: 'mg', color: '#F1948A' },
      { name: '锌', value: nutrition.zinc, unit: 'mg', color: '#D7BDE2' },
      { name: '钾', value: nutrition.potassium, unit: 'mg', color: '#A9DFBF' }
    ].filter(item => item.value > 0)

    return {
      vitamins: {
        type: 'bar',
        data: vitamins,
        options: {
          title: '维生素含量',
          showValues: true,
          orientation: 'horizontal'
        }
      },
      minerals: {
        type: 'bar',
        data: minerals,
        options: {
          title: '矿物质含量',
          showValues: true,
          orientation: 'horizontal'
        }
      }
    }
  }

  /**
   * 生成营养进度条数据
   * @param {object} nutrition 营养成分数据
   * @returns {Array} 进度条数据
   */
  static generateProgressBars(nutrition) {
    const dailyValues = {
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
      magnesium: 400,
      zinc: 11
    }

    const nutritionIcons = {
      protein: '🥩',
      fat: '🥑',
      carbohydrates: '🍞',
      fiber: '🌾',
      vitaminA: '🥕',
      vitaminC: '🍊',
      vitaminD: '☀️',
      calcium: '🥛',
      iron: '🥬',
      potassium: '🍌',
      magnesium: '🥜',
      zinc: '🦪'
    }

    return Object.keys(dailyValues).map(nutrient => {
      const value = nutrition[nutrient] || 0
      const dv = dailyValues[nutrient]
      const percentage = Math.min((value / dv) * 100, 100)
      
      return {
        name: this.getNutrientDisplayName(nutrient),
        value: this.formatNutrientValue(value),
        percentage: Math.round(percentage),
        unit: this.getNutrientUnit(nutrient),
        color: this.getNutrientColor(nutrient),
        icon: nutritionIcons[nutrient] || '🔸',
        dailyValue: dv,
        isHigh: percentage > 20,
        isExcellent: percentage > 50,
        category: this.getNutrientCategory(nutrient)
      }
    }).filter(item => item.value > 0).sort((a, b) => b.percentage - a.percentage)
  }

  /**
   * 格式化营养素数值
   * @param {number} value 营养素值
   * @returns {number} 格式化后的值
   */
  static formatNutrientValue(value) {
    if (value === 0) return 0
    if (value < 0.1) return 0.1
    if (value < 1) return Math.round(value * 10) / 10
    return Math.round(value * 10) / 10
  }

  /**
   * 获取营养素分类
   * @param {string} nutrient 营养素键名
   * @returns {string} 分类
   */
  static getNutrientCategory(nutrient) {
    const categories = {
      protein: 'macronutrient',
      fat: 'macronutrient',
      carbohydrates: 'macronutrient',
      fiber: 'macronutrient',
      vitaminA: 'vitamin',
      vitaminC: 'vitamin',
      vitaminD: 'vitamin',
      calcium: 'mineral',
      iron: 'mineral',
      potassium: 'mineral',
      magnesium: 'mineral',
      zinc: 'mineral'
    }
    return categories[nutrient] || 'other'
  }

  /**
   * 获取营养素评分
   * @param {number} value 营养素值
   * @param {string} nutrient 营养素名称
   * @returns {number} 评分 (0-100)
   */
  static getNutrientScore(value, nutrient) {
    const excellentValues = {
      protein: 20,
      vitaminA: 500,
      vitaminC: 50,
      calcium: 200,
      iron: 5,
      fiber: 10
    }

    const excellent = excellentValues[nutrient] || 100
    return Math.min((value / excellent) * 100, 100)
  }

  /**
   * 获取营养素显示名称
   * @param {string} nutrient 营养素键名
   * @returns {string} 显示名称
   */
  static getNutrientDisplayName(nutrient) {
    const names = {
      protein: '蛋白质',
      fat: '脂肪',
      carbohydrates: '碳水化合物',
      fiber: '膳食纤维',
      vitaminA: '维生素A',
      vitaminC: '维生素C',
      calcium: '钙',
      iron: '铁',
      potassium: '钾'
    }
    return names[nutrient] || nutrient
  }

  /**
   * 获取营养素单位
   * @param {string} nutrient 营养素键名
   * @returns {string} 单位
   */
  static getNutrientUnit(nutrient) {
    const units = {
      protein: 'g',
      fat: 'g',
      carbohydrates: 'g',
      fiber: 'g',
      vitaminA: 'μg',
      vitaminC: 'mg',
      calcium: 'mg',
      iron: 'mg',
      potassium: 'mg'
    }
    return units[nutrient] || ''
  }

  /**
   * 获取营养素颜色
   * @param {string} nutrient 营养素键名
   * @returns {string} 颜色值
   */
  static getNutrientColor(nutrient) {
    const colors = {
      protein: '#FF6B6B',
      fat: '#4ECDC4',
      carbohydrates: '#45B7D1',
      fiber: '#96CEB4',
      vitaminA: '#FFEAA7',
      vitaminC: '#DDA0DD',
      calcium: '#AED6F1',
      iron: '#F1948A',
      potassium: '#A9DFBF'
    }
    return colors[nutrient] || '#E0E0E0'
  }

  /**
   * 生成营养比较数据
   * @param {Array} ingredients 食材列表
   * @param {string} nutrient 比较的营养素
   * @returns {object} 比较图表数据
   */
  static generateComparisonChart(ingredients, nutrient) {
    const data = ingredients.map(ingredient => ({
      name: ingredient.name,
      value: ingredient.nutrition[nutrient] || 0,
      color: this.getNutrientColor(nutrient)
    })).sort((a, b) => b.value - a.value)

    return {
      type: 'comparison',
      data: data,
      options: {
        title: `${this.getNutrientDisplayName(nutrient)}含量比较`,
        unit: this.getNutrientUnit(nutrient),
        showValues: true
      }
    }
  }

  /**
   * 生成营养趋势数据
   * @param {Array} records 营养记录数组
   * @param {string} nutrient 营养素名称
   * @returns {object} 趋势图表数据
   */
  static generateTrendChart(records, nutrient) {
    const data = records.map(record => ({
      date: record.date,
      value: record.nutrition[nutrient] || 0
    }))

    return {
      type: 'line',
      data: data,
      options: {
        title: `${this.getNutrientDisplayName(nutrient)}摄入趋势`,
        unit: this.getNutrientUnit(nutrient),
        showGrid: true,
        smooth: true,
        color: this.getNutrientColor(nutrient)
      }
    }
  }

  /**
   * 计算营养均衡度
   * @param {object} nutrition 营养成分数据
   * @returns {object} 均衡度分析
   */
  static calculateNutritionalBalance(nutrition) {
    const scores = {
      macronutrients: this.calculateMacronutrientBalance(nutrition),
      vitamins: this.calculateVitaminBalance(nutrition),
      minerals: this.calculateMineralBalance(nutrition)
    }

    const overallScore = (scores.macronutrients + scores.vitamins + scores.minerals) / 3

    return {
      overall: Math.round(overallScore),
      breakdown: scores,
      grade: this.getBalanceGrade(overallScore),
      recommendations: this.getBalanceRecommendations(scores)
    }
  }

  /**
   * 计算宏量营养素平衡度
   * @param {object} nutrition 营养成分数据
   * @returns {number} 平衡度评分
   */
  static calculateMacronutrientBalance(nutrition) {
    const total = nutrition.protein + nutrition.fat + nutrition.carbohydrates
    if (total === 0) return 0

    const proteinRatio = nutrition.protein / total
    const fatRatio = nutrition.fat / total
    const carbRatio = nutrition.carbohydrates / total

    // 理想比例：蛋白质 15-25%，脂肪 20-35%，碳水化合物 45-65%
    const proteinScore = this.getRatioScore(proteinRatio, 0.15, 0.25)
    const fatScore = this.getRatioScore(fatRatio, 0.20, 0.35)
    const carbScore = this.getRatioScore(carbRatio, 0.45, 0.65)

    return (proteinScore + fatScore + carbScore) / 3
  }

  /**
   * 计算维生素平衡度
   * @param {object} nutrition 营养成分数据
   * @returns {number} 平衡度评分
   */
  static calculateVitaminBalance(nutrition) {
    const vitamins = ['vitaminA', 'vitaminC', 'vitaminD', 'vitaminE']
    const scores = vitamins.map(vitamin => {
      const value = nutrition[vitamin] || 0
      return this.getNutrientScore(value, vitamin)
    })

    return scores.reduce((sum, score) => sum + score, 0) / scores.length
  }

  /**
   * 计算矿物质平衡度
   * @param {object} nutrition 营养成分数据
   * @returns {number} 平衡度评分
   */
  static calculateMineralBalance(nutrition) {
    const minerals = ['calcium', 'iron', 'potassium', 'zinc']
    const scores = minerals.map(mineral => {
      const value = nutrition[mineral] || 0
      return this.getNutrientScore(value, mineral)
    })

    return scores.reduce((sum, score) => sum + score, 0) / scores.length
  }

  /**
   * 获取比例评分
   * @param {number} ratio 实际比例
   * @param {number} min 最小理想比例
   * @param {number} max 最大理想比例
   * @returns {number} 评分
   */
  static getRatioScore(ratio, min, max) {
    if (ratio >= min && ratio <= max) return 100
    if (ratio < min) return Math.max(0, (ratio / min) * 100)
    return Math.max(0, 100 - ((ratio - max) / max) * 100)
  }

  /**
   * 获取平衡度等级
   * @param {number} score 评分
   * @returns {string} 等级
   */
  static getBalanceGrade(score) {
    if (score >= 90) return 'A+'
    if (score >= 80) return 'A'
    if (score >= 70) return 'B'
    if (score >= 60) return 'C'
    return 'D'
  }

  /**
   * 获取平衡度建议
   * @param {object} scores 各项评分
   * @returns {Array} 建议列表
   */
  static getBalanceRecommendations(scores) {
    const recommendations = []

    if (scores.macronutrients < 70) {
      recommendations.push('建议调整宏量营养素比例，增加蛋白质或减少碳水化合物')
    }

    if (scores.vitamins < 70) {
      recommendations.push('建议增加富含维生素的食物，如新鲜蔬果')
    }

    if (scores.minerals < 70) {
      recommendations.push('建议增加富含矿物质的食物，如坚果、豆类')
    }

    if (recommendations.length === 0) {
      recommendations.push('营养搭配良好，继续保持')
    }

    return recommendations
  }
}

module.exports = NutritionChart