// models/repositories/ingredientRepository.js
// 食材数据访问层 - CRUD操作接口

const Ingredient = require('../Ingredient')
const IngredientValidator = require('../validators/ingredientValidator')

/**
 * 食材数据仓库
 * 提供食材数据的CRUD操作接口
 */
class IngredientRepository {
  
  constructor(database) {
    this.db = database
    this.collection = 'ingredients'
  }

  /**
   * 创建新食材
   * @param {object} ingredientData 食材数据
   * @returns {Promise<Ingredient>} 创建的食材实例
   */
  async create(ingredientData) {
    try {
      // 数据验证
      const validation = IngredientValidator.validateIngredientData(ingredientData)
      if (!validation.isValid) {
        throw new Error(`数据验证失败: ${validation.errors.join(', ')}`)
      }

      // 检查食材名称是否已存在
      const existingIngredient = await this.findByName(ingredientData.name)
      if (existingIngredient) {
        throw new Error('食材名称已存在')
      }

      // 创建食材实例
      const ingredient = new Ingredient(ingredientData)

      // 保存到数据库
      const document = ingredient.toDocument()
      const result = await this.db.collection(this.collection).add({
        data: document
      })

      // 返回带有ID的食材实例
      ingredient.id = result._id
      return ingredient

    } catch (error) {
      console.error('创建食材失败:', error)
      throw error
    }
  }

  /**
   * 根据ID查找食材
   * @param {string} ingredientId 食材ID
   * @returns {Promise<Ingredient|null>} 食材实例或null
   */
  async findById(ingredientId) {
    try {
      const result = await this.db.collection(this.collection).doc(ingredientId).get()
      
      if (!result.data) {
        return null
      }

      return Ingredient.fromDocument({
        _id: ingredientId,
        ...result.data
      })

    } catch (error) {
      console.error('查找食材失败:', error)
      throw error
    }
  }

  /**
   * 根据名称查找食材
   * @param {string} name 食材名称
   * @returns {Promise<Ingredient|null>} 食材实例或null
   */
  async findByName(name) {
    try {
      const result = await this.db.collection(this.collection)
        .where({
          name: name,
          isActive: true
        })
        .limit(1)
        .get()

      if (result.data.length === 0) {
        return null
      }

      const ingredientData = result.data[0]
      return Ingredient.fromDocument({
        _id: ingredientData._id,
        ...ingredientData
      })

    } catch (error) {
      console.error('根据名称查找食材失败:', error)
      throw error
    }
  }

  /**
   * 搜索食材
   * @param {string} keyword 搜索关键词
   * @param {object} options 搜索选项
   * @returns {Promise<Array<Ingredient>>} 食材列表
   */
  async search(keyword, options = {}) {
    try {
      const {
        category = null,
        dietaryTags = [],
        excludeAllergens = [],
        limit = 20,
        offset = 0
      } = options

      // 构建查询条件
      let query = this.db.collection(this.collection)
        .where({
          isActive: true
        })

      // 分类筛选
      if (category) {
        query = query.where({
          category: category
        })
      }

      // 关键词搜索 (模糊匹配名称和别名)
      if (keyword && keyword.trim()) {
        // 注意：微信云数据库的正则表达式支持有限，这里使用简单的包含匹配
        query = query.where({
          name: new RegExp(keyword, 'i')
        })
      }

      // 执行查询
      const result = await query
        .skip(offset)
        .limit(limit)
        .get()

      // 转换为食材实例
      let ingredients = result.data.map(ingredientData => 
        Ingredient.fromDocument({
          _id: ingredientData._id,
          ...ingredientData
        })
      )

      // 客户端过滤 (因为云数据库查询能力有限)
      if (dietaryTags.length > 0) {
        ingredients = ingredients.filter(ingredient => 
          dietaryTags.every(tag => ingredient.dietaryTags.includes(tag))
        )
      }

      if (excludeAllergens.length > 0) {
        ingredients = ingredients.filter(ingredient => 
          !ingredient.containsAllergens(excludeAllergens)
        )
      }

      // 如果有关键词，进行更精确的匹配排序
      if (keyword && keyword.trim()) {
        const lowerKeyword = keyword.toLowerCase()
        ingredients = ingredients.filter(ingredient => {
          const searchText = [
            ingredient.name,
            ingredient.nameEn,
            ...ingredient.aliases
          ].join(' ').toLowerCase()
          
          return searchText.includes(lowerKeyword)
        })

        // 按匹配度排序
        ingredients.sort((a, b) => {
          const aScore = this.calculateMatchScore(a, lowerKeyword)
          const bScore = this.calculateMatchScore(b, lowerKeyword)
          return bScore - aScore
        })
      }

      return ingredients

    } catch (error) {
      console.error('搜索食材失败:', error)
      throw error
    }
  }

