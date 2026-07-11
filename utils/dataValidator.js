// utils/dataValidator.js
// 数据完整性验证器

const errorHandler = require('./errorHandler')

class DataValidator {
  constructor() {
    this.validationRules = {
      userProfile: {
        required: ['id', 'nickname'],
        types: {
          id: 'string',
          nickname: 'string',
          age: 'number',
          gender: 'string',
          height: 'number',
          weight: 'number'
        },
        ranges: {
          age: { min: 1, max: 120 },
          height: { min: 50, max: 250 },
          weight: { min: 20, max: 300 }
        }
      },
      dietRecords: {
        required: ['id', 'date', 'meals'],
        types: {
          id: 'string',
          date: 'string',
          meals: 'array'
        },
        custom: {
          meals: (meals) => {
            return Array.isArray(meals) && meals.every(meal => 
              meal.type && meal.ingredients && Array.isArray(meal.ingredients)
            )
          }
        }
      },
      userPreferences: {
        required: ['userId'],
        types: {
          userId: 'string',
          cuisineTypes: 'array',
          allergies: 'array',
          dietaryRestrictions: 'array'
        }
      }
    }
  }

  /**
   * 验证数据完整性
   * @param {string} key 数据键
   * @param {any} data 数据
   * @returns {Object} 验证结果
   */
  validateData(key, data) {
    const result = {
      isValid: true,
      errors: [],
      warnings: []
    }

    try {
      const rules = this.validationRules[key]
      if (!rules) {
        result.warnings.push(`No validation rules defined for ${key}`)
        return result
      }

      // 检查数据是否存在
      if (data === null || data === undefined) {
        result.isValid = false
        result.errors.push('Data is null or undefined')
        return result
      }

      // 检查必需字段
      if (rules.required) {
        for (const field of rules.required) {
          if (!(field in data) || data[field] === null || data[field] === undefined) {
            result.isValid = false
            result.errors.push(`Required field '${field}' is missing`)
          }
        }
      }

      // 检查数据类型
      if (rules.types) {
        for (const [field, expectedType] of Object.entries(rules.types)) {
          if (field in data && data[field] !== null && data[field] !== undefined) {
            const actualType = this.getDataType(data[field])
            if (actualType !== expectedType) {
              result.isValid = false
              result.errors.push(`Field '${field}' should be ${expectedType}, got ${actualType}`)
            }
          }
        }
      }

      // 检查数值范围
      if (rules.ranges) {
        for (const [field, range] of Object.entries(rules.ranges)) {
          if (field in data && typeof data[field] === 'number') {
            if (range.min !== undefined && data[field] < range.min) {
              result.isValid = false
              result.errors.push(`Field '${field}' value ${data[field]} is below minimum ${range.min}`)
            }
            if (range.max !== undefined && data[field] > range.max) {
              result.isValid = false
              result.errors.push(`Field '${field}' value ${data[field]} is above maximum ${range.max}`)
            }
          }
        }
      }

      // 自定义验证
      if (rules.custom) {
        for (const [field, validator] of Object.entries(rules.custom)) {
          if (field in data) {
            try {
              const isValid = validator(data[field])
              if (!isValid) {
                result.isValid = false
                result.errors.push(`Field '${field}' failed custom validation`)
              }
            } catch (error) {
              result.isValid = false
              result.errors.push(`Custom validation error for field '${field}': ${error.message}`)
            }
          }
        }
      }

    } catch (error) {
      result.isValid = false
      result.errors.push(`Validation error: ${error.message}`)
    }

    return result
  }

  /**
   * 验证所有存储的数据
   * @returns {Object} 验证结果
   */
  validateAllData() {
    const results = {
      overall: true,
      details: {},
      summary: {
        total: 0,
        valid: 0,
        invalid: 0,
        warnings: 0
      }
    }

    for (const key of Object.keys(this.validationRules)) {
      try {
        const data = wx.getStorageSync(key)
        if (data) {
          const validation = this.validateData(key, data)
          results.details[key] = validation
          results.summary.total++
          
          if (validation.isValid) {
            results.summary.valid++
          } else {
            results.summary.invalid++
            results.overall = false
          }
          
          results.summary.warnings += validation.warnings.length
        }
      } catch (error) {
        results.details[key] = {
          isValid: false,
          errors: [`Failed to read data: ${error.message}`],
          warnings: []
        }
        results.summary.total++
        results.summary.invalid++
        results.overall = false
      }
    }

    return results
  }

