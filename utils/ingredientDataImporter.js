// utils/ingredientDataImporter.js
// 食材数据导入管理工具

const Ingredient = require('../models/Ingredient')
const IngredientValidator = require('../models/validators/ingredientValidator')

/**
 * 食材数据导入器
 * 提供食材数据的导入、验证和管理功能
 */
class IngredientDataImporter {

  /**
   * 从JSON数据导入食材
   * @param {Array} jsonData JSON格式的食材数据数组
   * @param {object} options 导入选项
   * @returns {Promise<object>} 导入结果
   */
  static async importFromJSON(jsonData, options = {}) {
    const {
      validateOnly = false,
      skipDuplicates = true,
      updateExisting = false,
      batchSize = 50
    } = options

    const results = {
      total: jsonData.length,
      successful: 0,
      failed: 0,
      skipped: 0,
      errors: [],
      warnings: [],
      imported: []
    }

    try {
      // 分批处理数据
      for (let i = 0; i < jsonData.length; i += batchSize) {
        const batch = jsonData.slice(i, i + batchSize)
        const batchResults = await this.processBatch(batch, {
          validateOnly,
          skipDuplicates,
          updateExisting
        })

        // 合并结果
        results.successful += batchResults.successful
        results.failed += batchResults.failed
        results.skipped += batchResults.skipped
        results.errors.push(...batchResults.errors)
        results.warnings.push(...batchResults.warnings)
        results.imported.push(...batchResults.imported)
      }

      return results

    } catch (error) {
      console.error('批量导入失败:', error)
      results.errors.push({
        type: 'BATCH_ERROR',
        message: error.message
      })
      return results
    }
  }

  /**
   * 处理单个批次的数据
   * @param {Array} batch 批次数据
   * @param {object} options 处理选项
   * @returns {Promise<object>} 批次处理结果
   */
  static async processBatch(batch, options) {
    const results = {
      successful: 0,
      failed: 0,
      skipped: 0,
      errors: [],
      warnings: [],
      imported: []
    }

    for (const [index, rawData] of batch.entries()) {
      try {
        const processResult = await this.processIngredientData(rawData, options)
        
        if (processResult.success) {
          results.successful++
          if (processResult.ingredient) {
            results.imported.push(processResult.ingredient)
          }
        } else if (processResult.skipped) {
          results.skipped++
          results.warnings.push({
            index,
            name: rawData.name || '未知',
            message: processResult.message
          })
        } else {
          results.failed++
          results.errors.push({
            index,
            name: rawData.name || '未知',
            message: processResult.message,
            details: processResult.details
          })
        }

      } catch (error) {
        results.failed++
        results.errors.push({
          index,
          name: rawData.name || '未知',
          message: error.message
        })
      }
    }

    return results
  }

  /**
   * 处理单个食材数据
   * @param {object} rawData 原始数据
   * @param {object} options 处理选项
   * @returns {Promise<object>} 处理结果
   */
  static async processIngredientData(rawData, options) {
    const { validateOnly, skipDuplicates, updateExisting } = options

    try {
      // 数据清理和标准化
      const cleanedData = this.cleanIngredientData(rawData)

      // 数据验证
      const validation = IngredientValidator.validateIngredientData(cleanedData)
      if (!validation.isValid) {
        return {
          success: false,
          message: `数据验证失败: ${validation.errors.join(', ')}`,
          details: validation.errors
        }
      }

      // 如果只是验证模式，返回成功
      if (validateOnly) {
        return {
          success: true,
          message: '数据验证通过'
        }
      }

      // 检查重复
      // 注意：这里需要实际的数据库查询，暂时模拟
      const existingIngredient = null // await repository.findByName(cleanedData.name)

      if (existingIngredient) {
        if (skipDuplicates) {
          return {
            success: false,
            skipped: true,
            message: '食材已存在，跳过导入'
          }
        } else if (updateExisting) {
          // 更新现有食材
          const updatedIngredient = this.mergeIngredientData(existingIngredient, cleanedData)
          return {
            success: true,
            ingredient: updatedIngredient,
            message: '食材已更新'
          }
        } else {
          return {
            success: false,
            message: '食材已存在'
          }
        }
      }

      // 创建新食材
      const ingredient = new Ingredient(cleanedData)
      return {
        success: true,
        ingredient: ingredient,
        message: '食材创建成功'
      }

    } catch (error) {
      return {
        success: false,
        message: error.message
      }
    }
  }