  /**
   * 计算匹配分数
   * @param {Ingredient} ingredient 食材实例
   * @param {string} keyword 关键词
   * @returns {number} 匹配分数
   */
  calculateMatchScore(ingredient, keyword) {
    let score = 0
    
    // 名称完全匹配
    if (ingredient.name.toLowerCase() === keyword) {
      score += 100
    }
    // 名称开头匹配
    else if (ingredient.name.toLowerCase().startsWith(keyword)) {
      score += 50
    }
    // 名称包含匹配
    else if (ingredient.name.toLowerCase().includes(keyword)) {
      score += 25
    }

    // 别名匹配
    for (const alias of ingredient.aliases) {
      if (alias.toLowerCase() === keyword) {
        score += 80
      } else if (alias.toLowerCase().includes(keyword)) {
        score += 15
      }
    }

    // 英文名匹配
    if (ingredient.nameEn && ingredient.nameEn.toLowerCase().includes(keyword)) {
      score += 20
    }

    return score
  }

  /**
   * 根据分类获取食材列表
   * @param {string} category 分类
   * @param {object} options 查询选项
   * @returns {Promise<Array<Ingredient>>} 食材列表
   */
  async findByCategory(category, options = {}) {
    try {
      const { limit = 50, offset = 0, sortBy = 'name', sortOrder = 'asc' } = options

      const result = await this.db.collection(this.collection)
        .where({
          category: category,
          isActive: true
        })
        .orderBy(sortBy, sortOrder)
        .skip(offset)
        .limit(limit)
        .get()

      return result.data.map(ingredientData => 
        Ingredient.fromDocument({
          _id: ingredientData._id,
          ...ingredientData
        })
      )

    } catch (error) {
      console.error('根据分类查找食材失败:', error)
      throw error
    }
  }

  /**
   * 获取热门食材
   * @param {number} limit 数量限制
   * @returns {Promise<Array<Ingredient>>} 热门食材列表
   */
  async getPopularIngredients(limit = 20) {
    try {
      // 这里可以根据使用频率、搜索次数等指标来排序
      // 暂时按创建时间倒序返回
      const result = await this.db.collection(this.collection)
        .where({
          isActive: true,
          verified: true
        })
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get()

      return result.data.map(ingredientData => 
        Ingredient.fromDocument({
          _id: ingredientData._id,
          ...ingredientData
        })
      )

    } catch (error) {
      console.error('获取热门食材失败:', error)
      throw error
    }
  }

