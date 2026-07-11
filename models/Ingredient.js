// models/Ingredient.js
// 食材营养数据模型

/**
 * 食材数据模型
 * 用于定义食材的基本信息和营养成分数据
 */
class Ingredient {
  constructor(data = {}) {
    // 基本信息
    this.id = data.id || null
    this.name = data.name || '' // 食材名称
    this.nameEn = data.nameEn || '' // 英文名称
    this.aliases = data.aliases || [] // 别名数组
    this.category = data.category || '' // 食材分类
    this.subcategory = data.subcategory || '' // 子分类
    this.description = data.description || '' // 描述
    this.imageUrl = data.imageUrl || '' // 图片URL
    
    // 营养成分 (每100g)
    this.nutrition = {
      // 基础营养素
      calories: data.nutrition?.calories || 0, // 热量 (kcal)
      protein: data.nutrition?.protein || 0, // 蛋白质 (g)
      fat: data.nutrition?.fat || 0, // 脂肪 (g)
      carbohydrates: data.nutrition?.carbohydrates || 0, // 碳水化合物 (g)
      fiber: data.nutrition?.fiber || 0, // 膳食纤维 (g)
      sugar: data.nutrition?.sugar || 0, // 糖 (g)
      
      // 维生素 (mg/μg)
      vitaminA: data.nutrition?.vitaminA || 0, // 维生素A (μg)
      vitaminB1: data.nutrition?.vitaminB1 || 0, // 维生素B1 (mg)
      vitaminB2: data.nutrition?.vitaminB2 || 0, // 维生素B2 (mg)
      vitaminB6: data.nutrition?.vitaminB6 || 0, // 维生素B6 (mg)
      vitaminB12: data.nutrition?.vitaminB12 || 0, // 维生素B12 (μg)
      vitaminC: data.nutrition?.vitaminC || 0, // 维生素C (mg)
      vitaminD: data.nutrition?.vitaminD || 0, // 维生素D (μg)
      vitaminE: data.nutrition?.vitaminE || 0, // 维生素E (mg)
      vitaminK: data.nutrition?.vitaminK || 0, // 维生素K (μg)
      folate: data.nutrition?.folate || 0, // 叶酸 (μg)
      niacin: data.nutrition?.niacin || 0, // 烟酸 (mg)
      
      // 矿物质 (mg/μg)
      calcium: data.nutrition?.calcium || 0, // 钙 (mg)
      iron: data.nutrition?.iron || 0, // 铁 (mg)
      magnesium: data.nutrition?.magnesium || 0, // 镁 (mg)
      phosphorus: data.nutrition?.phosphorus || 0, // 磷 (mg)
      potassium: data.nutrition?.potassium || 0, // 钾 (mg)
      sodium: data.nutrition?.sodium || 0, // 钠 (mg)
      zinc: data.nutrition?.zinc || 0, // 锌 (mg)
      copper: data.nutrition?.copper || 0, // 铜 (mg)
      manganese: data.nutrition?.manganese || 0, // 锰 (mg)
      selenium: data.nutrition?.selenium || 0, // 硒 (μg)
      
      // 脂肪酸 (g)
      saturatedFat: data.nutrition?.saturatedFat || 0, // 饱和脂肪酸
      monounsaturatedFat: data.nutrition?.monounsaturatedFat || 0, // 单不饱和脂肪酸
      polyunsaturatedFat: data.nutrition?.polyunsaturatedFat || 0, // 多不饱和脂肪酸
      cholesterol: data.nutrition?.cholesterol || 0, // 胆固醇 (mg)
      
      // 氨基酸 (mg)
      histidine: data.nutrition?.histidine || 0, // 组氨酸
      isoleucine: data.nutrition?.isoleucine || 0, // 异亮氨酸
      leucine: data.nutrition?.leucine || 0, // 亮氨酸
      lysine: data.nutrition?.lysine || 0, // 赖氨酸
      methionine: data.nutrition?.methionine || 0, // 蛋氨酸
      phenylalanine: data.nutrition?.phenylalanine || 0, // 苯丙氨酸
      threonine: data.nutrition?.threonine || 0, // 苏氨酸
      tryptophan: data.nutrition?.tryptophan || 0, // 色氨酸
      valine: data.nutrition?.valine || 0 // 缬氨酸
    }
    
    // 健康属性
    this.healthBenefits = data.healthBenefits || [] // 健康益处
    this.allergens = data.allergens || [] // 过敏原
    this.dietaryTags = data.dietaryTags || [] // 饮食标签 (vegetarian, vegan, gluten-free等)
    this.glycemicIndex = data.glycemicIndex || null // 血糖指数
    this.glycemicLoad = data.glycemicLoad || null // 血糖负荷
    
    // 食用信息
    this.servingSize = data.servingSize || 100 // 标准份量 (g)
    this.servingUnit = data.servingUnit || 'g' // 份量单位
    this.commonPortions = data.commonPortions || [] // 常见份量 [{name, weight}]
    this.preparationMethods = data.preparationMethods || [] // 制备方法
    this.storageInstructions = data.storageInstructions || '' // 储存说明
    this.seasonality = data.seasonality || [] // 季节性 (月份数组)
    
    // 系统字段
    this.source = data.source || '' // 数据来源
    this.verified = data.verified || false // 是否已验证
    this.isActive = data.isActive !== undefined ? data.isActive : true
    this.createdAt = data.createdAt || new Date()
    this.updatedAt = data.updatedAt || new Date()
    this.version = data.version || 1 // 数据版本
  }

