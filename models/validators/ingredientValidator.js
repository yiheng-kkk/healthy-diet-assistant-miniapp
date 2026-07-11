// models/validators/ingredientValidator.js
// 食材数据验证器

/**
 * 食材数据验证器
 * 提供食材数据的验证功能
 */
class IngredientValidator {
  
  /**
   * 验证食材名称
   * @param {string} name 食材名称
   * @returns {object} 验证结果
   */
  static validateName(name) {
    if (!name || typeof name !== 'string') {
      return { isValid: false, message: '食材名称不能为空' }
    }
    
    if (name.trim().length === 0) {
      return { isValid: false, message: '食材名称不能为空' }
    }
    
    if (name.length > 100) {
      return { isValid: false, message: '食材名称不能超过100个字符' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证食材分类
   * @param {string} category 食材分类
   * @returns {object} 验证结果
   */
  static validateCategory(category) {
    if (!category || typeof category !== 'string') {
      return { isValid: false, message: '食材分类不能为空' }
    }
    
    const validCategories = [
      'grains', 'vegetables', 'fruits', 'meat', 'seafood', 
      'dairy', 'eggs', 'nuts', 'legumes', 'oils', 
      'beverages', 'herbs', 'spices', 'condiments', 'other'
    ]
    
    if (!validCategories.includes(category)) {
      return { isValid: false, message: '无效的食材分类' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证别名数组
   * @param {Array} aliases 别名数组
   * @returns {object} 验证结果
   */
  static validateAliases(aliases) {
    if (!Array.isArray(aliases)) {
      return { isValid: false, message: '别名应为数组格式' }
    }
    
    for (const alias of aliases) {
      if (typeof alias !== 'string' || alias.trim().length === 0) {
        return { isValid: false, message: '别名不能为空字符串' }
      }
      
      if (alias.length > 50) {
        return { isValid: false, message: '单个别名不能超过50个字符' }
      }
    }
    
    if (aliases.length > 20) {
      return { isValid: false, message: '别名数量不能超过20个' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证营养成分数据
   * @param {object} nutrition 营养成分对象
   * @returns {object} 验证结果
   */
  static validateNutrition(nutrition) {
    if (!nutrition || typeof nutrition !== 'object') {
      return { isValid: false, message: '营养成分数据应为对象格式' }
    }

    // 必需的营养成分
    const requiredNutrients = ['calories', 'protein', 'fat', 'carbohydrates']
    
    for (const nutrient of requiredNutrients) {
      if (nutrition[nutrient] === undefined || nutrition[nutrient] === null) {
        return { isValid: false, message: `缺少必需的营养成分: ${nutrient}` }
      }
      
      if (typeof nutrition[nutrient] !== 'number' || nutrition[nutrient] < 0) {
        return { isValid: false, message: `${nutrient}应为非负数` }
      }
    }

    // 验证数值范围
    const ranges = {
      calories: { min: 0, max: 1000 },
      protein: { min: 0, max: 100 },
      fat: { min: 0, max: 100 },
      carbohydrates: { min: 0, max: 100 },
      fiber: { min: 0, max: 50 },
      sugar: { min: 0, max: 100 },
      sodium: { min: 0, max: 10000 },
      calcium: { min: 0, max: 2000 },
      iron: { min: 0, max: 100 },
      vitaminC: { min: 0, max: 1000 }
    }

    for (const [nutrient, range] of Object.entries(ranges)) {
      if (nutrition[nutrient] !== undefined) {
        if (typeof nutrition[nutrient] !== 'number') {
          return { isValid: false, message: `${nutrient}应为数字` }
        }
        
        if (nutrition[nutrient] < range.min || nutrition[nutrient] > range.max) {
          return { isValid: false, message: `${nutrient}应在${range.min}-${range.max}之间` }
        }
      }
    }

    // 验证营养成分逻辑关系
    const totalMacros = (nutrition.protein || 0) + (nutrition.fat || 0) + (nutrition.carbohydrates || 0)
    if (totalMacros > 100) {
      return { isValid: false, message: '蛋白质、脂肪、碳水化合物总和不能超过100g' }
    }

    // 验证纤维不能超过碳水化合物
    if (nutrition.fiber && nutrition.carbohydrates && nutrition.fiber > nutrition.carbohydrates) {
      return { isValid: false, message: '膳食纤维不能超过碳水化合物含量' }
    }

    // 验证糖不能超过碳水化合物
    if (nutrition.sugar && nutrition.carbohydrates && nutrition.sugar > nutrition.carbohydrates) {
      return { isValid: false, message: '糖含量不能超过碳水化合物含量' }
    }

    return { isValid: true }
  }

  /**
   * 验证健康益处数组
   * @param {Array} healthBenefits 健康益处数组
   * @returns {object} 验证结果
   */
  static validateHealthBenefits(healthBenefits) {
    if (!Array.isArray(healthBenefits)) {
      return { isValid: false, message: '健康益处应为数组格式' }
    }
    
    for (const benefit of healthBenefits) {
      if (typeof benefit !== 'string' || benefit.trim().length === 0) {
        return { isValid: false, message: '健康益处不能为空字符串' }
      }
      
      if (benefit.length > 200) {
        return { isValid: false, message: '单个健康益处不能超过200个字符' }
      }
    }
    
    if (healthBenefits.length > 50) {
      return { isValid: false, message: '健康益处数量不能超过50个' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证过敏原数组
   * @param {Array} allergens 过敏原数组
   * @returns {object} 验证结果
   */
  static validateAllergens(allergens) {
    if (!Array.isArray(allergens)) {
      return { isValid: false, message: '过敏原应为数组格式' }
    }
    
    const validAllergens = [
      'gluten', 'dairy', 'eggs', 'nuts', 'tree_nuts', 'peanuts',
      'soy', 'fish', 'shellfish', 'sesame', 'sulfites'
    ]
    
    for (const allergen of allergens) {
      if (typeof allergen !== 'string') {
        return { isValid: false, message: '过敏原应为字符串' }
      }
      
      if (!validAllergens.includes(allergen)) {
        return { isValid: false, message: `无效的过敏原: ${allergen}` }
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证饮食标签数组
   * @param {Array} dietaryTags 饮食标签数组
   * @returns {object} 验证结果
   */
  static validateDietaryTags(dietaryTags) {
    if (!Array.isArray(dietaryTags)) {
      return { isValid: false, message: '饮食标签应为数组格式' }
    }
    
    const validTags = [
      'vegetarian', 'vegan', 'gluten_free', 'dairy_free', 'nut_free',
      'soy_free', 'egg_free', 'fish_free', 'shellfish_free',
      'low_sodium', 'low_sugar', 'low_fat', 'high_protein',
      'high_fiber', 'keto', 'paleo', 'raw', 'organic'
    ]
    
    for (const tag of dietaryTags) {
      if (typeof tag !== 'string') {
        return { isValid: false, message: '饮食标签应为字符串' }
      }
      
      if (!validTags.includes(tag)) {
        return { isValid: false, message: `无效的饮食标签: ${tag}` }
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证血糖指数
   * @param {number} glycemicIndex 血糖指数
   * @returns {object} 验证结果
   */
  static validateGlycemicIndex(glycemicIndex) {
    if (glycemicIndex === null || glycemicIndex === undefined) {
      return { isValid: true } // 可以为空
    }
    
    if (typeof glycemicIndex !== 'number') {
      return { isValid: false, message: '血糖指数应为数字' }
    }
    
    if (glycemicIndex < 0 || glycemicIndex > 100) {
      return { isValid: false, message: '血糖指数应在0-100之间' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证常见份量数组
   * @param {Array} commonPortions 常见份量数组
   * @returns {object} 验证结果
   */
  static validateCommonPortions(commonPortions) {
    if (!Array.isArray(commonPortions)) {
      return { isValid: false, message: '常见份量应为数组格式' }
    }
    
    for (const portion of commonPortions) {
      if (!portion || typeof portion !== 'object') {
        return { isValid: false, message: '份量信息应为对象格式' }
      }
      
      if (!portion.name || typeof portion.name !== 'string') {
        return { isValid: false, message: '份量名称不能为空' }
      }
      
      if (!portion.weight || typeof portion.weight !== 'number' || portion.weight <= 0) {
        return { isValid: false, message: '份量重量应为正数' }
      }
      
      if (portion.weight > 10000) {
        return { isValid: false, message: '份量重量不能超过10000g' }
      }
    }
    
    if (commonPortions.length > 20) {
      return { isValid: false, message: '常见份量数量不能超过20个' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证季节性数组
   * @param {Array} seasonality 季节性数组
   * @returns {object} 验证结果
   */
  static validateSeasonality(seasonality) {
    if (!Array.isArray(seasonality)) {
      return { isValid: false, message: '季节性应为数组格式' }
    }
    
    for (const month of seasonality) {
      if (!Number.isInteger(month) || month < 1 || month > 12) {
        return { isValid: false, message: '月份应为1-12的整数' }
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证图片URL
   * @param {string} imageUrl 图片URL
   * @returns {object} 验证结果
   */
  static validateImageUrl(imageUrl) {
    if (!imageUrl) {
      return { isValid: true } // 可以为空
    }
    
    if (typeof imageUrl !== 'string') {
      return { isValid: false, message: '图片URL应为字符串' }
    }
    
    // 简单的URL格式验证
    const urlPattern = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i
    if (!urlPattern.test(imageUrl)) {
      return { isValid: false, message: '图片URL格式不正确' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证完整的食材数据
   * @param {object} ingredientData 食材数据对象
   * @returns {object} 验证结果
   */
  static validateIngredientData(ingredientData) {
    const errors = []
    
    // 必填字段验证
    const nameResult = this.validateName(ingredientData.name)
    if (!nameResult.isValid) {
      errors.push(nameResult.message)
    }
    
    const categoryResult = this.validateCategory(ingredientData.category)
    if (!categoryResult.isValid) {
      errors.push(categoryResult.message)
    }
    
    const nutritionResult = this.validateNutrition(ingredientData.nutrition)
    if (!nutritionResult.isValid) {
      errors.push(nutritionResult.message)
    }
    
    // 可选字段验证
    if (ingredientData.aliases !== undefined) {
      const aliasesResult = this.validateAliases(ingredientData.aliases)
      if (!aliasesResult.isValid) {
        errors.push(aliasesResult.message)
      }
    }
    
    if (ingredientData.healthBenefits !== undefined) {
      const benefitsResult = this.validateHealthBenefits(ingredientData.healthBenefits)
      if (!benefitsResult.isValid) {
        errors.push(benefitsResult.message)
      }
    }
    
    if (ingredientData.allergens !== undefined) {
      const allergensResult = this.validateAllergens(ingredientData.allergens)
      if (!allergensResult.isValid) {
        errors.push(allergensResult.message)
      }
    }
    
    if (ingredientData.dietaryTags !== undefined) {
      const tagsResult = this.validateDietaryTags(ingredientData.dietaryTags)
      if (!tagsResult.isValid) {
        errors.push(tagsResult.message)
      }
    }
    
    if (ingredientData.glycemicIndex !== undefined) {
      const giResult = this.validateGlycemicIndex(ingredientData.glycemicIndex)
      if (!giResult.isValid) {
        errors.push(giResult.message)
      }
    }
    
    if (ingredientData.commonPortions !== undefined) {
      const portionsResult = this.validateCommonPortions(ingredientData.commonPortions)
      if (!portionsResult.isValid) {
        errors.push(portionsResult.message)
      }
    }
    
    if (ingredientData.seasonality !== undefined) {
      const seasonalityResult = this.validateSeasonality(ingredientData.seasonality)
      if (!seasonalityResult.isValid) {
        errors.push(seasonalityResult.message)
      }
    }
    
    if (ingredientData.imageUrl !== undefined) {
      const imageResult = this.validateImageUrl(ingredientData.imageUrl)
      if (!imageResult.isValid) {
        errors.push(imageResult.message)
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors
    }
  }

  /**
   * 验证食材更新数据
   * @param {object} updateData 更新数据对象
   * @returns {object} 验证结果
   */
  static validateUpdateData(updateData) {
    // 不允许更新的字段
    const forbiddenFields = ['id', 'createdAt', 'version']
    
    for (const field of forbiddenFields) {
      if (updateData[field] !== undefined) {
        return { isValid: false, message: `不允许更新字段: ${field}` }
      }
    }
    
    // 使用通用验证逻辑，但允许部分字段为空
    const tempData = {
      name: 'temp_name',
      category: 'other',
      nutrition: { calories: 0, protein: 0, fat: 0, carbohydrates: 0 },
      ...updateData
    }
    
    const result = this.validateIngredientData(tempData)
    
    return result
  }

  /**
   * 验证营养计算参数
   * @param {number} weight 重量
   * @returns {object} 验证结果
   */
  static validateNutritionCalculationParams(weight) {
    if (weight === null || weight === undefined) {
      return { isValid: false, message: '重量不能为空' }
    }
    
    if (typeof weight !== 'number') {
      return { isValid: false, message: '重量应为数字' }
    }
    
    if (weight < 0) {
      return { isValid: false, message: '重量不能为负数' }
    }
    
    if (weight > 10000) {
      return { isValid: false, message: '重量不能超过10000g' }
    }
    
    return { isValid: true }
  }
}

module.exports = IngredientValidator