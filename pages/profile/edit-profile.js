// pages/profile/edit-profile.js
const UserService = require('../../services/userService')
const WeChatAuthService = require('../../services/wechatAuthService')
const util = require('../../utils/util')

Page({
  data: {
    // 表单数据
    formData: {
      nickname: '',
      avatar: '',
      gender: 0,
      age: null,
      height: null,
      weight: null,
      phone: '',
      activityLevel: 'moderate',
      healthGoal: 'maintain',
      dietaryRestrictions: [],
      allergies: [],
      dislikedFoods: [],
      preferredCuisines: [],
      mealPreferences: {
        breakfast: true,
        lunch: true,
        dinner: true,
        snacks: false
      },
      nutritionGoals: {
        calories: null,
        protein: null,
        carbs: null,
        fat: null,
        fiber: null,
        sodium: null
      }
    },

    // 表单验证错误
    errors: {},

    // 选项数据
    genderOptions: [
      { value: 0, label: '未设置' },
      { value: 1, label: '男' },
      { value: 2, label: '女' }
    ],

    activityLevelOptions: [
      { 
        value: 'sedentary', 
        label: '久坐', 
        description: '很少运动，主要是坐着工作' 
      },
      { 
        value: 'light', 
        label: '轻度活动', 
        description: '每周1-3次轻度运动' 
      },
      { 
        value: 'moderate', 
        label: '中度活动', 
        description: '每周3-5次中等强度运动' 
      },
      { 
        value: 'active', 
        label: '高度活动', 
        description: '每周6-7次高强度运动' 
      },
      { 
        value: 'very_active', 
        label: '极高活动', 
        description: '每天高强度运动或体力劳动' 
      }
    ],

    healthGoalOptions: [
      { 
        value: 'lose_weight', 
        label: '减重', 
        description: '通过合理饮食和运动减少体重' 
      },
      { 
        value: 'gain_weight', 
        label: '增重', 
        description: '健康增重，增加肌肉量' 
      },
      { 
        value: 'maintain', 
        label: '维持', 
        description: '保持当前体重和健康状态' 
      },
      { 
        value: 'muscle_gain', 
        label: '增肌', 
        description: '增加肌肉量，提高身体素质' 
      }
    ],

    dietaryRestrictionOptions: [
      { value: 'vegetarian', label: '素食主义' },
      { value: 'vegan', label: '纯素食' },
      { value: 'gluten_free', label: '无麸质' },
      { value: 'dairy_free', label: '无乳制品' },
      { value: 'nut_free', label: '无坚果' },
      { value: 'low_sodium', label: '低钠' },
      { value: 'low_sugar', label: '低糖' },
      { value: 'keto', label: '生酮饮食' }
    ],

    cuisineOptions: [
      { value: 'chinese', label: '中式' },
      { value: 'western', label: '西式' },
      { value: 'japanese', label: '日式' },
      { value: 'korean', label: '韩式' },
      { value: 'thai', label: '泰式' },
      { value: 'italian', label: '意式' },
      { value: 'indian', label: '印式' },
      { value: 'mediterranean', label: '地中海' }
    ],

    mealPreferenceOptions: [
      { value: 'breakfast', label: '早餐' },
      { value: 'lunch', label: '午餐' },
      { value: 'dinner', label: '晚餐' },
      { value: 'snacks', label: '加餐' }
    ],

    otherNutritionGoals: [
      { field: 'carbs', label: '碳水', unit: 'g' },
      { field: 'fat', label: '脂肪', unit: 'g' },
      { field: 'fiber', label: '纤维', unit: 'g' },
      { field: 'sodium', label: '钠', unit: 'mg' }
    ],

    // 计算数据
    activityLevelIndex: 2, // 默认中度活动
    healthGoalIndex: 2, // 默认维持
    bmiInfo: {},
    recommendedNutrition: {},
    
    // 输入状态
    allergyInput: '',
    dislikeInput: '',
    
    // 页面状态
    isSaving: false,
    isProfileComplete: false,
    originalData: null
  },

  onLoad() {
    this.loadUserProfile()
    this.initAutoSave()
  },

  // 初始化自动保存功能
  initAutoSave() {
    // 创建防抖的自动保存函数
    this.autoSave = util.debounce(async () => {
      if (this.hasUnsavedChanges() && this.validateForm()) {
        try {
          const saveData = this.prepareSaveData()
          await UserService.updateUserProfile(saveData)
          
          // 更新原始数据，标记为已保存
          this.setData({
            originalData: util.deepClone(this.data.formData)
          })
          
          // 显示自动保存提示
          wx.showToast({
            title: '已自动保存',
            icon: 'success',
            duration: 1000
          })
        } catch (error) {
          console.log('自动保存失败:', error)
          // 自动保存失败时不显示错误提示，避免打扰用户
        }
      }
    }, 3000) // 3秒后自动保存
  },

  // 加载用户资料
  async loadUserProfile() {
    try {
      wx.showLoading({ title: '加载中...' })
      
      const result = await UserService.getUserProfile()
      
      if (result.success) {
        const profile = result.profile
        
        // 设置表单数据
        this.setData({
          formData: {
            nickname: profile.nickname || '',
            avatar: profile.avatar || '',
            gender: profile.gender || 0,
            age: profile.age || null,
            height: profile.height || null,
            weight: profile.weight || null,
            phone: profile.phone || '',
            activityLevel: profile.activityLevel || 'moderate',
            healthGoal: profile.healthGoal || 'maintain',
            dietaryRestrictions: profile.dietaryRestrictions || [],
            allergies: profile.allergies || [],
            dislikedFoods: profile.dislikedFoods || [],
            preferredCuisines: profile.preferredCuisines || [],
            mealPreferences: profile.mealPreferences || {
              breakfast: true,
              lunch: true,
              dinner: true,
              snacks: false
            },
            nutritionGoals: profile.nutritionGoals || {
              calories: null,
              protein: null,
              carbs: null,
              fat: null,
              fiber: null,
              sodium: null
            }
          },
          isProfileComplete: result.completeness.isComplete,
          originalData: JSON.parse(JSON.stringify(profile))
        })

        // 设置选择器索引
        this.updatePickerIndexes()
        
        // 计算BMI和推荐营养
        this.calculateBMI()
        this.calculateRecommendedNutrition()
        
        // 计算资料完成度
        this.calculateProfileCompleteness()
      }
      
      wx.hideLoading()
      
    } catch (error) {
      wx.hideLoading()
      console.error('加载用户资料失败:', error)
      util.showError('加载失败，请重试')
    }
  },

  // 更新选择器索引
  updatePickerIndexes() {
    const { activityLevel, healthGoal } = this.data.formData
    
    const activityLevelIndex = this.data.activityLevelOptions.findIndex(
      option => option.value === activityLevel
    )
    const healthGoalIndex = this.data.healthGoalOptions.findIndex(
      option => option.value === healthGoal
    )

    this.setData({
      activityLevelIndex: activityLevelIndex >= 0 ? activityLevelIndex : 2,
      healthGoalIndex: healthGoalIndex >= 0 ? healthGoalIndex : 2
    })
  },

  // 输入框变化处理
  onInputChange(e) {
    const { field } = e.currentTarget.dataset
    const { value } = e.detail
    
    this.setData({
      [`formData.${field}`]: field === 'age' || field === 'height' || field === 'weight' 
        ? (value ? Number(value) : null) 
        : value,
      [`errors.${field}`]: '' // 清除错误信息
    })

    // 如果是身高或体重变化，重新计算BMI和推荐营养
    if (field === 'height' || field === 'weight') {
      this.calculateBMI()
      this.calculateRecommendedNutrition()
    }

    // 重新计算完成度
    this.calculateProfileCompleteness()

    // 触发自动保存
    if (this.autoSave) {
      this.autoSave()
    }
  },

  // 性别选择
  onGenderChange(e) {
    this.setData({
      'formData.gender': parseInt(e.detail.value),
      'errors.gender': ''
    })
    this.calculateRecommendedNutrition()
    this.calculateProfileCompleteness()
    
    // 触发自动保存
    if (this.autoSave) {
      this.autoSave()
    }
  },

  // 活动水平选择
  onActivityLevelChange(e) {
    const index = parseInt(e.detail.value)
    this.setData({
      activityLevelIndex: index,
      'formData.activityLevel': this.data.activityLevelOptions[index].value,
      'errors.activityLevel': ''
    })
    this.calculateRecommendedNutrition()
    this.calculateProfileCompleteness()
    
    // 触发自动保存
    if (this.autoSave) {
      this.autoSave()
    }
  },

  // 健康目标选择
  onHealthGoalChange(e) {
    const index = parseInt(e.detail.value)
    this.setData({
      healthGoalIndex: index,
      'formData.healthGoal': this.data.healthGoalOptions[index].value,
      'errors.healthGoal': ''
    })
    this.calculateRecommendedNutrition()
    this.calculateProfileCompleteness()
    
    // 触发自动保存
    if (this.autoSave) {
      this.autoSave()
    }
  },

  // 饮食限制选择
  onDietaryRestrictionChange(e) {
    const { value } = e.currentTarget.dataset
    const { checked } = e.detail
    const restrictions = [...this.data.formData.dietaryRestrictions]
    
    if (checked) {
      if (!restrictions.includes(value)) {
        restrictions.push(value)
      }
    } else {
      const index = restrictions.indexOf(value)
      if (index > -1) {
        restrictions.splice(index, 1)
      }
    }
    
    this.setData({
      'formData.dietaryRestrictions': restrictions
    })
  },

  // 菜系偏好选择
  onCuisineChange(e) {
    const { value } = e.currentTarget.dataset
    const { checked } = e.detail
    const cuisines = [...this.data.formData.preferredCuisines]
    
    if (checked) {
      if (!cuisines.includes(value)) {
        cuisines.push(value)
      }
    } else {
      const index = cuisines.indexOf(value)
      if (index > -1) {
        cuisines.splice(index, 1)
      }
    }
    
    this.setData({
      'formData.preferredCuisines': cuisines
    })
  },

  // 用餐偏好切换
  onMealPreferenceChange(e) {
    const { value } = e.currentTarget.dataset
    const { value: checked } = e.detail
    
    this.setData({
      [`formData.mealPreferences.${value}`]: checked
    })
  },

  // 过敏信息输入
  onAllergyInput(e) {
    this.setData({
      allergyInput: e.detail.value
    })
  },

  // 添加过敏信息
  async addAllergy() {
    const allergy = this.data.allergyInput.trim()
    
    if (!allergy) {
      util.showError('请输入过敏食物')
      return
    }
    
    if (allergy.length > 20) {
      util.showError('过敏信息不能超过20个字符')
      return
    }
    
    if (this.data.formData.allergies.includes(allergy)) {
      util.showError('该过敏信息已存在')
      return
    }
    
    if (this.data.formData.allergies.length >= 10) {
      util.showError('最多只能添加10个过敏信息')
      return
    }
    
    // 检查是否与不喜欢的食物重复
    if (this.data.formData.dislikedFoods.includes(allergy)) {
      const confirmed = await util.showConfirm(`"${allergy}"已在不喜欢的食物中，是否仍要添加到过敏信息？`)
      if (!confirmed) return
    }
    
    const allergies = [...this.data.formData.allergies, allergy]
    this.setData({
      'formData.allergies': allergies,
      allergyInput: ''
    })
    
    // 重新计算完成度
    this.calculateProfileCompleteness()
    
    util.showSuccess('过敏信息添加成功')
    
    // 触发自动保存
    if (this.autoSave) {
      this.autoSave()
    }
  },

  // 移除过敏信息
  removeAllergy(e) {
    const { index } = e.currentTarget.dataset
    const allergies = [...this.data.formData.allergies]
    allergies.splice(index, 1)
    
    this.setData({
      'formData.allergies': allergies
    })
  },

  // 不喜欢食物输入
  onDislikeInput(e) {
    this.setData({
      dislikeInput: e.detail.value
    })
  },

  // 添加不喜欢的食物
  addDislikedFood() {
    const food = this.data.dislikeInput.trim()
    
    if (!food) {
      util.showError('请输入不喜欢的食物')
      return
    }
    
    if (food.length > 20) {
      util.showError('食物名称不能超过20个字符')
      return
    }
    
    if (this.data.formData.dislikedFoods.includes(food)) {
      util.showError('该食物已存在')
      return
    }
    
    if (this.data.formData.dislikedFoods.length >= 20) {
      util.showError('最多只能添加20个不喜欢的食物')
      return
    }
    
    // 检查是否与过敏信息重复
    if (this.data.formData.allergies.includes(food)) {
      util.showError(`"${food}"已在过敏信息中，无需重复添加`)
      return
    }
    
    const dislikedFoods = [...this.data.formData.dislikedFoods, food]
    this.setData({
      'formData.dislikedFoods': dislikedFoods,
      dislikeInput: ''
    })
    
    // 重新计算完成度
    this.calculateProfileCompleteness()
    
    util.showSuccess('不喜欢的食物添加成功')
    
    // 触发自动保存
    if (this.autoSave) {
      this.autoSave()
    }
  },

  // 移除不喜欢的食物
  removeDislikedFood(e) {
    const { index } = e.currentTarget.dataset
    const dislikedFoods = [...this.data.formData.dislikedFoods]
    dislikedFoods.splice(index, 1)
    
    this.setData({
      'formData.dislikedFoods': dislikedFoods
    })
  },

  // 营养目标输入
  onNutritionGoalChange(e) {
    const { field } = e.currentTarget.dataset
    const { value } = e.detail
    
    this.setData({
      [`formData.nutritionGoals.${field}`]: value ? Number(value) : null
    })
  },

  // 使用推荐值
  useRecommendedValue(e) {
    const { field } = e.currentTarget.dataset
    const recommendedValue = this.data.recommendedNutrition[field]
    
    if (recommendedValue) {
      this.setData({
        [`formData.nutritionGoals.${field}`]: recommendedValue
      })
    }
  },

  // 选择头像
  chooseAvatar() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0]
        this.uploadAvatar(tempFilePath)
      }
    })
  },

  // 上传头像
  async uploadAvatar(filePath) {
    try {
      wx.showLoading({ title: '上传中...' })
      
      // 这里应该调用云存储上传图片
      // 暂时使用本地路径
      this.setData({
        'formData.avatar': filePath
      })
      
      wx.hideLoading()
      util.showSuccess('头像上传成功')
      
    } catch (error) {
      wx.hideLoading()
      console.error('上传头像失败:', error)
      util.showError('上传失败，请重试')
    }
  },

  // 获取手机号
  async getPhoneNumber(e) {
    try {
      if (e.detail.errMsg !== 'getPhoneNumber:ok') {
        return
      }

      const { encryptedData, iv } = e.detail
      const result = await WeChatAuthService.getPhoneNumber(encryptedData, iv)
      
      if (result.success) {
        this.setData({
          'formData.phone': result.data.phoneNumber,
          'errors.phone': ''
        })
        util.showSuccess('手机号获取成功')
      } else {
        util.showError('获取手机号失败')
      }
      
    } catch (error) {
      console.error('获取手机号失败:', error)
      util.showError('获取手机号失败')
    }
  },

  // 计算BMI
  calculateBMI() {
    const { height, weight } = this.data.formData
    
    if (height && weight) {
      const bmi = util.calculateBMI(weight, height)
      const status = util.getBMIStatus(bmi)
      
      this.setData({
        bmiInfo: {
          value: bmi,
          status: status
        }
      })
    } else {
      this.setData({
        bmiInfo: {}
      })
    }
  },

  // 计算推荐营养
  calculateRecommendedNutrition() {
    const { gender, age, height, weight, activityLevel, healthGoal } = this.data.formData
    
    if (!gender || !age || !height || !weight) {
      return
    }

    // 使用Mifflin-St Jeor方程计算BMR
    let bmr
    if (gender === 1) { // 男性
      bmr = 10 * weight + 6.25 * height - 5 * age + 5
    } else if (gender === 2) { // 女性
      bmr = 10 * weight + 6.25 * height - 5 * age - 161
    } else {
      return
    }

    // 活动系数
    const activityMultipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9
    }

    const multiplier = activityMultipliers[activityLevel] || 1.55
    let calories = Math.round(bmr * multiplier)

    // 根据健康目标调整
    const adjustments = {
      lose_weight: -500,
      gain_weight: 500,
      maintain: 0,
      muscle_gain: 300
    }

    calories += adjustments[healthGoal] || 0

    // 计算其他营养素
    const protein = Math.round(weight * 1.2) // 1.2g/kg体重
    const fat = Math.round(calories * 0.25 / 9) // 25%热量来自脂肪
    const carbs = Math.round((calories - protein * 4 - fat * 9) / 4) // 剩余热量来自碳水
    const fiber = Math.round(calories / 1000 * 14) // 每1000kcal 14g纤维
    const sodium = 2300 // 推荐每日钠摄入量

    this.setData({
      recommendedNutrition: {
        calories,
        protein,
        fat,
        carbs,
        fiber,
        sodium
      }
    })
  },

  // 验证表单
  validateForm() {
    const errors = {}
    const { formData } = this.data
    const FormValidator = require('../../utils/formValidator')

    // 使用FormValidator进行验证
    const validationResult = FormValidator.validateUserProfile(formData)
    
    if (!validationResult.isValid) {
      // 将验证错误转换为页面错误格式
      Object.assign(errors, validationResult.errors)
    }

    // 额外的业务逻辑验证
    // 检查营养目标的合理性
    if (formData.nutritionGoals) {
      const { calories, protein } = formData.nutritionGoals
      if (calories && protein && protein * 4 > calories * 0.5) {
        errors.nutritionGoals = '蛋白质目标过高，建议不超过总热量的50%'
      }
    }

    // 检查过敏信息和不喜欢食物的重复
    if (formData.allergies && formData.dislikedFoods) {
      const duplicates = formData.allergies.filter(allergy => 
        formData.dislikedFoods.includes(allergy)
      )
      if (duplicates.length > 0) {
        errors.allergies = `过敏信息与不喜欢食物重复: ${duplicates.join(', ')}`
      }
    }

    this.setData({ errors })
    return Object.keys(errors).length === 0
  },

  // 保存资料
  async saveProfile() {
    if (this.data.isSaving) {
      return
    }

    // 表单验证
    if (!this.validateForm()) {
      util.showError('请检查输入信息')
      return
    }

    try {
      this.setData({ isSaving: true })
      
      // 准备保存的数据，确保数据格式正确
      const saveData = this.prepareSaveData()
      
      const result = await UserService.updateUserProfile(saveData)
      
      if (result.success) {
        util.showSuccess('资料保存成功')
        
        // 更新完成度状态
        this.setData({
          isProfileComplete: result.completeness.isComplete,
          originalData: JSON.parse(JSON.stringify(this.data.formData))
        })

        // 触发页面刷新事件
        this.triggerProfileUpdateEvent()

        // 延迟返回上一页
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        util.showError(result.message || '保存失败，请重试')
      }
      
    } catch (error) {
      console.error('保存资料失败:', error)
      
      // 根据错误类型显示不同的提示
      if (error.message && error.message.includes('网络')) {
        util.showError('网络连接失败，请检查网络后重试')
      } else if (error.message && error.message.includes('验证')) {
        util.showError('数据验证失败，请检查输入信息')
      } else {
        util.showError('保存失败，请重试')
      }
    } finally {
      this.setData({ isSaving: false })
    }
  },

  // 准备保存数据
  prepareSaveData() {
    const { formData } = this.data
    
    // 深拷贝表单数据
    const saveData = util.deepClone(formData)
    
    // 数据清理和格式化
    if (saveData.nickname) {
      saveData.nickname = saveData.nickname.trim()
    }
    
    // 确保数字类型字段的正确性
    if (saveData.age) {
      saveData.age = parseInt(saveData.age)
    }
    if (saveData.height) {
      saveData.height = parseFloat(saveData.height)
    }
    if (saveData.weight) {
      saveData.weight = parseFloat(saveData.weight)
    }
    
    // 清理营养目标中的空值
    if (saveData.nutritionGoals) {
      Object.keys(saveData.nutritionGoals).forEach(key => {
        if (saveData.nutritionGoals[key] === null || saveData.nutritionGoals[key] === '') {
          saveData.nutritionGoals[key] = null
        } else if (typeof saveData.nutritionGoals[key] === 'string') {
          saveData.nutritionGoals[key] = parseFloat(saveData.nutritionGoals[key]) || null
        }
      })
    }
    
    // 去重和清理数组字段
    if (saveData.allergies) {
      saveData.allergies = [...new Set(saveData.allergies.filter(item => item && item.trim()).map(item => item.trim()))]
    }
    if (saveData.dislikedFoods) {
      saveData.dislikedFoods = [...new Set(saveData.dislikedFoods.filter(item => item && item.trim()).map(item => item.trim()))]
    }
    
    return saveData
  },

  // 触发资料更新事件
  triggerProfileUpdateEvent() {
    // 通知其他页面用户资料已更新
    const eventChannel = this.getOpenerEventChannel()
    if (eventChannel) {
      eventChannel.emit('profileUpdated', {
        profile: this.data.formData,
        isComplete: this.data.isProfileComplete
      })
    }
    
    // 发送全局事件
    wx.$emit && wx.$emit('userProfileUpdated', {
      profile: this.data.formData,
      isComplete: this.data.isProfileComplete
    })
  },

  // 页面卸载时检查是否有未保存的更改
  onUnload() {
    if (this.hasUnsavedChanges()) {
      // 这里可以提示用户有未保存的更改
      console.log('有未保存的更改')
    }
  },

  // 检查是否有未保存的更改
  hasUnsavedChanges() {
    if (!this.data.originalData) {
      return false
    }

    return JSON.stringify(this.data.formData) !== JSON.stringify(this.data.originalData)
  },

  // 计算资料完成度
  calculateProfileCompleteness() {
    const { formData } = this.data
    
    // 必填字段定义
    const requiredFields = [
      { field: 'nickname', label: '设置昵称', weight: 10 },
      { field: 'gender', label: '选择性别', weight: 10, check: (value) => value && value !== 0 },
      { field: 'age', label: '填写年龄', weight: 10 },
      { field: 'height', label: '填写身高', weight: 10 },
      { field: 'weight', label: '填写体重', weight: 10 },
      { field: 'activityLevel', label: '选择活动水平', weight: 10 },
      { field: 'healthGoal', label: '设置健康目标', weight: 10 }
    ]
    
    // 可选但重要的字段
    const optionalFields = [
      { field: 'phone', label: '绑定手机号', weight: 5 },
      { field: 'dietaryRestrictions', label: '设置饮食限制', weight: 5, check: (value) => value && value.length > 0 },
      { field: 'preferredCuisines', label: '选择偏好菜系', weight: 5, check: (value) => value && value.length > 0 },
      { field: 'nutritionGoals', label: '设置营养目标', weight: 10, check: (value) => value && value.calories }
    ]
    
    let completedWeight = 0
    let totalWeight = 0
    const missingFields = []
    
    // 检查必填字段
    requiredFields.forEach(fieldInfo => {
      totalWeight += fieldInfo.weight
      const value = formData[fieldInfo.field]
      const isCompleted = fieldInfo.check ? fieldInfo.check(value) : (value !== null && value !== undefined && value !== '')
      
      if (isCompleted) {
        completedWeight += fieldInfo.weight
      } else {
        missingFields.push(fieldInfo)
      }
    })
    
    // 检查可选字段
    optionalFields.forEach(fieldInfo => {
      totalWeight += fieldInfo.weight
      const value = formData[fieldInfo.field]
      const isCompleted = fieldInfo.check ? fieldInfo.check(value) : (value !== null && value !== undefined && value !== '')
      
      if (isCompleted) {
        completedWeight += fieldInfo.weight
      } else {
        missingFields.push(fieldInfo)
      }
    })
    
    const completenessPercentage = Math.round((completedWeight / totalWeight) * 100)
    const isProfileComplete = completenessPercentage >= 80 // 80%以上认为完整
    
    this.setData({
      completenessPercentage,
      isProfileComplete,
      missingFields: missingFields.slice(0, 5) // 只显示前5个缺失项
    })
  }
})