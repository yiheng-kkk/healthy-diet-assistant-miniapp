// models/validators/userValidator.js
// 用户数据验证函数

/**
 * 用户数据验证器
 * 提供各种用户数据的验证功能
 */
class UserValidator {
  
  /**
   * 验证微信openid格式
   * @param {string} openid 微信openid
   * @returns {object} 验证结果
   */
  static validateOpenid(openid) {
    if (!openid || typeof openid !== 'string') {
      return { isValid: false, message: 'openid不能为空' }
    }
    
    if (openid.length < 20 || openid.length > 32) {
      return { isValid: false, message: 'openid格式不正确' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证昵称
   * @param {string} nickname 用户昵称
   * @returns {object} 验证结果
   */
  static validateNickname(nickname) {
    if (!nickname || typeof nickname !== 'string') {
      return { isValid: false, message: '昵称不能为空' }
    }
    
    if (nickname.length < 1 || nickname.length > 20) {
      return { isValid: false, message: '昵称长度应在1-20个字符之间' }
    }
    
    // 检查是否包含特殊字符
    const invalidChars = /[<>\"'&]/
    if (invalidChars.test(nickname)) {
      return { isValid: false, message: '昵称不能包含特殊字符' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证性别
   * @param {number} gender 性别 (0-未知, 1-男, 2-女)
   * @returns {object} 验证结果
   */
  static validateGender(gender) {
    if (gender === null || gender === undefined) {
      return { isValid: true } // 性别可以为空
    }
    
    if (![0, 1, 2].includes(gender)) {
      return { isValid: false, message: '性别值无效' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证年龄
   * @param {number} age 年龄
   * @returns {object} 验证结果
   */
  static validateAge(age) {
    if (age === null || age === undefined) {
      return { isValid: true } // 年龄可以为空
    }
    
    if (!Number.isInteger(age) || age < 1 || age > 120) {
      return { isValid: false, message: '年龄应在1-120岁之间' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证身高
   * @param {number} height 身高(cm)
   * @returns {object} 验证结果
   */
  static validateHeight(height) {
    if (height === null || height === undefined) {
      return { isValid: true } // 身高可以为空
    }
    
    if (typeof height !== 'number' || height < 50 || height > 250) {
      return { isValid: false, message: '身高应在50-250cm之间' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证体重
   * @param {number} weight 体重(kg)
   * @returns {object} 验证结果
   */
  static validateWeight(weight) {
    if (weight === null || weight === undefined) {
      return { isValid: true } // 体重可以为空
    }
    
    if (typeof weight !== 'number' || weight < 20 || weight > 300) {
      return { isValid: false, message: '体重应在20-300kg之间' }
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
      return { isValid: false, message: '手机号格式不正确' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证邮箱
   * @param {string} email 邮箱地址
   * @returns {object} 验证结果
   */
  static validateEmail(email) {
    if (!email) {
      return { isValid: true } // 邮箱可以为空
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return { isValid: false, message: '邮箱格式不正确' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证活动水平
   * @param {string} activityLevel 活动水平
   * @returns {object} 验证结果
   */
  static validateActivityLevel(activityLevel) {
    const validLevels = ['sedentary', 'light', 'moderate', 'active', 'very_active']
    
    if (!validLevels.includes(activityLevel)) {
      return { isValid: false, message: '活动水平值无效' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证健康目标
   * @param {string} healthGoal 健康目标
   * @returns {object} 验证结果
   */
  static validateHealthGoal(healthGoal) {
    const validGoals = ['lose_weight', 'gain_weight', 'maintain', 'muscle_gain']
    
    if (!validGoals.includes(healthGoal)) {
      return { isValid: false, message: '健康目标值无效' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证饮食限制数组
   * @param {Array} dietaryRestrictions 饮食限制数组
   * @returns {object} 验证结果
   */
  static validateDietaryRestrictions(dietaryRestrictions) {
    if (!Array.isArray(dietaryRestrictions)) {
      return { isValid: false, message: '饮食限制应为数组格式' }
    }
    
    const validRestrictions = [
      'vegetarian', 'vegan', 'gluten_free', 'dairy_free', 
      'nut_free', 'soy_free', 'egg_free', 'fish_free', 
      'shellfish_free', 'low_sodium', 'low_sugar', 'keto'
    ]
    
    for (const restriction of dietaryRestrictions) {
      if (!validRestrictions.includes(restriction)) {
        return { isValid: false, message: `无效的饮食限制: ${restriction}` }
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证过敏信息数组
   * @param {Array} allergies 过敏信息数组
   * @returns {object} 验证结果
   */
  static validateAllergies(allergies) {
    if (!Array.isArray(allergies)) {
      return { isValid: false, message: '过敏信息应为数组格式' }
    }
    
    // 检查每个过敏项是否为有效字符串
    for (const allergy of allergies) {
      if (typeof allergy !== 'string' || allergy.length === 0) {
        return { isValid: false, message: '过敏信息格式不正确' }
      }
      
      if (allergy.length > 50) {
        return { isValid: false, message: '单个过敏信息不能超过50个字符' }
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证营养目标
   * @param {object} nutritionGoals 营养目标对象
   * @returns {object} 验证结果
   */
  static validateNutritionGoals(nutritionGoals) {
    if (!nutritionGoals || typeof nutritionGoals !== 'object') {
      return { isValid: false, message: '营养目标应为对象格式' }
    }
    
    const validKeys = ['calories', 'protein', 'carbs', 'fat', 'fiber', 'sodium']
    const ranges = {
      calories: { min: 800, max: 5000 },
      protein: { min: 10, max: 300 },
      carbs: { min: 50, max: 800 },
      fat: { min: 20, max: 200 },
      fiber: { min: 10, max: 100 },
      sodium: { min: 500, max: 5000 }
    }
    
    for (const [key, value] of Object.entries(nutritionGoals)) {
      if (!validKeys.includes(key)) {
        return { isValid: false, message: `无效的营养目标字段: ${key}` }
      }
      
      if (value !== null && value !== undefined) {
        if (typeof value !== 'number' || value < 0) {
          return { isValid: false, message: `${key}应为非负数` }
        }
        
        const range = ranges[key]
        if (value < range.min || value > range.max) {
          return { isValid: false, message: `${key}应在${range.min}-${range.max}之间` }
        }
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证用餐偏好
   * @param {object} mealPreferences 用餐偏好对象
   * @returns {object} 验证结果
   */
  static validateMealPreferences(mealPreferences) {
    if (!mealPreferences || typeof mealPreferences !== 'object') {
      return { isValid: false, message: '用餐偏好应为对象格式' }
    }
    
    const validKeys = ['breakfast', 'lunch', 'dinner', 'snacks']
    
    for (const [key, value] of Object.entries(mealPreferences)) {
      if (!validKeys.includes(key)) {
        return { isValid: false, message: `无效的用餐偏好字段: ${key}` }
      }
      
      if (typeof value !== 'boolean') {
        return { isValid: false, message: `${key}应为布尔值` }
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证完整的用户数据
   * @param {object} userData 用户数据对象
   * @returns {object} 验证结果
   */
  static validateUserData(userData) {
    const errors = []
    
    // 必填字段验证
    const openidResult = this.validateOpenid(userData.openid)
    if (!openidResult.isValid) {
      errors.push(openidResult.message)
    }
    
    // 可选字段验证
    if (userData.nickname !== undefined) {
      const nicknameResult = this.validateNickname(userData.nickname)
      if (!nicknameResult.isValid) {
        errors.push(nicknameResult.message)
      }
    }
    
    if (userData.gender !== undefined) {
      const genderResult = this.validateGender(userData.gender)
      if (!genderResult.isValid) {
        errors.push(genderResult.message)
      }
    }
    
    if (userData.age !== undefined) {
      const ageResult = this.validateAge(userData.age)
      if (!ageResult.isValid) {
        errors.push(ageResult.message)
      }
    }
    
    if (userData.height !== undefined) {
      const heightResult = this.validateHeight(userData.height)
      if (!heightResult.isValid) {
        errors.push(heightResult.message)
      }
    }
    
    if (userData.weight !== undefined) {
      const weightResult = this.validateWeight(userData.weight)
      if (!weightResult.isValid) {
        errors.push(weightResult.message)
      }
    }
    
    if (userData.phone !== undefined) {
      const phoneResult = this.validatePhone(userData.phone)
      if (!phoneResult.isValid) {
        errors.push(phoneResult.message)
      }
    }
    
    if (userData.email !== undefined) {
      const emailResult = this.validateEmail(userData.email)
      if (!emailResult.isValid) {
        errors.push(emailResult.message)
      }
    }
    
    if (userData.activityLevel !== undefined) {
      const activityResult = this.validateActivityLevel(userData.activityLevel)
      if (!activityResult.isValid) {
        errors.push(activityResult.message)
      }
    }
    
    if (userData.healthGoal !== undefined) {
      const goalResult = this.validateHealthGoal(userData.healthGoal)
      if (!goalResult.isValid) {
        errors.push(goalResult.message)
      }
    }
    
    if (userData.dietaryRestrictions !== undefined) {
      const restrictionsResult = this.validateDietaryRestrictions(userData.dietaryRestrictions)
      if (!restrictionsResult.isValid) {
        errors.push(restrictionsResult.message)
      }
    }
    
    if (userData.allergies !== undefined) {
      const allergiesResult = this.validateAllergies(userData.allergies)
      if (!allergiesResult.isValid) {
        errors.push(allergiesResult.message)
      }
    }
    
    if (userData.nutritionGoals !== undefined) {
      const goalsResult = this.validateNutritionGoals(userData.nutritionGoals)
      if (!goalsResult.isValid) {
        errors.push(goalsResult.message)
      }
    }
    
    if (userData.mealPreferences !== undefined) {
      const preferencesResult = this.validateMealPreferences(userData.mealPreferences)
      if (!preferencesResult.isValid) {
        errors.push(preferencesResult.message)
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors
    }
  }

  /**
   * 验证用户更新数据（不包含openid等不可更新字段）
   * @param {object} updateData 更新数据对象
   * @returns {object} 验证结果
   */
  static validateUpdateData(updateData) {
    // 不允许更新的字段
    const forbiddenFields = ['id', 'openid', 'unionid', 'createdAt', 'isActive']
    
    for (const field of forbiddenFields) {
      if (updateData[field] !== undefined) {
        return { isValid: false, message: `不允许更新字段: ${field}` }
      }
    }
    
    // 使用通用验证逻辑，但跳过openid验证
    const tempData = { openid: 'temp_openid', ...updateData }
    const result = this.validateUserData(tempData)
    
    return result
  }
}

module.exports = UserValidator