  /**
   * 获取推荐食材
   * @param {Array} dietaryRestrictions 饮食限制
   * @param {Array} allergies 过敏原
   * @param {number} limit 数量限制
   * @returns {Promise<Array<Ingredient>>} 推荐食材列表
   */
  async getRecommendedIngredients(dietaryRestrictions = [], allergies = [], limit = 10) {
    try {
      // 获取高营养密度的食材
      const result = await this.db.collection(this.collection)
        .where({
          isActive: true,
          verified: true
        })
        .limit(50) // 先获取更多数据用于筛选
        .get()

      let ingredients = result.data.map(ingredientData => 
        Ingredient.fromDocument({
          _id: ingredientData._id,
          ...ingredientData
        })
      )

      // 过滤不符合饮食限制的食材
      ingredients = ingredients.filter(ingredient => 
        ingredient.isCompatibleWith(dietaryRestrictions) &&
        !ingredient.containsAllergens(allergies)
      )

      // 按营养评级排序
      ingredients.sort((a, b) => {
        const gradeOrder = { 'A': 5, 'B': 4, 'C': 3, 'D': 2, 'F': 1 }
        return gradeOrder[b.getNutritionGrade()] - gradeOrder[a.getNutritionGrade()]
      })

      return ingredients.slice(0, limit)

    } catch (error) {
      console.error('获取推荐食材失败:', error)
      throw error
    }
  }

  /**
   * 更新食材信息
   * @param {string} ingredientId 食材ID
   * @param {object} updateData 更新数据
   * @returns {Promise<Ingredient>} 更新后的食材实例
   */
  async update(ingredientId, updateData) {
    try {
      // 数据验证
      const validation = IngredientValidator.validateUpdateData(updateData)
      if (!validation.isValid) {
        throw new Error(`数据验证失败: ${validation.errors.join(', ')}`)
      }

      // 获取现有食材
      const existingIngredient = await this.findById(ingredientId)
      if (!existingIngredient) {
        throw new Error('食材不存在')
      }

      // 如果更新名称，检查是否重复
      if (updateData.name && updateData.name !== existingIngredient.name) {
        const duplicateIngredient = await this.findByName(updateData.name)
        if (duplicateIngredient && duplicateIngredient.id !== ingredientId) {
          throw new Error('食材名称已存在')
        }
      }

      // 更新食材数据
      Object.keys(updateData).forEach(key => {
        if (key === 'nutrition' && updateData.nutrition) {
          existingIngredient.updateNutrition(updateData.nutrition)
        } else if (existingIngredient.hasOwnProperty(key)) {
          existingIngredient[key] = updateData[key]
        }
      })

      existingIngredient.updatedAt = new Date()
      existingIngredient.version += 1

      // 保存到数据库
      const document = existingIngredient.toDocument()
      await this.db.collection(this.collection).doc(ingredientId).update({
        data: document
      })

      return existingIngredient

    } catch (error) {
      console.error('更新食材失败:', error)
      throw error
    }
  }

  /**
   * 软删除食材
   * @param {string} ingredientId 食材ID
   * @returns {Promise<void>}
   */
  async softDelete(ingredientId) {
    try {
      await this.db.collection(this.collection).doc(ingredientId).update({
        data: {
          isActive: false,
          updatedAt: new Date()
        }
      })

    } catch (error) {
      console.error('软删除食材失败:', error)
      throw error
    }
  }

  /**
   * 硬删除食材
   * @param {string} ingredientId 食材ID
   * @returns {Promise<void>}
   */
  async hardDelete(ingredientId) {
    try {
      await this.db.collection(this.collection).doc(ingredientId).remove()

    } catch (error) {
      console.error('硬删除食材失败:', error)
      throw error
    }
  }

  /**
   * 批量导入食材
   * @param {Array} ingredientsData 食材数据数组
   * @returns {Promise<Array>} 导入结果数组
   */
  async batchImport(ingredientsData) {
    try {
      const results = []

      for (const ingredientData of ingredientsData) {
        try {
          // 检查是否已存在
          const existingIngredient = await this.findByName(ingredientData.name)
          if (existingIngredient) {
            results.push({
              name: ingredientData.name,
              success: false,
              error: '食材已存在',
              action: 'skipped'
            })
            continue
          }

          // 创建新食材
          const ingredient = await this.create(ingredientData)
          results.push({
            name: ingredientData.name,
            success: true,
            ingredient: ingredient,
            action: 'created'
          })

        } catch (error) {
          results.push({
            name: ingredientData.name || '未知',
            success: false,
            error: error.message,
            action: 'failed'
          })
        }
      }

      return results

    } catch (error) {
      console.error('批量导入食材失败:', error)
      throw error
    }
  }