  /**
   * 修复数据
   * @param {string} key 数据键
   * @param {any} data 数据
   * @returns {Object} 修复结果
   */
  repairData(key, data) {
    const result = {
      success: false,
      repairedData: null,
      repairs: []
    }

    try {
      const rules = this.validationRules[key]
      if (!rules) {
        return result
      }

      let repairedData = JSON.parse(JSON.stringify(data))
      let hasRepairs = false

      // 修复缺失的必需字段
      if (rules.required) {
        for (const field of rules.required) {
          if (!(field in repairedData) || repairedData[field] === null || repairedData[field] === undefined) {
            const defaultValue = this.getDefaultValue(field, rules.types?.[field])
            if (defaultValue !== null) {
              repairedData[field] = defaultValue
              result.repairs.push(`Added default value for required field '${field}'`)
              hasRepairs = true
            }
          }
        }
      }

      // 修复数据类型错误
      if (rules.types) {
        for (const [field, expectedType] of Object.entries(rules.types)) {
          if (field in repairedData && repairedData[field] !== null && repairedData[field] !== undefined) {
            const actualType = this.getDataType(repairedData[field])
            if (actualType !== expectedType) {
              const convertedValue = this.convertType(repairedData[field], expectedType)
              if (convertedValue !== null) {
                repairedData[field] = convertedValue
                result.repairs.push(`Converted field '${field}' from ${actualType} to ${expectedType}`)
                hasRepairs = true
              }
            }
          }
        }
      }

      // 修复数值范围错误
      if (rules.ranges) {
        for (const [field, range] of Object.entries(rules.ranges)) {
          if (field in repairedData && typeof repairedData[field] === 'number') {
            if (range.min !== undefined && repairedData[field] < range.min) {
              repairedData[field] = range.min
              result.repairs.push(`Adjusted field '${field}' to minimum value ${range.min}`)
              hasRepairs = true
            }
            if (range.max !== undefined && repairedData[field] > range.max) {
              repairedData[field] = range.max
              result.repairs.push(`Adjusted field '${field}' to maximum value ${range.max}`)
              hasRepairs = true
            }
          }
        }
      }

      if (hasRepairs) {
        result.success = true
        result.repairedData = repairedData
      }

    } catch (error) {
      result.repairs.push(`Repair error: ${error.message}`)
    }

    return result
  }

  /**
   * 自动修复所有数据
   * @returns {Object} 修复结果
   */
  autoRepairAllData() {
    const results = {
      success: true,
      repaired: {},
      summary: {
        total: 0,
        repaired: 0,
        failed: 0
      }
    }

    for (const key of Object.keys(this.validationRules)) {
      try {
        const data = wx.getStorageSync(key)
        if (data) {
          const validation = this.validateData(key, data)
          if (!validation.isValid) {
            const repair = this.repairData(key, data)
            if (repair.success) {
              wx.setStorageSync(key, repair.repairedData)
              wx.setStorageSync(`${key}_modified`, Date.now())
              results.repaired[key] = repair
              results.summary.repaired++
            } else {
              results.summary.failed++
              results.success = false
            }
          }
          results.summary.total++
        }
      } catch (error) {
        console.error(`Failed to repair data for ${key}:`, error)
        results.summary.failed++
        results.success = false
      }
    }

    return results
  }

  /**
   * 检查数据一致性
   * @returns {Object} 一致性检查结果
   */
  checkDataConsistency() {
    const result = {
      isConsistent: true,
      issues: []
    }

    try {
      // 检查用户相关数据的一致性
      const userProfile = wx.getStorageSync('userProfile')
      const userPreferences = wx.getStorageSync('userPreferences')
      const dietRecords = wx.getStorageSync('dietRecords')

      if (userProfile && userPreferences) {
        if (userProfile.id !== userPreferences.userId) {
          result.isConsistent = false
          result.issues.push('User profile ID does not match preferences user ID')
        }
      }

      if (userProfile && dietRecords) {
        if (Array.isArray(dietRecords)) {
          const invalidRecords = dietRecords.filter(record => 
            record.userId && record.userId !== userProfile.id
          )
          if (invalidRecords.length > 0) {
            result.isConsistent = false
            result.issues.push(`Found ${invalidRecords.length} diet records with mismatched user ID`)
          }
        }
      }

      // 检查时间戳一致性
      const now = Date.now()
      for (const key of Object.keys(this.validationRules)) {
        const modifiedTime = wx.getStorageSync(`${key}_modified`)
        if (modifiedTime && modifiedTime > now) {
          result.isConsistent = false
          result.issues.push(`Data '${key}' has future modification timestamp`)
        }
      }

    } catch (error) {
      result.isConsistent = false
      result.issues.push(`Consistency check error: ${error.message}`)
    }

    return result
  }