  /**
   * 清理和标准化食材数据
   * @param {object} rawData 原始数据
   * @returns {object} 清理后的数据
   */
  static cleanIngredientData(rawData) {
    const cleaned = {}

    // 基本信息清理
    cleaned.name = this.cleanString(rawData.name)
    cleaned.nameEn = this.cleanString(rawData.nameEn || rawData.name_en)
    cleaned.category = this.standardizeCategory(rawData.category)
    cleaned.subcategory = this.cleanString(rawData.subcategory)
    cleaned.description = this.cleanString(rawData.description)

    // 别名处理
    if (rawData.aliases) {
      cleaned.aliases = Array.isArray(rawData.aliases) 
        ? rawData.aliases.map(alias => this.cleanString(alias)).filter(Boolean)
        : [this.cleanString(rawData.aliases)].filter(Boolean)
    }

    // 营养成分清理
    cleaned.nutrition = this.cleanNutritionData(rawData.nutrition || rawData)

    // 健康益处清理
    if (rawData.healthBenefits || rawData.health_benefits) {
      const benefits = rawData.healthBenefits || rawData.health_benefits
      cleaned.healthBenefits = Array.isArray(benefits)
        ? benefits.map(benefit => this.cleanString(benefit)).filter(Boolean)
        : [this.cleanString(benefits)].filter(Boolean)
    }

    // 过敏原标准化
    if (rawData.allergens) {
      cleaned.allergens = this.standardizeAllergens(rawData.allergens)
    }

    // 饮食标签标准化
    if (rawData.dietaryTags || rawData.dietary_tags) {
      const tags = rawData.dietaryTags || rawData.dietary_tags
      cleaned.dietaryTags = this.standardizeDietaryTags(tags)
    }

    // 血糖指数处理
    if (rawData.glycemicIndex || rawData.glycemic_index) {
      cleaned.glycemicIndex = this.parseNumber(rawData.glycemicIndex || rawData.glycemic_index)
    }

    // 常见份量处理
    if (rawData.commonPortions || rawData.common_portions) {
      cleaned.commonPortions = this.cleanPortionsData(rawData.commonPortions || rawData.common_portions)
    }

    // 季节性处理
    if (rawData.seasonality) {
      cleaned.seasonality = this.cleanSeasonalityData(rawData.seasonality)
    }

    // 其他字段
    cleaned.imageUrl = this.cleanString(rawData.imageUrl || rawData.image_url)
    cleaned.source = this.cleanString(rawData.source || 'imported')
    cleaned.verified = Boolean(rawData.verified)

    return cleaned
  }

  /**
   * 清理字符串数据
   * @param {string} str 原始字符串
   * @returns {string} 清理后的字符串
   */
  static cleanString(str) {
    if (!str || typeof str !== 'string') return ''
    return str.trim().replace(/\s+/g, ' ')
  }

  /**
   * 标准化分类
   * @param {string} category 原始分类
   * @returns {string} 标准化分类
   */
  static standardizeCategory(category) {
    if (!category) return 'other'

    const categoryMap = {
      '谷物': 'grains',
      '蔬菜': 'vegetables',
      '水果': 'fruits',
      '肉类': 'meat',
      '海鲜': 'seafood',
      '乳制品': 'dairy',
      '蛋类': 'eggs',
      '坚果': 'nuts',
      '豆类': 'legumes',
      '油脂': 'oils',
      '饮品': 'beverages',
      '香草': 'herbs',
      '香料': 'spices',
      '调料': 'condiments',
      'grain': 'grains',
      'vegetable': 'vegetables',
      'fruit': 'fruits',
      'meat': 'meat',
      'seafood': 'seafood',
      'dairy': 'dairy',
      'egg': 'eggs',
      'nut': 'nuts',
      'legume': 'legumes',
      'oil': 'oils',
      'beverage': 'beverages',
      'herb': 'herbs',
      'spice': 'spices',
      'condiment': 'condiments'
    }

    const normalized = category.toLowerCase().trim()
    return categoryMap[normalized] || 'other'
  }

  /**
   * 清理营养成分数据
   * @param {object} nutritionData 原始营养数据
   * @returns {object} 清理后的营养数据
   */
  static cleanNutritionData(nutritionData) {
    if (!nutritionData || typeof nutritionData !== 'object') {
      return {}
    }

    const nutrition = {}
    const nutritionFields = [
      'calories', 'protein', 'fat', 'carbohydrates', 'fiber', 'sugar',
      'vitaminA', 'vitaminB1', 'vitaminB2', 'vitaminB6', 'vitaminB12',
      'vitaminC', 'vitaminD', 'vitaminE', 'vitaminK', 'folate', 'niacin',
      'calcium', 'iron', 'magnesium', 'phosphorus', 'potassium', 'sodium',
      'zinc', 'copper', 'manganese', 'selenium', 'saturatedFat',
      'monounsaturatedFat', 'polyunsaturatedFat', 'cholesterol'
    ]

    nutritionFields.forEach(field => {
      // 尝试多种可能的字段名
      const possibleNames = [
        field,
        field.toLowerCase(),
        field.replace(/([A-Z])/g, '_$1').toLowerCase(),
        field.replace(/([A-Z])/g, '-$1').toLowerCase()
      ]

      for (const name of possibleNames) {
        if (nutritionData[name] !== undefined) {
          nutrition[field] = this.parseNumber(nutritionData[name])
          break
        }
      }

      // 如果没有找到，设为0
      if (nutrition[field] === undefined) {
        nutrition[field] = 0
      }
    })

    return nutrition
  }