  /**
   * 转换为数据库存储格式
   */
  toDocument() {
    return {
      name: this.name,
      nameEn: this.nameEn,
      aliases: this.aliases,
      category: this.category,
      subcategory: this.subcategory,
      description: this.description,
      imageUrl: this.imageUrl,
      nutrition: this.nutrition,
      healthBenefits: this.healthBenefits,
      allergens: this.allergens,
      dietaryTags: this.dietaryTags,
      glycemicIndex: this.glycemicIndex,
      glycemicLoad: this.glycemicLoad,
      servingSize: this.servingSize,
      servingUnit: this.servingUnit,
      commonPortions: this.commonPortions,
      preparationMethods: this.preparationMethods,
      storageInstructions: this.storageInstructions,
      seasonality: this.seasonality,
      source: this.source,
      verified: this.verified,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      version: this.version
    }
  }

  /**
   * 从数据库文档创建食材实例
   */
  static fromDocument(doc) {
    return new Ingredient({
      id: doc._id,
      ...doc
    })
  }

  /**
   * 计算指定重量的营养成分
   * @param {number} weight 重量 (g)
   * @returns {object} 营养成分
   */
  calculateNutrition(weight) {
    if (!weight || weight <= 0) {
      return this.getEmptyNutrition()
    }

    const ratio = weight / 100 // 基于100g的比例
    const nutrition = {}

    // 计算所有营养成分
    Object.keys(this.nutrition).forEach(key => {
      nutrition[key] = Math.round(this.nutrition[key] * ratio * 100) / 100
    })

    return nutrition
  }

  /**
   * 获取空的营养成分对象
   */
  getEmptyNutrition() {
    const nutrition = {}
    Object.keys(this.nutrition).forEach(key => {
      nutrition[key] = 0
    })
    return nutrition
  }

  /**
   * 获取营养密度评分 (每100kcal的营养素含量)
   */
  getNutrientDensity() {
    if (this.nutrition.calories === 0) {
      return null
    }

    const caloriesPer100 = this.nutrition.calories
    const density = {}

    // 计算重要营养素的密度
    const importantNutrients = [
      'protein', 'fiber', 'vitaminA', 'vitaminC', 'vitaminD',
      'calcium', 'iron', 'potassium', 'magnesium'
    ]

    importantNutrients.forEach(nutrient => {
      if (this.nutrition[nutrient] > 0) {
        density[nutrient] = (this.nutrition[nutrient] / caloriesPer100) * 100
      }
    })

    return density
  }

  /**
   * 检查是否适合特定饮食限制
   * @param {Array} dietaryRestrictions 饮食限制数组
   * @returns {boolean} 是否适合
   */
  isCompatibleWith(dietaryRestrictions) {
    if (!dietaryRestrictions || dietaryRestrictions.length === 0) {
      return true
    }

    // 检查每个饮食限制
    for (const restriction of dietaryRestrictions) {
      switch (restriction) {
        case 'vegetarian':
          if (!this.dietaryTags.includes('vegetarian') && 
              (this.category === 'meat' || this.category === 'seafood')) {
            return false
          }
          break
        case 'vegan':
          if (!this.dietaryTags.includes('vegan') && 
              (this.category === 'meat' || this.category === 'seafood' || 
               this.category === 'dairy' || this.category === 'eggs')) {
            return false
          }
          break
        case 'gluten_free':
          if (!this.dietaryTags.includes('gluten_free') && 
              this.allergens.includes('gluten')) {
            return false
          }
          break
        case 'dairy_free':
          if (this.category === 'dairy' || this.allergens.includes('dairy')) {
            return false
          }
          break
        case 'nut_free':
          if (this.allergens.includes('nuts') || this.allergens.includes('tree_nuts')) {
            return false
          }
          break
        case 'low_sodium':
          if (this.nutrition.sodium > 140) { // >140mg per 100g considered high sodium
            return false
          }
          break
        case 'low_sugar':
          if (this.nutrition.sugar > 5) { // >5g per 100g considered high sugar
            return false
          }
          break
      }
    }

    return true
  }

  /**
   * 检查是否包含指定过敏原
   * @param {Array} userAllergies 用户过敏原数组
   * @returns {boolean} 是否包含过敏原
   */
  containsAllergens(userAllergies) {
    if (!userAllergies || userAllergies.length === 0) {
      return false
    }

    return this.allergens.some(allergen => 
      userAllergies.some(userAllergy => 
        allergen.toLowerCase().includes(userAllergy.toLowerCase()) ||
        userAllergy.toLowerCase().includes(allergen.toLowerCase())
      )
    )
  }