  /**
   * 获取食材统计信息
   * @returns {Promise<object>} 统计信息
   */
  async getStatistics() {
    try {
      // 总数统计
      const totalCount = await this.count({ isActive: true })
      const verifiedCount = await this.count({ isActive: true, verified: true })

      // 分类统计
      const categories = [
        'grains', 'vegetables', 'fruits', 'meat', 'seafood',
        'dairy', 'eggs', 'nuts', 'legumes', 'oils', 'other'
      ]

      const categoryStats = {}
      for (const category of categories) {
        categoryStats[category] = await this.count({ 
          isActive: true, 
          category: category 
        })
      }

      // 营养等级统计
      const allIngredients = await this.db.collection(this.collection)
        .where({ isActive: true })
        .get()

      const gradeStats = { A: 0, B: 0, C: 0, D: 0, F: 0 }
      allIngredients.data.forEach(ingredientData => {
        const ingredient = Ingredient.fromDocument({
          _id: ingredientData._id,
          ...ingredientData
        })
        const grade = ingredient.getNutritionGrade()
        gradeStats[grade]++
      })

      return {
        totalIngredients: totalCount,
        verifiedIngredients: verifiedCount,
        categoryDistribution: categoryStats,
        nutritionGradeDistribution: gradeStats,
        lastUpdated: new Date()
      }

    } catch (error) {
      console.error('获取食材统计信息失败:', error)
      throw error
    }
  }

  /**
   * 统计食材数量
   * @param {object} conditions 统计条件
   * @returns {Promise<number>} 食材数量
   */
  async count(conditions = {}) {
    try {
      let query = this.db.collection(this.collection)

      // 添加查询条件
      if (Object.keys(conditions).length > 0) {
        query = query.where(conditions)
      }

      const result = await query.count()
      return result.total

    } catch (error) {
      console.error('统计食材数量失败:', error)
      throw error
    }
  }

  /**
   * 获取所有分类
   * @returns {Promise<Array>} 分类列表
   */
  async getCategories() {
    try {
      // 由于云数据库限制，这里返回预定义的分类
      return [
        { id: 'grains', name: '谷物类', nameEn: 'Grains' },
        { id: 'vegetables', name: '蔬菜类', nameEn: 'Vegetables' },
        { id: 'fruits', name: '水果类', nameEn: 'Fruits' },
        { id: 'meat', name: '肉类', nameEn: 'Meat' },
        { id: 'seafood', name: '海鲜类', nameEn: 'Seafood' },
        { id: 'dairy', name: '乳制品', nameEn: 'Dairy' },
        { id: 'eggs', name: '蛋类', nameEn: 'Eggs' },
        { id: 'nuts', name: '坚果类', nameEn: 'Nuts' },
        { id: 'legumes', name: '豆类', nameEn: 'Legumes' },
        { id: 'oils', name: '油脂类', nameEn: 'Oils' },
        { id: 'beverages', name: '饮品类', nameEn: 'Beverages' },
        { id: 'herbs', name: '香草类', nameEn: 'Herbs' },
        { id: 'spices', name: '香料类', nameEn: 'Spices' },
        { id: 'condiments', name: '调料类', nameEn: 'Condiments' },
        { id: 'other', name: '其他', nameEn: 'Other' }
      ]

    } catch (error) {
      console.error('获取分类失败:', error)
      throw error
    }
  }

  /**
   * 验证食材数据完整性
   * @param {string} ingredientId 食材ID
   * @returns {Promise<object>} 验证结果
   */
  async validateIntegrity(ingredientId) {
    try {
      const ingredient = await this.findById(ingredientId)
      if (!ingredient) {
        return { isValid: false, errors: ['食材不存在'] }
      }

      return ingredient.validate()

    } catch (error) {
      console.error('验证食材数据完整性失败:', error)
      throw error
    }
  }
}

module.exports = IngredientRepository