  /**
   * 解析数字
   * @param {any} value 原始值
   * @returns {number} 解析后的数字
   */
  static parseNumber(value) {
    if (typeof value === 'number') return Math.max(0, value)
    if (typeof value === 'string') {
      const parsed = parseFloat(value.replace(/[^\d.-]/g, ''))
      return isNaN(parsed) ? 0 : Math.max(0, parsed)
    }
    return 0
  }

  /**
   * 标准化过敏原
   * @param {Array|string} allergens 原始过敏原数据
   * @returns {Array} 标准化过敏原数组
   */
  static standardizeAllergens(allergens) {
    if (!allergens) return []

    const allergenArray = Array.isArray(allergens) ? allergens : [allergens]
    const allergenMap = {
      '麸质': 'gluten',
      '乳制品': 'dairy',
      '鸡蛋': 'eggs',
      '坚果': 'nuts',
      '花生': 'peanuts',
      '大豆': 'soy',
      '鱼类': 'fish',
      '贝类': 'shellfish',
      '芝麻': 'sesame',
      '亚硫酸盐': 'sulfites'
    }

    return allergenArray
      .map(allergen => {
        const cleaned = this.cleanString(allergen).toLowerCase()
        return allergenMap[cleaned] || cleaned
      })
      .filter(allergen => allergen && allergen.length > 0)
  }

  /**
   * 标准化饮食标签
   * @param {Array|string} tags 原始标签数据
   * @returns {Array} 标准化标签数组
   */
  static standardizeDietaryTags(tags) {
    if (!tags) return []

    const tagArray = Array.isArray(tags) ? tags : [tags]
    const tagMap = {
      '素食': 'vegetarian',
      '纯素': 'vegan',
      '无麸质': 'gluten_free',
      '无乳制品': 'dairy_free',
      '无坚果': 'nut_free',
      '低钠': 'low_sodium',
      '低糖': 'low_sugar',
      '高蛋白': 'high_protein',
      '高纤维': 'high_fiber',
      '有机': 'organic'
    }

    return tagArray
      .map(tag => {
        const cleaned = this.cleanString(tag).toLowerCase()
        return tagMap[cleaned] || cleaned
      })
      .filter(tag => tag && tag.length > 0)
  }

  /**
   * 清理份量数据
   * @param {Array} portions 原始份量数据
   * @returns {Array} 清理后的份量数据
   */
  static cleanPortionsData(portions) {
    if (!Array.isArray(portions)) return []

    return portions
      .map(portion => {
        if (!portion || typeof portion !== 'object') return null

        return {
          name: this.cleanString(portion.name),
          weight: this.parseNumber(portion.weight)
        }
      })
      .filter(portion => portion && portion.name && portion.weight > 0)
  }

  /**
   * 清理季节性数据
   * @param {Array|string} seasonality 原始季节性数据
   * @returns {Array} 清理后的季节性数组
   */
  static cleanSeasonalityData(seasonality) {
    if (!seasonality) return []

    let months = []
    if (Array.isArray(seasonality)) {
      months = seasonality
    } else if (typeof seasonality === 'string') {
      // 解析字符串格式，如 "1,2,3" 或 "1-3,6-8"
      months = this.parseSeasonalityString(seasonality)
    }

    return months
      .map(month => parseInt(month))
      .filter(month => Number.isInteger(month) && month >= 1 && month <= 12)
  }

  /**
   * 解析季节性字符串
   * @param {string} str 季节性字符串
   * @returns {Array} 月份数组
   */
  static parseSeasonalityString(str) {
    const months = []
    const parts = str.split(',')

    parts.forEach(part => {
      part = part.trim()
      if (part.includes('-')) {
        const [start, end] = part.split('-').map(n => parseInt(n.trim()))
        if (start && end && start <= end) {
          for (let i = start; i <= end; i++) {
            months.push(i)
          }
        }
      } else {
        const month = parseInt(part)
        if (month) {
          months.push(month)
        }
      }
    })

    return months
  }

