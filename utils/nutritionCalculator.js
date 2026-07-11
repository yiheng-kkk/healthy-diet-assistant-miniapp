// utils/nutritionCalculator.js
// 营养计算工具函数

/**
 * 营养计算器
 * 提供各种营养相关的计算功能
 */
class NutritionCalculator {

  /**
   * 计算多个食材的总营养成分
   * @param {Array} ingredients 食材数组 [{ingredient, weight}]
   * @returns {object} 总营养成分
   */
  static calculateTotalNutrition(ingredients) {
    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      return this.getEmptyNutrition()
    }

    const totalNutrition = this.getEmptyNutrition()

    ingredients.forEach(({ ingredient, weight }) => {
      if (!ingredient || !weight || weight <= 0) {
        return
      }

      const itemNutrition = ingredient.calculateNutrition(weight)
      
      // 累加所有营养成分
      Object.keys(itemNutrition).forEach(nutrient => {
        if (typeof itemNutrition[nutrient] === 'number') {
          totalNutrition[nutrient] += itemNutrition[nutrient]
        }
      })
    })

    // 四舍五入到合理精度
    Object.keys(totalNutrition).forEach(nutrient => {
      totalNutrition[nutrient] = Math.round(totalNutrition[nutrient] * 100) / 100
    })

    return totalNutrition
  }

  /**
   * 计算营养成分百分比
   * @param {object} nutrition 营养成分
   * @param {object} targets 目标值
   * @returns {object} 百分比对象
   */
  static calculateNutritionPercentages(nutrition, targets) {
    const percentages = {}

    Object.keys(targets).forEach(nutrient => {
      if (targets[nutrient] > 0 && nutrition[nutrient] !== undefined) {
        percentages[nutrient] = Math.round((nutrition[nutrient] / targets[nutrient]) * 100)
      } else {
        percentages[nutrient] = 0
      }
    })

    return percentages
  }

  /**
   * 计算热量分布
   * @param {object} nutrition 营养成分
   * @returns {object} 热量分布
   */
  static calculateCalorieDistribution(nutrition) {
    const { protein = 0, fat = 0, carbohydrates = 0 } = nutrition

    // 每克营养素的热量
    const proteinCalories = protein * 4
    const fatCalories = fat * 9
    const carbCalories = carbohydrates * 4

    const totalCalories = proteinCalories + fatCalories + carbCalories

    if (totalCalories === 0) {
      return {
        protein: { calories: 0, percentage: 0 },
        fat: { calories: 0, percentage: 0 },
        carbohydrates: { calories: 0, percentage: 0 },
        total: 0
      }
    }

    return {
      protein: {
        calories: Math.round(proteinCalories),
        percentage: Math.round((proteinCalories / totalCalories) * 100)
      },
      fat: {
        calories: Math.round(fatCalories),
        percentage: Math.round((fatCalories / totalCalories) * 100)
      },
      carbohydrates: {
        calories: Math.round(carbCalories),
        percentage: Math.round((carbCalories / totalCalories) * 100)
      },
      total: Math.round(totalCalories)
    }
  }

  /**
   * 计算营养密度评分
   * @param {object} nutrition 营养成分
   * @returns {number} 营养密度评分 (0-100)
   */
  static calculateNutrientDensityScore(nutrition) {
    if (!nutrition.calories || nutrition.calories === 0) {
      return 0
    }

    let score = 0
    const calories = nutrition.calories

    // 蛋白质密度 (每100kcal的蛋白质含量)
    const proteinDensity = (nutrition.protein || 0) / calories * 100
    if (proteinDensity >= 10) score += 20
    else if (proteinDensity >= 5) score += 10
    else if (proteinDensity >= 2) score += 5

    // 纤维密度
    const fiberDensity = (nutrition.fiber || 0) / calories * 100
    if (fiberDensity >= 3) score += 15
    else if (fiberDensity >= 1.5) score += 10
    else if (fiberDensity >= 0.5) score += 5

    // 维生素C密度
    const vitaminCDensity = (nutrition.vitaminC || 0) / calories * 100
    if (vitaminCDensity >= 20) score += 15
    else if (vitaminCDensity >= 10) score += 10
    else if (vitaminCDensity >= 5) score += 5

    // 钙密度
    const calciumDensity = (nutrition.calcium || 0) / calories * 100
    if (calciumDensity >= 50) score += 10
    else if (calciumDensity >= 25) score += 7
    else if (calciumDensity >= 10) score += 3

    // 铁密度
    const ironDensity = (nutrition.iron || 0) / calories * 100
    if (ironDensity >= 2) score += 10
    else if (ironDensity >= 1) score += 7
    else if (ironDensity >= 0.5) score += 3

    // 钾密度
    const potassiumDensity = (nutrition.potassium || 0) / calories * 100
    if (potassiumDensity >= 100) score += 10
    else if (potassiumDensity >= 50) score += 7
    else if (potassiumDensity >= 25) score += 3

    // 负面因子
    const saturatedFatDensity = (nutrition.saturatedFat || 0) / calories * 100
    if (saturatedFatDensity >= 5) score -= 15
    else if (saturatedFatDensity >= 3) score -= 10
    else if (saturatedFatDensity >= 1) score -= 5

    const sodiumDensity = (nutrition.sodium || 0) / calories * 100
    if (sodiumDensity >= 200) score -= 15
    else if (sodiumDensity >= 100) score -= 10
    else if (sodiumDensity >= 50) score -= 5

    const sugarDensity = (nutrition.sugar || 0) / calories * 100
    if (sugarDensity >= 15) score -= 10
    else if (sugarDensity >= 10) score -= 7
    else if (sugarDensity >= 5) score -= 3

    return Math.max(0, Math.min(100, score))
  }

  /**
   * 计算血糖负荷
   * @param {number} carbohydrates 碳水化合物含量(g)
   * @param {number} glycemicIndex 血糖指数
   * @param {number} servingSize 份量大小(g)
   * @returns {number} 血糖负荷
   */
  static calculateGlycemicLoad(carbohydrates, glycemicIndex, servingSize = 100) {
    if (!carbohydrates || !glycemicIndex || carbohydrates <= 0 || glycemicIndex <= 0) {
      return 0
    }

    // 血糖负荷 = (碳水化合物含量 × 血糖指数) / 100
    const glycemicLoad = (carbohydrates * glycemicIndex) / 100
    return Math.round(glycemicLoad * 10) / 10
  }

  /**
   * 评估血糖负荷等级
   * @param {number} glycemicLoad 血糖负荷
   * @returns {object} 血糖负荷等级信息
   */
  static assessGlycemicLoad(glycemicLoad) {
    if (glycemicLoad <= 10) {
      return {
        level: 'low',
        label: '低血糖负荷',
        color: '#1677FF',
        description: '对血糖影响较小'
      }
    } else if (glycemicLoad <= 20) {
      return {
        level: 'medium',
        label: '中等血糖负荷',
        color: '#FF9800',
        description: '对血糖有中等影响'
      }
    } else {
      return {
        level: 'high',
        label: '高血糖负荷',
        color: '#F44336',
        description: '对血糖影响较大'
      }
    }
  }

  /**
   * 计算蛋白质完整性评分
   * @param {object} aminoAcids 氨基酸含量对象
   * @returns {number} 蛋白质完整性评分 (0-100)
   */
  static calculateProteinCompletenessScore(aminoAcids) {
    // 必需氨基酸的推荐摄入量 (mg/g蛋白质)
    const essentialAminoAcids = {
      histidine: 18,
      isoleucine: 25,
      leucine: 55,
      lysine: 51,
      methionine: 25, // 包含胱氨酸
      phenylalanine: 47, // 包含酪氨酸
      threonine: 27,
      tryptophan: 7,
      valine: 32
    }

    let totalScore = 0
    let validAminoAcids = 0

    Object.keys(essentialAminoAcids).forEach(aminoAcid => {
      if (aminoAcids[aminoAcid] !== undefined) {
        const ratio = aminoAcids[aminoAcid] / essentialAminoAcids[aminoAcid]
        totalScore += Math.min(ratio, 1) // 最高得分为1
        validAminoAcids++
      }
    })

    if (validAminoAcids === 0) {
      return 0
    }

    return Math.round((totalScore / validAminoAcids) * 100)
  }

  /**
   * 计算抗氧化能力评分
   * @param {object} nutrition 营养成分
   * @returns {number} 抗氧化能力评分 (0-100)
   */
  static calculateAntioxidantScore(nutrition) {
    let score = 0

    // 维生素C
    const vitaminC = nutrition.vitaminC || 0
    if (vitaminC >= 100) score += 25
    else if (vitaminC >= 50) score += 20
    else if (vitaminC >= 20) score += 15
    else if (vitaminC >= 10) score += 10
    else if (vitaminC >= 5) score += 5

    // 维生素E
    const vitaminE = nutrition.vitaminE || 0
    if (vitaminE >= 10) score += 20
    else if (vitaminE >= 5) score += 15
    else if (vitaminE >= 2) score += 10
    else if (vitaminE >= 1) score += 5

    // 维生素A
    const vitaminA = nutrition.vitaminA || 0
    if (vitaminA >= 500) score += 20
    else if (vitaminA >= 250) score += 15
    else if (vitaminA >= 100) score += 10
    else if (vitaminA >= 50) score += 5

    // 硒
    const selenium = nutrition.selenium || 0
    if (selenium >= 20) score += 15
    else if (selenium >= 10) score += 12
    else if (selenium >= 5) score += 8
    else if (selenium >= 2) score += 4

    // 锌
    const zinc = nutrition.zinc || 0
    if (zinc >= 5) score += 10
    else if (zinc >= 2) score += 7
    else if (zinc >= 1) score += 4

    // 锰
    const manganese = nutrition.manganese || 0
    if (manganese >= 1) score += 10
    else if (manganese >= 0.5) score += 7
    else if (manganese >= 0.2) score += 4

    return Math.min(100, score)
  }

  /**
   * 计算营养均衡度
   * @param {object} nutrition 营养成分
   * @param {object} targets 目标营养素
   * @returns {object} 营养均衡度分析
   */
  static calculateNutritionalBalance(nutrition, targets) {
    const analysis = {
      overallScore: 0,
      macroBalance: {},
      microBalance: {},
      recommendations: []
    }

    // 宏量营养素平衡
    const macros = ['protein', 'fat', 'carbohydrates']
    let macroScore = 0

    macros.forEach(macro => {
      if (targets[macro] && targets[macro] > 0) {
        const percentage = (nutrition[macro] || 0) / targets[macro] * 100
        let score = 0

        if (percentage >= 80 && percentage <= 120) {
          score = 100 // 理想范围
        } else if (percentage >= 60 && percentage <= 140) {
          score = 80 // 可接受范围
        } else if (percentage >= 40 && percentage <= 160) {
          score = 60 // 需要调整
        } else {
          score = 30 // 严重不平衡
        }

        analysis.macroBalance[macro] = {
          current: nutrition[macro] || 0,
          target: targets[macro],
          percentage: Math.round(percentage),
          score: score
        }

        macroScore += score
      }
    })

    analysis.macroBalance.averageScore = Math.round(macroScore / macros.length)

    // 微量营养素平衡
    const micros = ['vitaminC', 'calcium', 'iron', 'potassium']
    let microScore = 0

    micros.forEach(micro => {
      if (targets[micro] && targets[micro] > 0) {
        const percentage = (nutrition[micro] || 0) / targets[micro] * 100
        let score = 0

        if (percentage >= 100) {
          score = 100 // 达到或超过目标
        } else if (percentage >= 75) {
          score = 85 // 接近目标
        } else if (percentage >= 50) {
          score = 70 // 中等水平
        } else if (percentage >= 25) {
          score = 50 // 较低水平
        } else {
          score = 25 // 严重不足
        }

        analysis.microBalance[micro] = {
          current: nutrition[micro] || 0,
          target: targets[micro],
          percentage: Math.round(percentage),
          score: score
        }

        microScore += score
      }
    })

    analysis.microBalance.averageScore = Math.round(microScore / micros.length)

    // 总体评分
    analysis.overallScore = Math.round(
      (analysis.macroBalance.averageScore * 0.6 + analysis.microBalance.averageScore * 0.4)
    )

    // 生成建议
    analysis.recommendations = this.generateNutritionRecommendations(analysis)

    return analysis
  }

  /**
   * 生成营养建议
   * @param {object} analysis 营养分析结果
   * @returns {Array} 建议数组
   */
  static generateNutritionRecommendations(analysis) {
    const recommendations = []

    // 宏量营养素建议
    Object.keys(analysis.macroBalance).forEach(macro => {
      if (macro === 'averageScore') return

      const balance = analysis.macroBalance[macro]
      if (balance.percentage < 80) {
        recommendations.push({
          type: 'increase',
          nutrient: macro,
          message: `建议增加${this.getNutrientName(macro)}的摄入`,
          priority: balance.percentage < 50 ? 'high' : 'medium'
        })
      } else if (balance.percentage > 120) {
        recommendations.push({
          type: 'decrease',
          nutrient: macro,
          message: `建议减少${this.getNutrientName(macro)}的摄入`,
          priority: balance.percentage > 150 ? 'high' : 'medium'
        })
      }
    })

    // 微量营养素建议
    Object.keys(analysis.microBalance).forEach(micro => {
      if (micro === 'averageScore') return

      const balance = analysis.microBalance[micro]
      if (balance.percentage < 75) {
        recommendations.push({
          type: 'increase',
          nutrient: micro,
          message: `建议增加${this.getNutrientName(micro)}的摄入`,
          priority: balance.percentage < 50 ? 'high' : 'medium'
        })
      }
    })

    return recommendations
  }

  /**
   * 获取营养素中文名称
   * @param {string} nutrient 营养素英文名
   * @returns {string} 中文名称
   */
  static getNutrientName(nutrient) {
    const names = {
      protein: '蛋白质',
      fat: '脂肪',
      carbohydrates: '碳水化合物',
      fiber: '膳食纤维',
      vitaminC: '维生素C',
      calcium: '钙',
      iron: '铁',
      potassium: '钾',
      sodium: '钠',
      vitaminA: '维生素A',
      vitaminE: '维生素E'
    }
    return names[nutrient] || nutrient
  }

  /**
   * 获取空的营养成分对象
   * @returns {object} 空营养成分对象
   */
  static getEmptyNutrition() {
    return {
      calories: 0,
      protein: 0,
      fat: 0,
      carbohydrates: 0,
      fiber: 0,
      sugar: 0,
      vitaminA: 0,
      vitaminB1: 0,
      vitaminB2: 0,
      vitaminB6: 0,
      vitaminB12: 0,
      vitaminC: 0,
      vitaminD: 0,
      vitaminE: 0,
      vitaminK: 0,
      folate: 0,
      niacin: 0,
      calcium: 0,
      iron: 0,
      magnesium: 0,
      phosphorus: 0,
      potassium: 0,
      sodium: 0,
      zinc: 0,
      copper: 0,
      manganese: 0,
      selenium: 0,
      saturatedFat: 0,
      monounsaturatedFat: 0,
      polyunsaturatedFat: 0,
      cholesterol: 0
    }
  }

  /**
   * 比较两个营养成分对象
   * @param {object} nutrition1 营养成分1
   * @param {object} nutrition2 营养成分2
   * @returns {object} 比较结果
   */
  static compareNutrition(nutrition1, nutrition2) {
    const comparison = {}

    const allNutrients = new Set([
      ...Object.keys(nutrition1),
      ...Object.keys(nutrition2)
    ])

    allNutrients.forEach(nutrient => {
      const value1 = nutrition1[nutrient] || 0
      const value2 = nutrition2[nutrient] || 0
      const difference = value1 - value2
      const percentageDiff = value2 !== 0 ? (difference / value2) * 100 : 0

      comparison[nutrient] = {
        value1,
        value2,
        difference: Math.round(difference * 100) / 100,
        percentageDiff: Math.round(percentageDiff * 100) / 100,
        winner: value1 > value2 ? 1 : value1 < value2 ? 2 : 0
      }
    })

    return comparison
  }

  /**
   * 格式化营养成分显示
   * @param {object} nutrition 营养成分
   * @returns {object} 格式化后的营养成分
   */
  static formatNutritionDisplay(nutrition) {
    const formatted = {}

    Object.keys(nutrition).forEach(nutrient => {
      const value = nutrition[nutrient] || 0
      const unit = this.getNutrientUnit(nutrient)
      
      formatted[nutrient] = {
        value: this.roundNutrientValue(value, nutrient),
        unit: unit,
        display: `${this.roundNutrientValue(value, nutrient)}${unit}`
      }
    })

    return formatted
  }

  /**
   * 获取营养素单位
   * @param {string} nutrient 营养素名称
   * @returns {string} 单位
   */
  static getNutrientUnit(nutrient) {
    const units = {
      calories: 'kcal',
      protein: 'g',
      fat: 'g',
      carbohydrates: 'g',
      fiber: 'g',
      sugar: 'g',
      vitaminA: 'μg',
      vitaminB1: 'mg',
      vitaminB2: 'mg',
      vitaminB6: 'mg',
      vitaminB12: 'μg',
      vitaminC: 'mg',
      vitaminD: 'μg',
      vitaminE: 'mg',
      vitaminK: 'μg',
      folate: 'μg',
      niacin: 'mg',
      calcium: 'mg',
      iron: 'mg',
      magnesium: 'mg',
      phosphorus: 'mg',
      potassium: 'mg',
      sodium: 'mg',
      zinc: 'mg',
      copper: 'mg',
      manganese: 'mg',
      selenium: 'μg',
      saturatedFat: 'g',
      monounsaturatedFat: 'g',
      polyunsaturatedFat: 'g',
      cholesterol: 'mg'
    }
    return units[nutrient] || ''
  }

  /**
   * 四舍五入营养素数值
   * @param {number} value 数值
   * @param {string} nutrient 营养素名称
   * @returns {number} 四舍五入后的数值
   */
  static roundNutrientValue(value, nutrient) {
    // 根据营养素类型确定精度
    const highPrecisionNutrients = [
      'vitaminB12', 'vitaminD', 'vitaminK', 'folate', 
      'selenium', 'copper', 'manganese'
    ]

    if (highPrecisionNutrients.includes(nutrient)) {
      return Math.round(value * 10) / 10 // 保留1位小数
    } else if (value < 1) {
      return Math.round(value * 100) / 100 // 保留2位小数
    } else {
      return Math.round(value) // 整数
    }
  }
}

module.exports = NutritionCalculator