// models/repositories/dietRecordRepository.js
// 饮食记录数据访问层 - CRUD操作接口

const DietRecord = require('../DietRecord')
const DietRecordValidator = require('../validators/dietRecordValidator')
const NutritionCalculator = require('../../utils/nutritionCalculator')

/**
 * 饮食记录数据仓库
 * 提供饮食记录数据的CRUD操作接口
 */
class DietRecordRepository {
  
  constructor(database) {
    this.db = database
    this.collection = 'diet_records'
  }

  /**
   * 创建新的饮食记录
   * @param {object} recordData 饮食记录数据
   * @returns {Promise<DietRecord>} 创建的饮食记录实例
   */
  async create(recordData) {
    try {
      // 数据验证
      const validation = DietRecordValidator.validateDietRecordData(recordData)
      if (!validation.isValid) {
        throw new Error(`数据验证失败: ${validation.errors.join(', ')}`)
      }

      // 创建饮食记录实例
      const dietRecord = new DietRecord(recordData)
      
      // 验证记录完整性
      const recordValidation = dietRecord.validate()
      if (!recordValidation.isValid) {
        throw new Error(`记录验证失败: ${recordValidation.errors.join(', ')}`)
      }

      // 保存到数据库
      const document = dietRecord.toDocument()
      const result = await this.db.collection(this.collection).add({
        data: document
      })

      // 返回带有ID的记录实例
      dietRecord.id = result._id
      return dietRecord

    } catch (error) {
      console.error('创建饮食记录失败:', error)
      throw error
    }
  }

  /**
   * 根据ID查找饮食记录
   * @param {string} recordId 记录ID
   * @returns {Promise<DietRecord|null>} 饮食记录实例或null
   */
  async findById(recordId) {
    try {
      const result = await this.db.collection(this.collection).doc(recordId).get()
      
      if (!result.data) {
        return null
      }

      return DietRecord.fromDocument({
        _id: recordId,
        ...result.data
      })

    } catch (error) {
      console.error('查找饮食记录失败:', error)
      throw error
    }
  }

  /**
   * 根据用户ID和日期查找记录
   * @param {string} userId 用户ID
   * @param {string} date 日期 YYYY-MM-DD
   * @returns {Promise<Array<DietRecord>>} 饮食记录列表
   */
  async findByUserAndDate(userId, date) {
    try {
      const result = await this.db.collection(this.collection)
        .where({
          userId: userId,
          date: date
        })
        .orderBy('mealType', 'asc')
        .get()

      return result.data.map(recordData => 
        DietRecord.fromDocument({
          _id: recordData._id,
          ...recordData
        })
      )

    } catch (error) {
      console.error('根据用户和日期查找记录失败:', error)
      throw error
    }
  }

  /**
   * 根据用户ID和日期范围查找记录
   * @param {string} userId 用户ID
   * @param {string} startDate 开始日期
   * @param {string} endDate 结束日期
   * @param {object} options 查询选项
   * @returns {Promise<Array<DietRecord>>} 饮食记录列表
   */
  async findByUserAndDateRange(userId, startDate, endDate, options = {}) {
    try {
      const { mealType = null, limit = 100, offset = 0 } = options

      let query = this.db.collection(this.collection)
        .where({
          userId: userId,
          date: this.db.command.gte(startDate).and(this.db.command.lte(endDate))
        })

      // 餐次筛选
      if (mealType) {
        query = query.where({
          mealType: mealType
        })
      }

      // 排序和分页
      const result = await query
        .orderBy('date', 'desc')
        .orderBy('mealType', 'asc')
        .skip(offset)
        .limit(limit)
        .get()

      return result.data.map(recordData => 
        DietRecord.fromDocument({
          _id: recordData._id,
          ...recordData
        })
      )

    } catch (error) {
      console.error('根据用户和日期范围查找记录失败:', error)
      throw error
    }
  }

  /**
   * 获取用户的最近记录
   * @param {string} userId 用户ID
   * @param {number} limit 数量限制
   * @returns {Promise<Array<DietRecord>>} 最近的饮食记录
   */
  async getRecentRecords(userId, limit = 20) {
    try {
      const result = await this.db.collection(this.collection)
        .where({
          userId: userId
        })
        .orderBy('date', 'desc')
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get()

      return result.data.map(recordData => 
        DietRecord.fromDocument({
          _id: recordData._id,
          ...recordData
        })
      )

    } catch (error) {
      console.error('获取最近记录失败:', error)
      throw error
    }
  }