  /**
   * 获取营养评级 (A-F)
   */
  getNutritionGrade() {
    let score = 0
    const nutrition = this.nutrition

    // 正面因子 (增加分数)
    if (nutrition.protein > 10) score += 2
    if (nutrition.fiber > 3) score += 2
    if (nutrition.vitaminC > 10) score += 1
    if (nutrition.calcium > 100) score += 1
    if (nutrition.iron > 2) score += 1
    if (nutrition.potassium > 300) score += 1

    // 负面因子 (减少分数)
    if (nutrition.saturatedFat > 5) score -= 2
    if (nutrition.sodium > 400) score -= 2
    if (nutrition.sugar > 10) score -= 1
    if (nutrition.calories > 400) score -= 1

    // 转换为等级
    if (score >= 6) return 'A'
    if (score >= 4) return 'B'
    if (score >= 2) return 'C'
    if (score >= 0) return 'D'
    return 'F'
  }

  /**
   * 获取主要营养特点
   */
  getNutritionHighlights() {
    const highlights = []
    const nutrition = this.nutrition

    // 高蛋白
    if (nutrition.protein > 15) {
      highlights.push({ type: 'protein', label: '高蛋白', value: nutrition.protein })
    }

    // 高纤维
    if (nutrition.fiber > 5) {
      highlights.push({ type: 'fiber', label: '高纤维', value: nutrition.fiber })
    }

    // 低热量
    if (nutrition.calories < 50) {
      highlights.push({ type: 'calories', label: '低热量', value: nutrition.calories })
    }

    // 富含维生素C
    if (nutrition.vitaminC > 30) {
      highlights.push({ type: 'vitaminC', label: '富含维生素C', value: nutrition.vitaminC })
    }

    // 富含钙
    if (nutrition.calcium > 150) {
      highlights.push({ type: 'calcium', label: '富含钙', value: nutrition.calcium })
    }

    // 富含铁
    if (nutrition.iron > 3) {
      highlights.push({ type: 'iron', label: '富含铁', value: nutrition.iron })
    }

    // 富含钾
    if (nutrition.potassium > 400) {
      highlights.push({ type: 'potassium', label: '富含钾', value: nutrition.potassium })
    }

    return highlights
  }

  /**
   * 获取常见份量的营养信息
   */
  getPortionNutrition() {
    const portions = []

    // 添加标准份量
    portions.push({
      name: `${this.servingSize}${this.servingUnit}`,
      weight: this.servingSize,
      nutrition: this.calculateNutrition(this.servingSize)
    })

    // 添加常见份量
    this.commonPortions.forEach(portion => {
      portions.push({
        name: portion.name,
        weight: portion.weight,
        nutrition: this.calculateNutrition(portion.weight)
      })
    })

    return portions
  }

  /**
   * 更新营养数据
   * @param {object} nutritionData 营养数据
   */
  updateNutrition(nutritionData) {
    Object.keys(nutritionData).forEach(key => {
      if (this.nutrition.hasOwnProperty(key)) {
        this.nutrition[key] = nutritionData[key]
      }
    })
    
    this.updatedAt = new Date()
    this.version += 1
  }

  /**
   * 添加健康益处
   * @param {string} benefit 健康益处
   */
  addHealthBenefit(benefit) {
    if (!this.healthBenefits.includes(benefit)) {
      this.healthBenefits.push(benefit)
      this.updatedAt = new Date()
    }
  }

  /**
   * 添加过敏原
   * @param {string} allergen 过敏原
   */
  addAllergen(allergen) {
    if (!this.allergens.includes(allergen)) {
      this.allergens.push(allergen)
      this.updatedAt = new Date()
    }
  }

  /**
   * 添加饮食标签
   * @param {string} tag 饮食标签
   */
  addDietaryTag(tag) {
    if (!this.dietaryTags.includes(tag)) {
      this.dietaryTags.push(tag)
      this.updatedAt = new Date()
    }
  }

  /**
   * 验证数据完整性
   */
  validate() {
    const errors = []

    if (!this.name || this.name.trim().length === 0) {
      errors.push('食材名称不能为空')
    }

    if (!this.category || this.category.trim().length === 0) {
      errors.push('食材分类不能为空')
    }

    if (this.nutrition.calories < 0) {
      errors.push('热量不能为负数')
    }

    if (this.nutrition.protein < 0) {
      errors.push('蛋白质含量不能为负数')
    }

    if (this.nutrition.fat < 0) {
      errors.push('脂肪含量不能为负数')
    }

    if (this.nutrition.carbohydrates < 0) {
      errors.push('碳水化合物含量不能为负数')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 获取搜索关键词
   */
  getSearchKeywords() {
    const keywords = [
      this.name,
      this.nameEn,
      ...this.aliases,
      this.category,
      this.subcategory,
      ...this.dietaryTags
    ].filter(keyword => keyword && keyword.trim().length > 0)

    return [...new Set(keywords)] // 去重
  }
}

module.exports = Ingredient