  /**
   * 获取数据类型
   * @param {any} value 值
   * @returns {string} 数据类型
   */
  getDataType(value) {
    if (Array.isArray(value)) {
      return 'array'
    }
    return typeof value
  }

  /**
   * 获取默认值
   * @param {string} field 字段名
   * @param {string} type 数据类型
   * @returns {any} 默认值
   */
  getDefaultValue(field, type) {
    const defaults = {
      id: () => `default_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      nickname: () => '用户',
      userId: () => wx.getStorageSync('userProfile')?.id || 'unknown',
      date: () => new Date().toISOString().split('T')[0],
      meals: () => [],
      cuisineTypes: () => [],
      allergies: () => [],
      dietaryRestrictions: () => []
    }

    if (defaults[field]) {
      return defaults[field]()
    }

    switch (type) {
      case 'string':
        return ''
      case 'number':
        return 0
      case 'boolean':
        return false
      case 'array':
        return []
      case 'object':
        return {}
      default:
        return null
    }
  }

  /**
   * 类型转换
   * @param {any} value 原值
   * @param {string} targetType 目标类型
   * @returns {any} 转换后的值
   */
  convertType(value, targetType) {
    try {
      switch (targetType) {
        case 'string':
          return String(value)
        case 'number':
          const num = Number(value)
          return isNaN(num) ? null : num
        case 'boolean':
          return Boolean(value)
        case 'array':
          return Array.isArray(value) ? value : [value]
        case 'object':
          return typeof value === 'object' ? value : {}
        default:
          return null
      }
    } catch (error) {
      return null
    }
  }

  /**
   * 生成数据完整性报告
   * @returns {Object} 完整性报告
   */
  generateIntegrityReport() {
    const validation = this.validateAllData()
    const consistency = this.checkDataConsistency()
    
    return {
      timestamp: Date.now(),
      validation,
      consistency,
      recommendations: this.generateRecommendations(validation, consistency)
    }
  }

  /**
   * 生成修复建议
   * @param {Object} validation 验证结果
   * @param {Object} consistency 一致性结果
   * @returns {Array} 建议列表
   */
  generateRecommendations(validation, consistency) {
    const recommendations = []

    if (!validation.overall) {
      recommendations.push({
        type: 'validation',
        priority: 'high',
        message: '存在数据验证错误，建议运行自动修复',
        action: 'autoRepair'
      })
    }

    if (!consistency.isConsistent) {
      recommendations.push({
        type: 'consistency',
        priority: 'medium',
        message: '数据一致性检查发现问题，建议检查数据关联',
        action: 'checkConsistency'
      })
    }

    if (validation.summary.warnings > 0) {
      recommendations.push({
        type: 'warning',
        priority: 'low',
        message: `发现${validation.summary.warnings}个警告，建议关注`,
        action: 'reviewWarnings'
      })
    }

    return recommendations
  }

  /**
   * 添加自定义验证规则
   * @param {string} key 数据键
   * @param {Object} rules 验证规则
   */
  addValidationRules(key, rules) {
    this.validationRules[key] = {
      ...this.validationRules[key],
      ...rules
    }
  }

  /**
   * 获取验证统计
   * @returns {Object} 统计信息
   */
  getValidationStats() {
    const validation = this.validateAllData()
    const consistency = this.checkDataConsistency()
    
    return {
      totalDataItems: validation.summary.total,
      validItems: validation.summary.valid,
      invalidItems: validation.summary.invalid,
      warnings: validation.summary.warnings,
      consistencyIssues: consistency.issues.length,
      overallHealth: validation.overall && consistency.isConsistent ? 'good' : 'needs_attention'
    }
  }
}

// 创建全局数据验证器实例
const dataValidator = new DataValidator()

module.exports = dataValidator