  /**
   * 搜索饮食记录
   * @param {string} userId 用户ID
   * @param {string} keyword 搜索关键词
   * @param {object} options 搜索选项
   * @returns {Promise<Array<DietRecord>>} 搜索结果
   */
  async search(userId, keyword, options = {}) {
    try {
      const {
        startDate = null,
        endDate = null,
        mealType = null,
        limit = 50
      } = options

      // 构建基础查询
      let query = this.db.collection(this.collection)
        .where({
          userId: userId
        })

      // 日期范围筛选
      if (startDate && endDate) {
        query = query.where({
          date: this.db.command.gte(startDate).and(this.db.command.lte(endDate))
        })
      }

      // 餐次筛选
      if (mealType) {
        query = query.where({
          mealType: mealType
        })
      }

      const result = await query
        .limit(limit * 2) // 获取更多数据用于客户端筛选
        .get()

      let records = result.data.map(recordData => 
        DietRecord.fromDocument({
          _id: recordData._id,
          ...recordData
        })
      )

      // 客户端关键词筛选
      if (keyword && keyword.trim()) {
        const lowerKeyword = keyword.toLowerCase()
        records = records.filter(record => {
          const searchText = record.getSearchKeywords().join(' ').toLowerCase()
          return searchText.includes(lowerKeyword)
        })
      }

      return records.slice(0, limit)

    } catch (error) {
      console.error('搜索饮食记录失败:', error)
      throw error
    }
  }

  /**
   * 更新饮食记录
   * @param {string} recordId 记录ID
   * @param {object} updateData 更新数据
   * @returns {Promise<DietRecord>} 更新后的记录实例
   */
  async update(recordId, updateData) {
    try {
      // 数据验证
      const validation = DietRecordValidator.validateUpdateData(updateData)
      if (!validation.isValid) {
        throw new Error(`数据验证失败: ${validation.errors.join(', ')}`)
      }

      // 获取现有记录
      const existingRecord = await this.findById(recordId)
      if (!existingRecord) {
        throw new Error('饮食记录不存在')
      }

      // 更新记录数据
      existingRecord.update(updateData)

      // 验证更新后的记录
      const recordValidation = existingRecord.validate()
      if (!recordValidation.isValid) {
        throw new Error(`记录验证失败: ${recordValidation.errors.join(', ')}`)
      }

      // 保存到数据库
      const document = existingRecord.toDocument()
      await this.db.collection(this.collection).doc(recordId).update({
        data: document
      })

      return existingRecord

    } catch (error) {
      console.error('更新饮食记录失败:', error)
      throw error
    }
  }

  /**
   * 删除饮食记录
   * @param {string} recordId 记录ID
   * @param {string} userId 用户ID（用于权限验证）
   * @returns {Promise<void>}
   */
  async delete(recordId, userId) {
    try {
      // 验证记录存在且属于该用户
      const existingRecord = await this.findById(recordId)
      if (!existingRecord) {
        throw new Error('饮食记录不存在')
      }

      if (existingRecord.userId !== userId) {
        throw new Error('无权限删除此记录')
      }

      // 删除记录
      await this.db.collection(this.collection).doc(recordId).remove()

    } catch (error) {
      console.error('删除饮食记录失败:', error)
      throw error
    }
  }

  /**
   * 批量删除记录
   * @param {Array} recordIds 记录ID数组
   * @param {string} userId 用户ID
   * @returns {Promise<object>} 删除结果
   */
  async batchDelete(recordIds, userId) {
    try {
      const results = {
        successful: 0,
        failed: 0,
        errors: []
      }

      for (const recordId of recordIds) {
        try {
          await this.delete(recordId, userId)
          results.successful++
        } catch (error) {
          results.failed++
          results.errors.push({
            recordId,
            error: error.message
          })
        }
      }

      return results

    } catch (error) {
      console.error('批量删除记录失败:', error)
      throw error
    }
  }

  /**
   * 获取用户的营养统计
   * @param {string} userId 用户ID
   * @param {string} startDate 开始日期
   * @param {string} endDate 结束日期
   * @returns {Promise<object>} 营养统计数据
   */
  async getNutritionStatistics(userId, startDate, endDate) {
    try {
      const records = await this.findByUserAndDateRange(userId, startDate, endDate)

      if (records.length === 0) {
        return {
          totalRecords: 0,
          totalDays: 0,
          averageNutrition: NutritionCalculator.getEmptyNutrition(),
          totalNutrition: NutritionCalculator.getEmptyNutrition(),
          mealTypeDistribution: {},
          dailyAverages: {}
        }
      }

      // 计算总营养
      const totalNutrition = this.calculateTotalNutritionFromRecords(records)

      // 计算天数
      const uniqueDates = [...new Set(records.map(record => record.date))]
      const totalDays = uniqueDates.length

      // 计算平均营养
      const averageNutrition = {}
      Object.keys(totalNutrition).forEach(nutrient => {
        averageNutrition[nutrient] = totalDays > 0 
          ? Math.round((totalNutrition[nutrient] / totalDays) * 100) / 100
          : 0
      })

      // 餐次分布统计
      const mealTypeDistribution = this.calculateMealTypeDistribution(records)

      // 每日平均值
      const dailyAverages = this.calculateDailyAverages(records, uniqueDates)

      return {
        totalRecords: records.length,
        totalDays,
        averageNutrition,
        totalNutrition,
        mealTypeDistribution,
        dailyAverages
      }

    } catch (error) {
      console.error('获取营养统计失败:', error)
      throw error
    }
  }