  /**
   * 合并食材数据（用于更新现有食材）
   * @param {Ingredient} existingIngredient 现有食材
   * @param {object} newData 新数据
   * @returns {Ingredient} 合并后的食材
   */
  static mergeIngredientData(existingIngredient, newData) {
    // 创建现有食材的副本
    const merged = new Ingredient(existingIngredient.toDocument())

    // 合并营养数据
    if (newData.nutrition) {
      Object.keys(newData.nutrition).forEach(nutrient => {
        if (newData.nutrition[nutrient] > 0) {
          merged.nutrition[nutrient] = newData.nutrition[nutrient]
        }
      })
    }

    // 合并其他字段
    const fieldsToMerge = [
      'nameEn', 'description', 'imageUrl', 'healthBenefits',
      'allergens', 'dietaryTags', 'glycemicIndex', 'commonPortions',
      'seasonality', 'preparationMethods', 'storageInstructions'
    ]

    fieldsToMerge.forEach(field => {
      if (newData[field] !== undefined) {
        if (Array.isArray(newData[field])) {
          // 数组字段：合并并去重
          const existing = merged[field] || []
          merged[field] = [...new Set([...existing, ...newData[field]])]
        } else {
          // 非数组字段：直接替换
          merged[field] = newData[field]
        }
      }
    })

    merged.updatedAt = new Date()
    merged.version += 1

    return merged
  }

  /**
   * 验证导入数据的完整性
   * @param {Array} data 导入数据
   * @returns {object} 验证结果
   */
  static validateImportData(data) {
    const results = {
      isValid: true,
      totalRecords: data.length,
      validRecords: 0,
      invalidRecords: 0,
      errors: [],
      warnings: []
    }

    if (!Array.isArray(data)) {
      results.isValid = false
      results.errors.push('导入数据必须是数组格式')
      return results
    }

    if (data.length === 0) {
      results.isValid = false
      results.errors.push('导入数据不能为空')
      return results
    }

    // 验证每条记录
    data.forEach((record, index) => {
      const validation = this.validateSingleRecord(record, index)
      
      if (validation.isValid) {
        results.validRecords++
      } else {
        results.invalidRecords++
        results.errors.push(...validation.errors)
      }

      results.warnings.push(...validation.warnings)
    })

    results.isValid = results.invalidRecords === 0

    return results
  }

  /**
   * 验证单条记录
   * @param {object} record 记录数据
   * @param {number} index 记录索引
   * @returns {object} 验证结果
   */
  static validateSingleRecord(record, index) {
    const result = {
      isValid: true,
      errors: [],
      warnings: []
    }

    // 检查必需字段
    if (!record.name || typeof record.name !== 'string' || record.name.trim().length === 0) {
      result.isValid = false
      result.errors.push(`记录 ${index + 1}: 缺少有效的食材名称`)
    }

    if (!record.category) {
      result.warnings.push(`记录 ${index + 1}: 缺少食材分类，将设为"其他"`)
    }

    // 检查营养数据
    if (record.nutrition) {
      if (typeof record.nutrition !== 'object') {
        result.isValid = false
        result.errors.push(`记录 ${index + 1}: 营养数据格式错误`)
      } else {
        // 检查基本营养素
        const basicNutrients = ['calories', 'protein', 'fat', 'carbohydrates']
        const missingNutrients = basicNutrients.filter(nutrient => 
          record.nutrition[nutrient] === undefined || record.nutrition[nutrient] === null
        )

        if (missingNutrients.length > 0) {
          result.warnings.push(`记录 ${index + 1}: 缺少基本营养素: ${missingNutrients.join(', ')}`)
        }
      }
    } else {
      result.warnings.push(`记录 ${index + 1}: 缺少营养数据`)
    }

    return result
  }

  /**
   * 生成导入报告
   * @param {object} results 导入结果
   * @returns {string} 报告文本
   */
  static generateImportReport(results) {
    const report = []
    
    report.push('=== 食材数据导入报告 ===')
    report.push(`导入时间: ${new Date().toLocaleString()}`)
    report.push(`总记录数: ${results.total}`)
    report.push(`成功导入: ${results.successful}`)
    report.push(`导入失败: ${results.failed}`)
    report.push(`跳过记录: ${results.skipped}`)
    report.push('')

    if (results.errors.length > 0) {
      report.push('=== 错误详情 ===')
      results.errors.forEach((error, index) => {
        report.push(`${index + 1}. ${error.name}: ${error.message}`)
      })
      report.push('')
    }

    if (results.warnings.length > 0) {
      report.push('=== 警告信息 ===')
      results.warnings.forEach((warning, index) => {
        report.push(`${index + 1}. ${warning.name}: ${warning.message}`)
      })
      report.push('')
    }

    if (results.imported.length > 0) {
      report.push('=== 成功导入的食材 ===')
      results.imported.forEach((ingredient, index) => {
        report.push(`${index + 1}. ${ingredient.name} (${ingredient.category})`)
      })
    }

    return report.join('\n')
  }
}

module.exports = IngredientDataImporter