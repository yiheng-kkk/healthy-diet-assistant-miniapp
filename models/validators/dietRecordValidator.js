// models/validators/dietRecordValidator.js
// 饮食记录数据验证器

/**
 * 饮食记录数据验证器
 * 提供饮食记录数据的验证功能
 */
class DietRecordValidator {
  
  /**
   * 验证用户ID
   * @param {string} userId 用户ID
   * @returns {object} 验证结果
   */
  static validateUserId(userId) {
    if (!userId || typeof userId !== 'string') {
      return { isValid: false, message: '用户ID不能为空' }
    }
    
    if (userId.trim().length === 0) {
      return { isValid: false, message: '用户ID不能为空' }
    }
    
    if (userId.length > 50) {
      return { isValid: false, message: '用户ID长度不能超过50个字符' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证记录日期
   * @param {string} date 日期字符串 YYYY-MM-DD
   * @returns {object} 验证结果
   */
  static validateDate(date) {
    if (!date || typeof date !== 'string') {
      return { isValid: false, message: '记录日期不能为空' }
    }
    
    // 验证日期格式
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(date)) {
      return { isValid: false, message: '日期格式不正确，应为YYYY-MM-DD' }
    }
    
    // 验证日期有效性
    const dateObj = new Date(date)
    if (isNaN(dateObj.getTime())) {
      return { isValid: false, message: '无效的日期' }
    }
    
    // 验证日期不能是未来日期
    const today = new Date()
    today.setHours(23, 59, 59, 999) // 设置为今天的最后一刻
    if (dateObj > today) {
      return { isValid: false, message: '记录日期不能是未来日期' }
    }
    
    // 验证日期不能太久远（比如不能超过5年前）
    const fiveYearsAgo = new Date()
    fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5)
    if (dateObj < fiveYearsAgo) {
      return { isValid: false, message: '记录日期不能超过5年前' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证餐次类型
   * @param {string} mealType 餐次类型
   * @returns {object} 验证结果
   */
  static validateMealType(mealType) {
    if (!mealType || typeof mealType !== 'string') {
      return { isValid: false, message: '餐次类型不能为空' }
    }
    
    const validMealTypes = ['breakfast', 'lunch', 'dinner', 'snack']
    if (!validMealTypes.includes(mealType)) {
      return { isValid: false, message: '无效的餐次类型，应为: breakfast, lunch, dinner, snack' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证用餐时间
   * @param {string} mealTime 用餐时间 HH:MM
   * @returns {object} 验证结果
   */
  static validateMealTime(mealTime) {
    if (!mealTime) {
      return { isValid: true } // 用餐时间可以为空
    }
    
    if (typeof mealTime !== 'string') {
      return { isValid: false, message: '用餐时间应为字符串格式' }
    }
    
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
    if (!timeRegex.test(mealTime)) {
      return { isValid: false, message: '用餐时间格式不正确，应为HH:MM' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证食材列表
   * @param {Array} ingredients 食材列表
   * @returns {object} 验证结果
   */
  static validateIngredients(ingredients) {
    if (!Array.isArray(ingredients)) {
      return { isValid: false, message: '食材列表应为数组格式' }
    }
    
    if (ingredients.length === 0) {
      return { isValid: false, message: '至少需要添加一种食材' }
    }
    
    if (ingredients.length > 50) {
      return { isValid: false, message: '单餐食材数量不能超过50种' }
    }
    
    // 验证每个食材
    for (let i = 0; i < ingredients.length; i++) {
      const ingredient = ingredients[i]
      const ingredientResult = this.validateSingleIngredient(ingredient, i)
      if (!ingredientResult.isValid) {
        return ingredientResult
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证单个食材
   * @param {object} ingredient 食材对象
   * @param {number} index 食材索引
   * @returns {object} 验证结果
   */
  static validateSingleIngredient(ingredient, index) {
    if (!ingredient || typeof ingredient !== 'object') {
      return { isValid: false, message: `食材${index + 1}应为对象格式` }
    }
    
    // 验证食材ID
    if (!ingredient.ingredientId || typeof ingredient.ingredientId !== 'string') {
      return { isValid: false, message: `食材${index + 1}缺少有效的ID` }
    }
    
    // 验证食材名称
    if (!ingredient.ingredientName || typeof ingredient.ingredientName !== 'string') {
      return { isValid: false, message: `食材${index + 1}缺少有效的名称` }
    }
    
    if (ingredient.ingredientName.length > 100) {
      return { isValid: false, message: `食材${index + 1}名称长度不能超过100个字符` }
    }
    
    // 验证重量
    if (typeof ingredient.weight !== 'number' || ingredient.weight <= 0) {
      return { isValid: false, message: `食材${index + 1}重量应为正数` }
    }
    
    if (ingredient.weight > 10000) {
      return { isValid: false, message: `食材${index + 1}重量不能超过10000g` }
    }
    
    // 验证营养数据
    if (!ingredient.nutrition || typeof ingredient.nutrition !== 'object') {
      return { isValid: false, message: `食材${index + 1}缺少营养数据` }
    }
    
    // 验证基本营养素
    const requiredNutrients = ['calories', 'protein', 'fat', 'carbohydrates']
    for (const nutrient of requiredNutrients) {
      if (typeof ingredient.nutrition[nutrient] !== 'number' || ingredient.nutrition[nutrient] < 0) {
        return { isValid: false, message: `食材${index + 1}的${nutrient}数据无效` }
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证心情
   * @param {string} mood 心情
   * @returns {object} 验证结果
   */
  static validateMood(mood) {
    if (mood === null || mood === undefined) {
      return { isValid: true } // 心情可以为空
    }
    
    if (typeof mood !== 'string') {
      return { isValid: false, message: '心情应为字符串格式' }
    }
    
    const validMoods = ['happy', 'neutral', 'sad', 'stressed']
    if (!validMoods.includes(mood)) {
      return { isValid: false, message: '无效的心情值，应为: happy, neutral, sad, stressed' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证饥饿程度
   * @param {number} hungerLevel 饥饿程度 1-5
   * @returns {object} 验证结果
   */
  static validateHungerLevel(hungerLevel) {
    if (hungerLevel === null || hungerLevel === undefined) {
      return { isValid: true } // 饥饿程度可以为空
    }
    
    if (!Number.isInteger(hungerLevel) || hungerLevel < 1 || hungerLevel > 5) {
      return { isValid: false, message: '饥饿程度应为1-5的整数' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证满足程度
   * @param {number} satisfactionLevel 满足程度 1-5
   * @returns {object} 验证结果
   */
  static validateSatisfactionLevel(satisfactionLevel) {
    if (satisfactionLevel === null || satisfactionLevel === undefined) {
      return { isValid: true } // 满足程度可以为空
    }
    
    if (!Number.isInteger(satisfactionLevel) || satisfactionLevel < 1 || satisfactionLevel > 5) {
      return { isValid: false, message: '满足程度应为1-5的整数' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证备注
   * @param {string} notes 备注
   * @returns {object} 验证结果
   */
  static validateNotes(notes) {
    if (!notes) {
      return { isValid: true } // 备注可以为空
    }
    
    if (typeof notes !== 'string') {
      return { isValid: false, message: '备注应为字符串格式' }
    }
    
    if (notes.length > 1000) {
      return { isValid: false, message: '备注长度不能超过1000个字符' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证用餐地点
   * @param {string} location 用餐地点
   * @returns {object} 验证结果
   */
  static validateLocation(location) {
    if (!location) {
      return { isValid: true } // 用餐地点可以为空
    }
    
    if (typeof location !== 'string') {
      return { isValid: false, message: '用餐地点应为字符串格式' }
    }
    
    if (location.length > 200) {
      return { isValid: false, message: '用餐地点长度不能超过200个字符' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证用餐伙伴
   * @param {Array} companions 用餐伙伴数组
   * @returns {object} 验证结果
   */
  static validateCompanions(companions) {
    if (!companions) {
      return { isValid: true } // 用餐伙伴可以为空
    }
    
    if (!Array.isArray(companions)) {
      return { isValid: false, message: '用餐伙伴应为数组格式' }
    }
    
    if (companions.length > 20) {
      return { isValid: false, message: '用餐伙伴数量不能超过20个' }
    }
    
    for (let i = 0; i < companions.length; i++) {
      const companion = companions[i]
      if (typeof companion !== 'string' || companion.trim().length === 0) {
        return { isValid: false, message: `用餐伙伴${i + 1}应为非空字符串` }
      }
      
      if (companion.length > 50) {
        return { isValid: false, message: `用餐伙伴${i + 1}名称长度不能超过50个字符` }
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证图片数组
   * @param {Array} images 图片URL数组
   * @returns {object} 验证结果
   */
  static validateImages(images) {
    if (!images) {
      return { isValid: true } // 图片可以为空
    }
    
    if (!Array.isArray(images)) {
      return { isValid: false, message: '图片应为数组格式' }
    }
    
    if (images.length > 10) {
      return { isValid: false, message: '图片数量不能超过10张' }
    }
    
    for (let i = 0; i < images.length; i++) {
      const image = images[i]
      if (typeof image !== 'string' || image.trim().length === 0) {
        return { isValid: false, message: `图片${i + 1}URL应为非空字符串` }
      }
      
      // 简单的URL格式验证
      const urlPattern = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i
      if (!urlPattern.test(image)) {
        return { isValid: false, message: `图片${i + 1}URL格式不正确` }
      }
    }
    
    return { isValid: true }
  }

  /**
   * 验证饮水量
   * @param {number} waterIntake 饮水量(ml)
   * @returns {object} 验证结果
   */
  static validateWaterIntake(waterIntake) {
    if (waterIntake === null || waterIntake === undefined) {
      return { isValid: true } // 饮水量可以为空
    }
    
    if (typeof waterIntake !== 'number' || waterIntake < 0) {
      return { isValid: false, message: '饮水量应为非负数' }
    }
    
    if (waterIntake > 10000) {
      return { isValid: false, message: '饮水量不能超过10000ml' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证运动时间
   * @param {number} exerciseMinutes 运动时间(分钟)
   * @returns {object} 验证结果
   */
  static validateExerciseMinutes(exerciseMinutes) {
    if (exerciseMinutes === null || exerciseMinutes === undefined) {
      return { isValid: true } // 运动时间可以为空
    }
    
    if (typeof exerciseMinutes !== 'number' || exerciseMinutes < 0) {
      return { isValid: false, message: '运动时间应为非负数' }
    }
    
    if (exerciseMinutes > 1440) { // 24小时 = 1440分钟
      return { isValid: false, message: '运动时间不能超过1440分钟' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证睡眠时间
   * @param {number} sleepHours 睡眠时间(小时)
   * @returns {object} 验证结果
   */
  static validateSleepHours(sleepHours) {
    if (sleepHours === null || sleepHours === undefined) {
      return { isValid: true } // 睡眠时间可以为空
    }
    
    if (typeof sleepHours !== 'number' || sleepHours < 0 || sleepHours > 24) {
      return { isValid: false, message: '睡眠时间应在0-24小时之间' }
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
    
    if (typeof weight !== 'number' || weight <= 0 || weight > 500) {
      return { isValid: false, message: '体重应在0-500kg之间' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证记录来源
   * @param {string} source 记录来源
   * @returns {object} 验证结果
   */
  static validateSource(source) {
    if (!source) {
      return { isValid: true } // 来源可以为空，会使用默认值
    }
    
    if (typeof source !== 'string') {
      return { isValid: false, message: '记录来源应为字符串格式' }
    }
    
    const validSources = ['manual', 'imported', 'recommended', 'api']
    if (!validSources.includes(source)) {
      return { isValid: false, message: '无效的记录来源' }
    }
    
    return { isValid: true }
  }

  /**
   * 验证完整的饮食记录数据
   * @param {object} recordData 饮食记录数据
   * @returns {object} 验证结果
   */
  static validateDietRecordData(recordData) {
    const errors = []
    
    // 必填字段验证
    const userIdResult = this.validateUserId(recordData.userId)
    if (!userIdResult.isValid) {
      errors.push(userIdResult.message)
    }
    
    const dateResult = this.validateDate(recordData.date)
    if (!dateResult.isValid) {
      errors.push(dateResult.message)
    }
    
    const mealTypeResult = this.validateMealType(recordData.mealType)
    if (!mealTypeResult.isValid) {
      errors.push(mealTypeResult.message)
    }
    
    const ingredientsResult = this.validateIngredients(recordData.ingredients)
    if (!ingredientsResult.isValid) {
      errors.push(ingredientsResult.message)
    }
    
    // 可选字段验证
    if (recordData.mealTime !== undefined) {
      const mealTimeResult = this.validateMealTime(recordData.mealTime)
      if (!mealTimeResult.isValid) {
        errors.push(mealTimeResult.message)
      }
    }
    
    if (recordData.mood !== undefined) {
      const moodResult = this.validateMood(recordData.mood)
      if (!moodResult.isValid) {
        errors.push(moodResult.message)
      }
    }
    
    if (recordData.hungerLevel !== undefined) {
      const hungerResult = this.validateHungerLevel(recordData.hungerLevel)
      if (!hungerResult.isValid) {
        errors.push(hungerResult.message)
      }
    }
    
    if (recordData.satisfactionLevel !== undefined) {
      const satisfactionResult = this.validateSatisfactionLevel(recordData.satisfactionLevel)
      if (!satisfactionResult.isValid) {
        errors.push(satisfactionResult.message)
      }
    }
    
    if (recordData.notes !== undefined) {
      const notesResult = this.validateNotes(recordData.notes)
      if (!notesResult.isValid) {
        errors.push(notesResult.message)
      }
    }
    
    if (recordData.location !== undefined) {
      const locationResult = this.validateLocation(recordData.location)
      if (!locationResult.isValid) {
        errors.push(locationResult.message)
      }
    }
    
    if (recordData.companions !== undefined) {
      const companionsResult = this.validateCompanions(recordData.companions)
      if (!companionsResult.isValid) {
        errors.push(companionsResult.message)
      }
    }
    
    if (recordData.images !== undefined) {
      const imagesResult = this.validateImages(recordData.images)
      if (!imagesResult.isValid) {
        errors.push(imagesResult.message)
      }
    }
    
    if (recordData.waterIntake !== undefined) {
      const waterResult = this.validateWaterIntake(recordData.waterIntake)
      if (!waterResult.isValid) {
        errors.push(waterResult.message)
      }
    }
    
    if (recordData.exerciseMinutes !== undefined) {
      const exerciseResult = this.validateExerciseMinutes(recordData.exerciseMinutes)
      if (!exerciseResult.isValid) {
        errors.push(exerciseResult.message)
      }
    }
    
    if (recordData.sleepHours !== undefined) {
      const sleepResult = this.validateSleepHours(recordData.sleepHours)
      if (!sleepResult.isValid) {
        errors.push(sleepResult.message)
      }
    }
    
    if (recordData.weight !== undefined) {
      const weightResult = this.validateWeight(recordData.weight)
      if (!weightResult.isValid) {
        errors.push(weightResult.message)
      }
    }
    
    if (recordData.source !== undefined) {
      const sourceResult = this.validateSource(recordData.source)
      if (!sourceResult.isValid) {
        errors.push(sourceResult.message)
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors
    }
  }

  /**
   * 验证饮食记录更新数据
   * @param {object} updateData 更新数据
   * @returns {object} 验证结果
   */
  static validateUpdateData(updateData) {
    // 不允许更新的字段
    const forbiddenFields = ['id', 'userId', 'date', 'mealType', 'createdAt', 'version']
    
    for (const field of forbiddenFields) {
      if (updateData[field] !== undefined) {
        return { isValid: false, message: `不允许更新字段: ${field}` }
      }
    }
    
    // 验证允许更新的字段
    const errors = []
    
    if (updateData.mealTime !== undefined) {
      const result = this.validateMealTime(updateData.mealTime)
      if (!result.isValid) errors.push(result.message)
    }
    
    if (updateData.mood !== undefined) {
      const result = this.validateMood(updateData.mood)
      if (!result.isValid) errors.push(result.message)
    }
    
    if (updateData.hungerLevel !== undefined) {
      const result = this.validateHungerLevel(updateData.hungerLevel)
      if (!result.isValid) errors.push(result.message)
    }
    
    if (updateData.satisfactionLevel !== undefined) {
      const result = this.validateSatisfactionLevel(updateData.satisfactionLevel)
      if (!result.isValid) errors.push(result.message)
    }
    
    if (updateData.notes !== undefined) {
      const result = this.validateNotes(updateData.notes)
      if (!result.isValid) errors.push(result.message)
    }
    
    if (updateData.location !== undefined) {
      const result = this.validateLocation(updateData.location)
      if (!result.isValid) errors.push(result.message)
    }
    
    if (updateData.companions !== undefined) {
      const result = this.validateCompanions(updateData.companions)
      if (!result.isValid) errors.push(result.message)
    }
    
    if (updateData.images !== undefined) {
      const result = this.validateImages(updateData.images)
      if (!result.isValid) errors.push(result.message)
    }
    
    if (updateData.waterIntake !== undefined) {
      const result = this.validateWaterIntake(updateData.waterIntake)
      if (!result.isValid) errors.push(result.message)
    }
    
    if (updateData.exerciseMinutes !== undefined) {
      const result = this.validateExerciseMinutes(updateData.exerciseMinutes)
      if (!result.isValid) errors.push(result.message)
    }
    
    if (updateData.sleepHours !== undefined) {
      const result = this.validateSleepHours(updateData.sleepHours)
      if (!result.isValid) errors.push(result.message)
    }
    
    if (updateData.weight !== undefined) {
      const result = this.validateWeight(updateData.weight)
      if (!result.isValid) errors.push(result.message)
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors
    }
  }
}

module.exports = DietRecordValidator