  /**
   * 计算记录的总营养
   * @param {Array<DietRecord>} records 记录数组
   * @returns {object} 总营养成分
   */
  calculateTotalNutritionFromRecords(records) {
    const totalNutrition = NutritionCalculator.getEmptyNutrition()

    records.forEach(record => {
      Object.keys(record.totalNutrition).forEach(nutrient => {
        if (typeof record.totalNutrition[nutrient] === 'number') {
          totalNutrition[nutrient] += record.totalNutrition[nutrient]
        }
      })
    })

    // 四舍五入
    Object.keys(totalNutrition).forEach(nutrient => {
      totalNutrition[nutrient] = Math.round(totalNutrition[nutrient] * 100) / 100
    })

    return totalNutrition
  }

  /**
   * 计算餐次分布
   * @param {Array<DietRecord>} records 记录数组
   * @returns {object} 餐次分布统计
   */
  calculateMealTypeDistribution(records) {
    const distribution = {
      breakfast: { count: 0, calories: 0 },
      lunch: { count: 0, calories: 0 },
      dinner: { count: 0, calories: 0 },
      snack: { count: 0, calories: 0 }
    }

    records.forEach(record => {
      if (distribution[record.mealType]) {
        distribution[record.mealType].count++
        distribution[record.mealType].calories += record.totalNutrition.calories || 0
      }
    })

    // 计算平均热量
    Object.keys(distribution).forEach(mealType => {
      const data = distribution[mealType]
      data.averageCalories = data.count > 0 
        ? Math.round(data.calories / data.count)
        : 0
    })

    return distribution
  }

  /**
   * 计算每日平均值
   * @param {Array<DietRecord>} records 记录数组
   * @param {Array<string>} uniqueDates 唯一日期数组
   * @returns {object} 每日平均值
   */
  calculateDailyAverages(records, uniqueDates) {
    const dailyData = {}

    // 按日期分组
    uniqueDates.forEach(date => {
      const dayRecords = records.filter(record => record.date === date)
      const dayNutrition = this.calculateTotalNutritionFromRecords(dayRecords)
      
      dailyData[date] = {
        recordCount: dayRecords.length,
        nutrition: dayNutrition,
        mealTypes: [...new Set(dayRecords.map(record => record.mealType))]
      }
    })

    return dailyData
  }

