// models/User.js
// 用户数据模型定义

/**
 * 用户数据模型
 * 用于定义用户的基本信息、健康状况和饮食偏好
 */
class User {
  constructor(data = {}) {
    // 基本信息
    this.id = data.id || null
    this.openid = data.openid || '' // 微信用户唯一标识
    this.unionid = data.unionid || '' // 微信开放平台唯一标识
    this.nickname = data.nickname || ''
    this.avatar = data.avatar || ''
    this.gender = data.gender || 0 // 0-未知, 1-男, 2-女
    this.phone = data.phone || ''
    this.email = data.email || ''
    
    // 健康信息
    this.age = data.age || null
    this.height = data.height || null // 身高(cm)
    this.weight = data.weight || null // 体重(kg)
    this.bmi = data.bmi || null // BMI指数
    this.activityLevel = data.activityLevel || 'moderate' // 活动水平: sedentary, light, moderate, active, very_active
    this.healthGoal = data.healthGoal || 'maintain' // 健康目标: lose_weight, gain_weight, maintain, muscle_gain
    
    // 饮食偏好
    this.dietaryRestrictions = data.dietaryRestrictions || [] // 饮食限制: vegetarian, vegan, gluten_free, dairy_free, etc.
    this.allergies = data.allergies || [] // 过敏信息
    this.dislikedFoods = data.dislikedFoods || [] // 不喜欢的食物
    this.preferredCuisines = data.preferredCuisines || [] // 偏好菜系
    this.mealPreferences = data.mealPreferences || {
      breakfast: true,
      lunch: true,
      dinner: true,
      snacks: false
    }
    
    // 营养目标 (每日)
    this.nutritionGoals = data.nutritionGoals || {
      calories: null, // 目标热量
      protein: null, // 目标蛋白质(g)
      carbs: null, // 目标碳水化合物(g)
      fat: null, // 目标脂肪(g)
      fiber: null, // 目标纤维(g)
      sodium: null // 目标钠(mg)
    }
    
    // 系统字段
    this.isActive = data.isActive !== undefined ? data.isActive : true
    this.createdAt = data.createdAt || new Date()
    this.updatedAt = data.updatedAt || new Date()
    this.lastLoginAt = data.lastLoginAt || null
    this.profileCompleted = data.profileCompleted || false // 资料是否完善
  }

  /**
   * 转换为数据库存储格式
   */
  toDocument() {
    return {
      openid: this.openid,
      unionid: this.unionid,
      nickname: this.nickname,
      avatar: this.avatar,
      gender: this.gender,
      phone: this.phone,
      email: this.email,
      age: this.age,
      height: this.height,
      weight: this.weight,
      bmi: this.bmi,
      activityLevel: this.activityLevel,
      healthGoal: this.healthGoal,
      dietaryRestrictions: this.dietaryRestrictions,
      allergies: this.allergies,
      dislikedFoods: this.dislikedFoods,
      preferredCuisines: this.preferredCuisines,
      mealPreferences: this.mealPreferences,
      nutritionGoals: this.nutritionGoals,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      lastLoginAt: this.lastLoginAt,
      profileCompleted: this.profileCompleted
    }
  }

  /**
   * 从数据库文档创建用户实例
   */
  static fromDocument(doc) {
    return new User({
      id: doc._id,
      ...doc
    })
  }

  /**
   * 计算BMI
   */
  calculateBMI() {
    if (this.height && this.weight) {
      const heightInMeters = this.height / 100
      this.bmi = Math.round((this.weight / (heightInMeters * heightInMeters)) * 10) / 10
    }
    return this.bmi
  }

  /**
   * 计算每日热量需求 (基础代谢率 + 活动消耗)
   */
  calculateDailyCalorieNeeds() {
    if (!this.age || !this.height || !this.weight || !this.gender) {
      return null
    }

    // 使用Mifflin-St Jeor方程计算基础代谢率(BMR)
    let bmr
    if (this.gender === 1) { // 男性
      bmr = 10 * this.weight + 6.25 * this.height - 5 * this.age + 5
    } else if (this.gender === 2) { // 女性
      bmr = 10 * this.weight + 6.25 * this.height - 5 * this.age - 161
    } else {
      return null
    }

    // 活动系数
    const activityMultipliers = {
      sedentary: 1.2, // 久坐
      light: 1.375, // 轻度活动
      moderate: 1.55, // 中度活动
      active: 1.725, // 高度活动
      very_active: 1.9 // 极高活动
    }

    const multiplier = activityMultipliers[this.activityLevel] || 1.55
    return Math.round(bmr * multiplier)
  }

  /**
   * 根据健康目标调整热量需求
   */
  getAdjustedCalorieGoal() {
    const baseCalories = this.calculateDailyCalorieNeeds()
    if (!baseCalories) return null

    const adjustments = {
      lose_weight: -500, // 减重：每天减少500卡路里
      gain_weight: 500, // 增重：每天增加500卡路里
      maintain: 0, // 维持：不调整
      muscle_gain: 300 // 增肌：每天增加300卡路里
    }

    const adjustment = adjustments[this.healthGoal] || 0
    return baseCalories + adjustment
  }

  /**
   * 检查资料完整性
   */
  checkProfileCompleteness() {
    const requiredFields = [
      'nickname', 'age', 'height', 'weight', 'gender', 
      'activityLevel', 'healthGoal'
    ]
    
    const isComplete = requiredFields.every(field => {
      const value = this[field]
      return value !== null && value !== undefined && value !== ''
    })
    
    this.profileCompleted = isComplete
    return isComplete
  }

  /**
   * 更新最后登录时间
   */
  updateLastLogin() {
    this.lastLoginAt = new Date()
    this.updatedAt = new Date()
  }

  /**
   * 更新用户信息
   */
  update(data) {
    // 允许更新的字段
    const allowedFields = [
      'nickname', 'avatar', 'gender', 'phone', 'email',
      'age', 'height', 'weight', 'activityLevel', 'healthGoal',
      'dietaryRestrictions', 'allergies', 'dislikedFoods', 
      'preferredCuisines', 'mealPreferences', 'nutritionGoals'
    ]

    allowedFields.forEach(field => {
      if (data[field] !== undefined) {
        this[field] = data[field]
      }
    })

    // 重新计算BMI
    this.calculateBMI()
    
    // 检查资料完整性
    this.checkProfileCompleteness()
    
    // 更新时间戳
    this.updatedAt = new Date()
  }

  /**
   * 获取用户显示信息（不包含敏感数据）
   */
  getPublicInfo() {
    return {
      id: this.id,
      nickname: this.nickname,
      avatar: this.avatar,
      gender: this.gender,
      age: this.age,
      bmi: this.bmi,
      healthGoal: this.healthGoal,
      profileCompleted: this.profileCompleted,
      createdAt: this.createdAt
    }
  }
}

module.exports = User