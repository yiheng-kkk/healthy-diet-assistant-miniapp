// utils/formValidator.js
// 表单验证工具

/**
 * 表单验证器
 * 提供各种表单字段的验证功能
 */
class FormValidator {

  /**
   * 验证必填字段
   * @param {any} value 字段值
   * @param {string} fieldName 字段名称
   * @returns {object} 验证结果
   */
  static validateRequired(value, fieldName = '字段') {
    if (value === null || value === undefined || value === '') {
      return {
        isValid: false,
        message: `${fieldName}不能为空`
      }
    }
    
    if (typeof value === 'string' && value.trim().length === 0) {
      return {
        isValid: false,
        message: `${fieldName}不能为空`
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证字符串长度
   * @param {string} value 字符串值
   * @param {number} minLength 最小长度
   * @param {number} maxLength 最大长度
   * @param {string} fieldName 字段名称
   * @returns {object} 验证结果
   */
  static validateStringLength(value, minLength = 0, maxLength = Infinity, fieldName = '字段') {
    if (typeof value !== 'string') {
      return {
        isValid: false,
        message: `${fieldName}必须是字符串`
      }
    }

    const length = value.trim().length

    if (length < minLength) {
      return {
        isValid: false,
        message: `${fieldName}长度不能少于${minLength}个字符`
      }
    }

    if (length > maxLength) {
      return {
        isValid: false,
        message: `${fieldName}长度不能超过${maxLength}个字符`
      }
    }

    return { isValid: true }
  }

  /**
   * 验证数字范围
   * @param {number} value 数字值
   * @param {number} min 最小值
   * @param {number} max 最大值
   * @param {string} fieldName 字段名称
   * @returns {object} 验证结果
   */
  static validateNumberRange(value, min = -Infinity, max = Infinity, fieldName = '字段') {
    if (typeof value !== 'number' || isNaN(value)) {
      return {
        isValid: false,
        message: `${fieldName}必须是有效数字`
      }
    }

    if (value < min) {
      return {
        isValid: false,
        message: `${fieldName}不能小于${min}`
      }
    }

    if (value > max) {
      return {
        isValid: false,
        message: `${fieldName}不能大于${max}`
      }
    }

    return { isValid: true }
  }

  /**
   * 验证整数
   * @param {number} value 数字值
   * @param {string} fieldName 字段名称
   * @returns {object} 验证结果
   */
  static validateInteger(value, fieldName = '字段') {
    if (!Number.isInteger(value)) {
      return {
        isValid: false,
        message: `${fieldName}必须是整数`
      }
    }

    return { isValid: true }
  }

  /**
   * 验证手机号
   * @param {string} phone 手机号
   * @returns {object} 验证结果
   */
  static validatePhone(phone) {
    if (!phone) {
      return { isValid: true } // 手机号可以为空
    }

    const phoneRegex = /^1[3-9]\d{9}$/
    if (!phoneRegex.test(phone)) {
      return {
        isValid: false,
        message: '手机号格式不正确'
      }
    }

    return { isValid: true }
  }

  /**
   * 验证邮箱
   * @param {string} email 邮箱
   * @returns {object} 验证结果
   */
  static validateEmail(email) {
    if (!email) {
      return { isValid: true } // 邮箱可以为空
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return {
        isValid: false,
        message: '邮箱格式不正确'
      }
    }

    return { isValid: true }
  }

  /**
   * 验证年龄
   * @param {number} age 年龄
   * @returns {object} 验证结果
   */
  static validateAge(age) {
    const requiredResult = this.validateRequired(age, '年龄')
    if (!requiredResult.isValid) {
      return requiredResult
    }

    const integerResult = this.validateInteger(age, '年龄')
    if (!integerResult.isValid) {
      return integerResult
    }

    return this.validateNumberRange(age, 1, 120, '年龄')
  }

  /**
   * 验证身高
   * @param {number} height 身高(cm)
   * @returns {object} 验证结果
   */
  static validateHeight(height) {
    const requiredResult = this.validateRequired(height, '身高')
    if (!requiredResult.isValid) {
      return requiredResult
    }

    return this.validateNumberRange(height, 50, 250, '身高')
  }

  /**
   * 验证体重
   * @param {number} weight 体重(kg)
   * @returns {object} 验证结果
   */
  static validateWeight(weight) {
    const requiredResult = this.validateRequired(weight, '体重')
    if (!requiredResult.isValid) {
      return requiredResult
    }

    return this.validateNumberRange(weight, 20, 300, '体重')
  }

  /**
   * 验证性别
   * @param {number} gender 性别
   * @returns {object} 验证结果
   */
  static validateGender(gender) {
    const requiredResult = this.validateRequired(gender, '性别')
    if (!requiredResult.isValid) {
      return requiredResult
    }

    if (![1, 2].includes(gender)) {
      return {
        isValid: false,
        message: '请选择有效的性别'
      }
    }

    return { isValid: true }
  }

  /**
   * 验证活动水平
   * @param {string} activityLevel 活动水平
   * @returns {object} 验证结果
   */
  static validateActivityLevel(activityLevel) {
    const requiredResult = this.validateRequired(activityLevel, '活动水平')
    if (!requiredResult.isValid) {
      return requiredResult
    }

    const validLevels = ['sedentary', 'light', 'moderate', 'active', 'very_active']
    if (!validLevels.includes(activityLevel)) {
      return {
        isValid: false,
        message: '请选择有效的活动水平'
      }
    }

    return { isValid: true }
  }

  /**
   * 验证健康目标
   * @param {string} healthGoal 健康目标
   * @returns {object} 验证结果
   */
  static validateHealthGoal(healthGoal) {
    const requiredResult = this.validateRequired(healthGoal, '健康目标')
    if (!requiredResult.isValid) {
      return requiredResult
    }

    const validGoals = ['lose_weight', 'gain_weight', 'maintain', 'muscle_gain']
    if (!validGoals.includes(healthGoal)) {
      return {
        isValid: false,
        message: '请选择有效的健康目标'
      }
    }

    return { isValid: true }
  }

  /**
   * 验证数组字段
   * @param {Array} array 数组
   * @param {string} fieldName 字段名称
   * @param {number} maxLength 最大长度
   * @returns {object} 验证结果
   */
  static validateArray(array, fieldName = '数组', maxLength = Infinity) {
    if (!Array.isArray(array)) {
      return {
        isValid: false,
        message: `${fieldName}必须是数组格式`
      }
    }

    if (array.length > maxLength) {
      return {
        isValid: false,
        message: `${fieldName}数量不能超过${maxLength}个`
      }
    }

    return { isValid: true }
  }

  /**
   * 验证营养目标
   * @param {object} nutritionGoals 营养目标
   * @returns {object} 验证结果
   */
  static validateNutritionGoals(nutritionGoals) {
    if (!nutritionGoals || typeof nutritionGoals !== 'object') {
      return {
        isValid: false,
        message: '营养目标必须是对象格式'
      }
    }

    const ranges = {
      calories: { min: 800, max: 5000, name: '热量' },
      protein: { min: 10, max: 300, name: '蛋白质' },
      carbs: { min: 50, max: 800, name: '碳水化合物' },
      fat: { min: 20, max: 200, name: '脂肪' },
      fiber: { min: 10, max: 100, name: '纤维' },
      sodium: { min: 500, max: 5000, name: '钠' }
    }

    for (const [key, range] of Object.entries(ranges)) {
      const value = nutritionGoals[key]
      
      if (value !== null && value !== undefined) {
        if (typeof value !== 'number' || value < 0) {
          return {
            isValid: false,
            message: `${range.name}目标必须是非负数`
          }
        }
        
        if (value < range.min || value > range.max) {
          return {
            isValid: false,
            message: `${range.name}目标应在${range.min}-${range.max}之间`
          }
        }
      }
    }

    return { isValid: true }
  }

  /**
   * 验证用户资料表单
   * @param {object} formData 表单数据
   * @returns {object} 验证结果
   */
  static validateUserProfile(formData) {
    const errors = {}

    // 昵称验证
    if (formData.nickname !== undefined) {
      const nicknameResult = this.validateStringLength(formData.nickname, 1, 20, '昵称')
      if (!nicknameResult.isValid) {
        errors.nickname = nicknameResult.message
      }
    }

    // 性别验证
    if (formData.gender !== undefined && formData.gender !== 0) {
      const genderResult = this.validateGender(formData.gender)
      if (!genderResult.isValid) {
        errors.gender = genderResult.message
      }
    }

    // 年龄验证
    if (formData.age !== undefined) {
      const ageResult = this.validateAge(formData.age)
      if (!ageResult.isValid) {
        errors.age = ageResult.message
      }
    }

    // 身高验证
    if (formData.height !== undefined) {
      const heightResult = this.validateHeight(formData.height)
      if (!heightResult.isValid) {
        errors.height = heightResult.message
      }
    }

    // 体重验证
    if (formData.weight !== undefined) {
      const weightResult = this.validateWeight(formData.weight)
      if (!weightResult.isValid) {
        errors.weight = weightResult.message
      }
    }

    // 手机号验证
    if (formData.phone !== undefined) {
      const phoneResult = this.validatePhone(formData.phone)
      if (!phoneResult.isValid) {
        errors.phone = phoneResult.message
      }
    }

    // 活动水平验证
    if (formData.activityLevel !== undefined) {
      const activityResult = this.validateActivityLevel(formData.activityLevel)
      if (!activityResult.isValid) {
        errors.activityLevel = activityResult.message
      }
    }

    // 健康目标验证
    if (formData.healthGoal !== undefined) {
      const goalResult = this.validateHealthGoal(formData.healthGoal)
      if (!goalResult.isValid) {
        errors.healthGoal = goalResult.message
      }
    }

    // 饮食限制验证
    if (formData.dietaryRestrictions !== undefined) {
      const restrictionsResult = this.validateArray(formData.dietaryRestrictions, '饮食限制', 10)
      if (!restrictionsResult.isValid) {
        errors.dietaryRestrictions = restrictionsResult.message
      }
    }

    // 过敏信息验证
    if (formData.allergies !== undefined) {
      const allergiesResult = this.validateArray(formData.allergies, '过敏信息', 20)
      if (!allergiesResult.isValid) {
        errors.allergies = allergiesResult.message
      }
    }

    // 营养目标验证
    if (formData.nutritionGoals !== undefined) {
      const nutritionResult = this.validateNutritionGoals(formData.nutritionGoals)
      if (!nutritionResult.isValid) {
        errors.nutritionGoals = nutritionResult.message
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    }
  }

  /**
   * 验证单个字段
   * @param {string} fieldName 字段名
   * @param {any} value 字段值
   * @param {object} rules 验证规则
   * @returns {object} 验证结果
   */
  static validateField(fieldName, value, rules = {}) {
    const {
      required = false,
      type = 'string',
      minLength = 0,
      maxLength = Infinity,
      min = -Infinity,
      max = Infinity,
      pattern = null,
      custom = null
    } = rules

    // 必填验证
    if (required) {
      const requiredResult = this.validateRequired(value, fieldName)
      if (!requiredResult.isValid) {
        return requiredResult
      }
    }

    // 如果值为空且非必填，跳过其他验证
    if (!required && (value === null || value === undefined || value === '')) {
      return { isValid: true }
    }

    // 类型验证
    switch (type) {
      case 'string':
        const lengthResult = this.validateStringLength(value, minLength, maxLength, fieldName)
        if (!lengthResult.isValid) {
          return lengthResult
        }
        break

      case 'number':
        const rangeResult = this.validateNumberRange(value, min, max, fieldName)
        if (!rangeResult.isValid) {
          return rangeResult
        }
        break

      case 'integer':
        const integerResult = this.validateInteger(value, fieldName)
        if (!integerResult.isValid) {
          return integerResult
        }
        
        const intRangeResult = this.validateNumberRange(value, min, max, fieldName)
        if (!intRangeResult.isValid) {
          return intRangeResult
        }
        break

      case 'email':
        const emailResult = this.validateEmail(value)
        if (!emailResult.isValid) {
          return emailResult
        }
        break

      case 'phone':
        const phoneResult = this.validatePhone(value)
        if (!phoneResult.isValid) {
          return phoneResult
        }
        break

      case 'array':
        const arrayResult = this.validateArray(value, fieldName, max)
        if (!arrayResult.isValid) {
          return arrayResult
        }
        break
    }

    // 正则表达式验证
    if (pattern && typeof value === 'string') {
      const regex = new RegExp(pattern)
      if (!regex.test(value)) {
        return {
          isValid: false,
          message: `${fieldName}格式不正确`
        }
      }
    }

    // 自定义验证
    if (custom && typeof custom === 'function') {
      const customResult = custom(value, fieldName)
      if (!customResult.isValid) {
        return customResult
      }
    }

    return { isValid: true }
  }

  /**
   * 批量验证字段
   * @param {object} data 数据对象
   * @param {object} rules 验证规则对象
   * @returns {object} 验证结果
   */
  static validateFields(data, rules) {
    const errors = {}

    for (const [fieldName, fieldRules] of Object.entries(rules)) {
      const value = data[fieldName]
      const result = this.validateField(fieldName, value, fieldRules)
      
      if (!result.isValid) {
        errors[fieldName] = result.message
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    }
  }

  /**
   * 创建验证规则
   * @param {object} options 规则选项
   * @returns {object} 验证规则
   */
  static createRules(options = {}) {
    return {
      required: options.required || false,
      type: options.type || 'string',
      minLength: options.minLength || 0,
      maxLength: options.maxLength || Infinity,
      min: options.min || -Infinity,
      max: options.max || Infinity,
      pattern: options.pattern || null,
      custom: options.custom || null
    }
  }

  /**
   * 获取用户资料验证规则
   * @returns {object} 验证规则对象
   */
  static getUserProfileRules() {
    return {
      nickname: this.createRules({
        required: true,
        type: 'string',
        minLength: 1,
        maxLength: 20
      }),
      gender: this.createRules({
        required: true,
        type: 'integer',
        min: 1,
        max: 2
      }),
      age: this.createRules({
        required: true,
        type: 'integer',
        min: 1,
        max: 120
      }),
      height: this.createRules({
        required: true,
        type: 'number',
        min: 50,
        max: 250
      }),
      weight: this.createRules({
        required: true,
        type: 'number',
        min: 20,
        max: 300
      }),
      phone: this.createRules({
        required: false,
        type: 'phone'
      }),
      activityLevel: this.createRules({
        required: true,
        type: 'string',
        custom: (value) => this.validateActivityLevel(value)
      }),
      healthGoal: this.createRules({
        required: true,
        type: 'string',
        custom: (value) => this.validateHealthGoal(value)
      })
    }
  }
}

module.exports = FormValidator