  /**
   * 获取用户饮食趋势
   * @param {string} userId 用户ID
   * @param {number} days 天数
   * @returns {Promise<object>} 趋势数据
   */
  async getDietTrends(userId, days = 30) {
    try {
      const endDate = new Date().toISOString().split('T')[0]
      const startDate = new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000)
        .toISOString().split('T')[0]

      const records = await this.findByUserAndDateRange(userId, startDate, endDate)

      // 生成日期序列
      const dateRange = []
      for (let i = 0; i < days; i++) {
        const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
          .toISOString().split('T')[0]
        dateRange.unshift(date)
      }

      // 按日期统计
      const dailyStats = dateRange.map(date => {
        const dayRecords = records.filter(record => record.date === date)
        const dayNutrition = this.calculateTotalNutritionFromRecords(dayRecords)

        return {
          date,
          recordCount: dayRecords.length,
          calories: Math.round(dayNutrition.calories),
          protein: Math.round(dayNutrition.protein * 10) / 10,
          fat: Math.round(dayNutrition.fat * 10) / 10,
          carbohydrates: Math.round(dayNutrition.carbohydrates * 10) / 10,
          mealTypes: [...new Set(dayRecords.map(record => record.mealType))]
        }
      })

      // 计算趋势
      const trends = this.calculateTrends(dailyStats)

      return {
        dateRange: { startDate, endDate },
        dailyStats,
        trends,
        summary: {
          totalRecords: records.length,
          averageDailyRecords: Math.round((records.length / days) * 10) / 10,
          recordedDays: dailyStats.filter(day => day.recordCount > 0).length
        }
      }

    } catch (error) {
      console.error('获取饮食趋势失败:', error)
      throw error
    }
  }

  /**
   * 计算趋势
   * @param {Array} dailyStats 每日统计数据
   * @returns {object} 趋势分析
   */
  calculateTrends(dailyStats) {
    const trends = {}
    const nutrients = ['calories', 'protein', 'fat', 'carbohydrates']

    nutrients.forEach(nutrient => {
      const values = dailyStats.map(day => day[nutrient]).filter(value => value > 0)
      
      if (values.length < 2) {
        trends[nutrient] = { trend: 'stable', change: 0 }
        return
      }

      // 简单的线性趋势计算
      const firstHalf = values.slice(0, Math.floor(values.length / 2))
      const secondHalf = values.slice(Math.floor(values.length / 2))

      const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length
      const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length

      const change = ((secondAvg - firstAvg) / firstAvg) * 100

      trends[nutrient] = {
        trend: Math.abs(change) < 5 ? 'stable' : change > 0 ? 'increasing' : 'decreasing',
        change: Math.round(change * 10) / 10
      }
    })

    return trends
  }

  /**
   * 获取用户记录统计
   * @param {string} userId 用户ID
   * @returns {Promise<object>} 统计信息
   */
  async getUserStatistics(userId) {
    try {
      // 总记录数
      const totalRecords = await this.count({ userId })

      // 本周记录数
      const thisWeekStart = new Date()
      thisWeekStart.setDate(thisWeekStart.getDate() - thisWeekStart.getDay())
      const thisWeekStartStr = thisWeekStart.toISOString().split('T')[0]
      const thisWeekEnd = new Date().toISOString().split('T')[0]
      
      const thisWeekRecords = await this.findByUserAndDateRange(userId, thisWeekStartStr, thisWeekEnd)

      // 最近30天记录数
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        .toISOString().split('T')[0]
      const recentRecords = await this.findByUserAndDateRange(userId, thirtyDaysAgo, thisWeekEnd)

      // 餐次分布
      const mealTypeDistribution = this.calculateMealTypeDistribution(recentRecords)

      // 记录完整性
      const completeRecords = recentRecords.filter(record => record.isComplete).length
      const completenessRate = recentRecords.length > 0 
        ? Math.round((completeRecords / recentRecords.length) * 100)
        : 0

      return {
        totalRecords,
        thisWeekRecords: thisWeekRecords.length,
        recentRecords: recentRecords.length,
        mealTypeDistribution,
        completenessRate,
        averageDailyRecords: Math.round((recentRecords.length / 30) * 10) / 10,
        lastRecordDate: recentRecords.length > 0 
          ? recentRecords[0].date 
          : null
      }

    } catch (error) {
      console.error('获取用户统计失败:', error)
      throw error
    }
  }

  /**
   * 统计记录数量
   * @param {object} conditions 统计条件
   * @returns {Promise<number>} 记录数量
   */
  async count(conditions = {}) {
    try {
      let query = this.db.collection(this.collection)

      if (Object.keys(conditions).length > 0) {
        query = query.where(conditions)
      }

      const result = await query.count()
      return result.total

    } catch (error) {
      console.error('统计记录数量失败:', error)
      throw error
    }
  }

  /**
   * 获取用户的食材使用频率
   * @param {string} userId 用户ID
   * @param {number} limit 返回数量限制
   * @returns {Promise<Array>} 食材使用频率列表
   */
  async getIngredientFrequency(userId, limit = 20) {
    try {
      const records = await this.getRecentRecords(userId, 200) // 获取最近200条记录

      const ingredientFreq = {}

      records.forEach(record => {
        record.ingredients.forEach(ingredient => {
          const key = ingredient.ingredientId
          if (!ingredientFreq[key]) {
            ingredientFreq[key] = {
              ingredientId: ingredient.ingredientId,
              ingredientName: ingredient.ingredientName,
              count: 0,
              totalWeight: 0,
              lastUsed: record.date
            }
          }
          
          ingredientFreq[key].count++
          ingredientFreq[key].totalWeight += ingredient.weight
          
          // 更新最后使用日期
          if (record.date > ingredientFreq[key].lastUsed) {
            ingredientFreq[key].lastUsed = record.date
          }
        })
      })

      // 转换为数组并排序
      const frequencyList = Object.values(ingredientFreq)
        .sort((a, b) => b.count - a.count)
        .slice(0, limit)

      // 计算平均重量
      frequencyList.forEach(item => {
        item.averageWeight = Math.round(item.totalWeight / item.count)
      })

      return frequencyList

    } catch (error) {
      console.error('获取食材使用频率失败:', error)
      throw error
    }
  }
}

module.exports = DietRecordRepository