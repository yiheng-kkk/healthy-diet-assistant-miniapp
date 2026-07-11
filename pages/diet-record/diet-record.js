// pages/diet-record/diet-record.js
const util = require('../../utils/util')
const NutritionCalculator = require('../../utils/nutritionCalculator')
const IngredientService = require('../../services/ingredientService')
const InteractionUtils = require('../../utils/interactionUtils')

Page({
  data: {
    selectedDate: '',
    selectedMealIndex: 0,
    selectedMealTime: '',
    mealTypes: ['早餐', '午餐', '晚餐', '加餐'],
    mealTypeValues: ['breakfast', 'lunch', 'dinner', 'snack'],
    ingredients: [],
    totalNutrition: {
      calories: 0,
      protein: 0,
      fat: 0,
      carbohydrates: 0,
      fiber: 0,
      vitaminC: 0,
      calcium: 0,
      iron: 0
    },
    notes: '',
    showTimeSelector: false,
    isCalculating: false
  },

  onLoad(options) {
    this.initPage(options)
  },

  // 初始化页面
  initPage(options) {
    const today = util.getToday()
    const currentTime = new Date()
    const timeString = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`
    
    this.setData({
      selectedDate: today,
      selectedMealTime: timeString,
      mode: options.mode || 'add' // 'add', 'edit', 'copy'
    })

    // 根据当前时间智能选择餐次
    this.autoSelectMealType()

    // 编辑模式 - 加载现有记录
    if (options.mode === 'edit' && options.id) {
      this.loadExistingRecord(options.id)
      wx.setNavigationBarTitle({ title: '编辑饮食记录' })
    }

    // 复制模式 - 加载复制数据
    if (options.mode === 'copy' && options.data) {
      try {
        const copyData = JSON.parse(decodeURIComponent(options.data))
        this.loadCopyData(copyData)
        wx.setNavigationBarTitle({ title: '复制饮食记录' })
      } catch (error) {
        console.error('解析复制数据失败:', error)
      }
    }

    // 如果是从推荐页面跳转过来
    if (options.from === 'recommendation' && options.data) {
      try {
        const recommendationData = JSON.parse(options.data)
        this.addRecommendationData(recommendationData)
      } catch (error) {
        console.error('解析推荐数据失败:', error)
      }
    }

    // 如果是从营养查询页面跳转过来
    if (options.from === 'nutrition-query' && options.ingredient) {
      try {
        const ingredientData = JSON.parse(options.ingredient)
        this.addIngredientFromQuery(ingredientData)
      } catch (error) {
        console.error('解析食材数据失败:', error)
      }
    }
  },

  // 根据当前时间自动选择餐次
  autoSelectMealType() {
    const currentHour = new Date().getHours()
    let mealIndex = 0

    if (currentHour >= 6 && currentHour < 10) {
      mealIndex = 0 // 早餐
    } else if (currentHour >= 11 && currentHour < 14) {
      mealIndex = 1 // 午餐
    } else if (currentHour >= 17 && currentHour < 21) {
      mealIndex = 2 // 晚餐
    } else {
      mealIndex = 3 // 加餐
    }

    this.setData({
      selectedMealIndex: mealIndex
    })
  },

  // 添加推荐数据
  addRecommendationData(data) {
    // 根据推荐的餐次设置选中的餐次
    const mealTypeMap = {
      '早餐': 0,
      '午餐': 1,
      '晚餐': 2,
      '加餐': 3
    }
    
    const mealIndex = mealTypeMap[data.mealType] || 0
    this.setData({
      selectedMealIndex: mealIndex
    })

    // 添加推荐的食材（模拟数据）
    const ingredient = {
      id: util.generateId(),
      name: data.dishName,
      quantity: 100,
      calories: data.calories || 0,
      protein: data.protein || 0,
      fat: 0,
      carbs: 0
    }

    this.addIngredientToList(ingredient)
  },

  // 日期改变
  onDateChange(e) {
    this.setData({
      selectedDate: e.detail.value
    })
  },

  // 餐次改变
  onMealChange(e) {
    this.setData({
      selectedMealIndex: parseInt(e.detail.value)
    })
  },

  // 时间改变
  onTimeChange(e) {
    this.setData({
      selectedMealTime: e.detail.value
    })
  },

  // 显示时间选择器
  showTimePicker() {
    this.setData({
      showTimeSelector: true
    })
  },

  // 隐藏时间选择器
  hideTimePicker() {
    this.setData({
      showTimeSelector: false
    })
  },

  // 添加食材
  addIngredient() {
    wx.navigateTo({
      url: '/pages/nutrition-query/nutrition-query?from=record'
    })
  },

  // 添加食材到列表
  addIngredientToList(ingredient) {
    const ingredients = [...this.data.ingredients, ingredient]
    this.setData({ ingredients })
    this.calculateTotalNutrition()
  },

  // 从营养查询页面添加食材
  addIngredientFromQuery(ingredientData) {
    const ingredient = {
      id: util.generateId(),
      ingredientId: ingredientData.id,
      name: ingredientData.name,
      quantity: 100, // 默认100g
      baseCalories: ingredientData.nutrition.calories || 0,
      baseProtein: ingredientData.nutrition.protein || 0,
      baseFat: ingredientData.nutrition.fat || 0,
      baseCarbs: ingredientData.nutrition.carbohydrates || 0,
      baseFiber: ingredientData.nutrition.fiber || 0,
      baseVitaminC: ingredientData.nutrition.vitaminC || 0,
      baseCalcium: ingredientData.nutrition.calcium || 0,
      baseIron: ingredientData.nutrition.iron || 0,
      // 计算实际营养成分（基于100g）
      calories: ingredientData.nutrition.calories || 0,
      protein: ingredientData.nutrition.protein || 0,
      fat: ingredientData.nutrition.fat || 0,
      carbohydrates: ingredientData.nutrition.carbohydrates || 0,
      fiber: ingredientData.nutrition.fiber || 0,
      vitaminC: ingredientData.nutrition.vitaminC || 0,
      calcium: ingredientData.nutrition.calcium || 0,
      iron: ingredientData.nutrition.iron || 0
    }

    this.addIngredientToList(ingredient)
  },

  // 增加数量
  increaseQuantity(e) {
    const { id } = e.currentTarget.dataset
    this.updateIngredientQuantity(id, 10)
  },

  // 减少数量
  decreaseQuantity(e) {
    const { id } = e.currentTarget.dataset
    this.updateIngredientQuantity(id, -10)
  },

  // 数量改变
  onQuantityChange(e) {
    const { id } = e.currentTarget.dataset
    const quantity = parseInt(e.detail.value) || 0
    this.updateIngredientQuantity(id, quantity, true)
  },

  // 更新食材数量
  updateIngredientQuantity(id, change, isAbsolute = false) {
    this.setData({ isCalculating: true })
    
    const ingredients = this.data.ingredients.map(item => {
      if (item.id === id) {
        const newQuantity = isAbsolute ? change : item.quantity + change
        const quantity = Math.max(0, newQuantity)
        
        // 重新计算营养成分
        const ratio = quantity / 100 // 基于100g的比例
        return {
          ...item,
          quantity,
          calories: Math.round(item.baseCalories * ratio * 10) / 10,
          protein: Math.round(item.baseProtein * ratio * 10) / 10,
          fat: Math.round(item.baseFat * ratio * 10) / 10,
          carbohydrates: Math.round(item.baseCarbs * ratio * 10) / 10,
          fiber: Math.round(item.baseFiber * ratio * 10) / 10,
          vitaminC: Math.round(item.baseVitaminC * ratio * 10) / 10,
          calcium: Math.round(item.baseCalcium * ratio * 10) / 10,
          iron: Math.round(item.baseIron * ratio * 10) / 10
        }
      }
      return item
    })

    this.setData({ ingredients })
    
    // 延迟计算以提供实时反馈
    setTimeout(() => {
      this.calculateTotalNutrition()
      this.setData({ isCalculating: false })
    }, 100)
  },

  // 删除食材
  removeIngredient(e) {
    const { id } = e.currentTarget.dataset
    const ingredients = this.data.ingredients.filter(item => item.id !== id)
    this.setData({ ingredients })
    this.calculateTotalNutrition()
  },

  // 计算总营养
  calculateTotalNutrition() {
    const totalNutrition = this.data.ingredients.reduce((total, item) => {
      return {
        calories: total.calories + (item.calories || 0),
        protein: total.protein + (item.protein || 0),
        fat: total.fat + (item.fat || 0),
        carbohydrates: total.carbohydrates + (item.carbohydrates || 0),
        fiber: total.fiber + (item.fiber || 0),
        vitaminC: total.vitaminC + (item.vitaminC || 0),
        calcium: total.calcium + (item.calcium || 0),
        iron: total.iron + (item.iron || 0)
      }
    }, { 
      calories: 0, 
      protein: 0, 
      fat: 0, 
      carbohydrates: 0,
      fiber: 0,
      vitaminC: 0,
      calcium: 0,
      iron: 0
    })

    // 保留合适的小数位数
    Object.keys(totalNutrition).forEach(key => {
      if (key === 'calories') {
        totalNutrition[key] = Math.round(totalNutrition[key])
      } else {
        totalNutrition[key] = Math.round(totalNutrition[key] * 10) / 10
      }
    })

    this.setData({ totalNutrition })

    // 触发营养分析
    this.analyzeNutrition(totalNutrition)
  },

  // 营养分析
  analyzeNutrition(nutrition) {
    // 计算热量分布
    const calorieDistribution = NutritionCalculator.calculateCalorieDistribution(nutrition)
    
    // 计算营养密度评分
    const densityScore = NutritionCalculator.calculateNutrientDensityScore(nutrition)

    this.setData({
      calorieDistribution,
      nutritionDensityScore: densityScore
    })
  },

  // 备注改变
  onNotesChange(e) {
    this.setData({
      notes: e.detail.value
    })
  },

  // 保存记录
  async saveRecord() {
    if (this.data.ingredients.length === 0) {
      InteractionUtils.showFeedback('warning', '请至少添加一种食材')
      return
    }

    // 验证数据
    const validation = this.validateRecordData()
    if (!validation.isValid) {
      InteractionUtils.showFeedback('error', validation.errors[0])
      return
    }

    // 触觉反馈
    InteractionUtils.hapticFeedback('light')
    
    const loadingManager = InteractionUtils.createLoadingManager()
    loadingManager.show(this.data.mode === 'edit' ? '更新中...' : '保存中...')

    try {
      const recordData = {
        date: this.data.selectedDate,
        mealType: this.data.mealTypeValues[this.data.selectedMealIndex],
        mealTypeName: this.data.mealTypes[this.data.selectedMealIndex],
        mealTime: this.data.selectedMealTime,
        ingredients: this.data.ingredients.map(item => ({
          ingredientId: item.ingredientId || item.id,
          ingredientName: item.name,
          weight: item.quantity,
          nutrition: {
            calories: item.calories,
            protein: item.protein,
            fat: item.fat,
            carbohydrates: item.carbohydrates,
            fiber: item.fiber,
            vitaminC: item.vitaminC,
            calcium: item.calcium,
            iron: item.iron
          }
        })),
        totalNutrition: this.data.totalNutrition,
        calorieDistribution: this.data.calorieDistribution,
        nutritionDensityScore: this.data.nutritionDensityScore,
        notes: this.data.notes,
        source: 'manual'
      }

      const existingRecords = util.getStorage('dietRecords', [])

      if (this.data.mode === 'edit' && this.data.recordId) {
        // 编辑模式 - 更新现有记录
        const recordIndex = existingRecords.findIndex(r => r.id === this.data.recordId)
        if (recordIndex > -1) {
          existingRecords[recordIndex] = {
            ...existingRecords[recordIndex],
            ...recordData,
            updatedAt: new Date().toISOString()
          }
          util.setStorage('dietRecords', existingRecords)
          
          wx.hideLoading()
          util.showSuccess('记录更新成功')
        } else {
          throw new Error('记录不存在')
        }
      } else {
        // 新增模式 - 创建新记录
        const newRecord = {
          ...recordData,
          id: util.generateId(),
          createdAt: new Date().toISOString()
        }
        existingRecords.push(newRecord)
        util.setStorage('dietRecords', existingRecords)
        
        loadingManager.hide()
        InteractionUtils.showFeedback('success', '记录保存成功')
        InteractionUtils.hapticFeedback('medium')

        // 触发页面刷新事件
        this.triggerEvent('recordSaved', newRecord)
      }

      // 返回上一页
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)

    } catch (error) {
      loadingManager.hide()
      console.error('保存记录失败:', error)
      InteractionUtils.handleError(error, '保存记录')
    }
  },

  // 验证记录数据
  validateRecordData() {
    const errors = []

    if (!this.data.selectedDate) {
      errors.push('请选择日期')
    }

    if (this.data.selectedMealIndex < 0 || this.data.selectedMealIndex >= this.data.mealTypes.length) {
      errors.push('请选择有效的餐次')
    }

    if (this.data.ingredients.length === 0) {
      errors.push('请至少添加一种食材')
    }

    // 验证食材数据
    this.data.ingredients.forEach((ingredient, index) => {
      if (!ingredient.name || ingredient.name.trim().length === 0) {
        errors.push(`食材${index + 1}名称不能为空`)
      }
      if (!ingredient.quantity || ingredient.quantity <= 0) {
        errors.push(`食材${index + 1}数量必须大于0`)
      }
    })

    if (this.data.totalNutrition.calories <= 0) {
      errors.push('总热量必须大于0')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  },

  // 快速添加常用食材
  async addCommonIngredient(ingredientName) {
    try {
      wx.showLoading({ title: '添加中...' })
      
      const result = await IngredientService.searchIngredients(ingredientName, {
        limit: 1,
        showLoading: false
      })

      if (result.success && result.data.ingredients.length > 0) {
        const ingredient = result.data.ingredients[0]
        this.addIngredientFromQuery(ingredient)
        util.showSuccess(`已添加${ingredient.name}`)
      } else {
        util.showError('未找到该食材')
      }
    } catch (error) {
      console.error('添加常用食材失败:', error)
      util.showError('添加失败，请重试')
    } finally {
      wx.hideLoading()
    }
  },

  // 清空所有食材
  clearAllIngredients() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有已添加的食材吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            ingredients: [],
            totalNutrition: {
              calories: 0,
              protein: 0,
              fat: 0,
              carbohydrates: 0,
              fiber: 0,
              vitaminC: 0,
              calcium: 0,
              iron: 0
            }
          })
          util.showSuccess('已清空所有食材')
        }
      }
    })
  },

  // 加载现有记录（编辑模式）
  async loadExistingRecord(recordId) {
    try {
      const existingRecords = util.getStorage('dietRecords', [])
      const record = existingRecords.find(r => r.id === recordId)
      
      if (!record) {
        util.showError('记录不存在')
        wx.navigateBack()
        return
      }

      // 设置记录ID用于更新
      this.setData({ recordId })

      // 加载记录数据
      this.loadRecordData(record)
      
    } catch (error) {
      console.error('加载记录失败:', error)
      util.showError('加载失败，请重试')
    }
  },

  // 加载复制数据
  loadCopyData(copyData) {
    if (copyData.ingredients) {
      this.loadIngredientsData(copyData.ingredients)
    }
    
    if (copyData.mealType) {
      const mealIndex = this.data.mealTypeValues.indexOf(copyData.mealType)
      if (mealIndex > -1) {
        this.setData({ selectedMealIndex: mealIndex })
      }
    }
    
    if (copyData.notes) {
      this.setData({ notes: copyData.notes })
    }
  },

  // 加载记录数据
  loadRecordData(record) {
    // 设置基本信息
    this.setData({
      selectedDate: record.date,
      selectedMealTime: record.mealTime || this.data.selectedMealTime,
      notes: record.notes || ''
    })

    // 设置餐次
    const mealIndex = this.data.mealTypeValues.indexOf(record.mealType)
    if (mealIndex > -1) {
      this.setData({ selectedMealIndex: mealIndex })
    }

    // 加载食材数据
    if (record.ingredients && record.ingredients.length > 0) {
      this.loadIngredientsData(record.ingredients)
    }
  },

  // 加载食材数据
  loadIngredientsData(ingredientsData) {
    const ingredients = ingredientsData.map(item => {
      const weight = item.weight || item.quantity || 100
      const nutrition = item.nutrition || {}
      
      return {
        id: util.generateId(),
        ingredientId: item.ingredientId || item.id,
        name: item.ingredientName || item.name,
        quantity: weight,
        baseCalories: (nutrition.calories || 0) / (weight / 100),
        baseProtein: (nutrition.protein || 0) / (weight / 100),
        baseFat: (nutrition.fat || 0) / (weight / 100),
        baseCarbs: (nutrition.carbohydrates || 0) / (weight / 100),
        baseFiber: (nutrition.fiber || 0) / (weight / 100),
        baseVitaminC: (nutrition.vitaminC || 0) / (weight / 100),
        baseCalcium: (nutrition.calcium || 0) / (weight / 100),
        baseIron: (nutrition.iron || 0) / (weight / 100),
        calories: nutrition.calories || 0,
        protein: nutrition.protein || 0,
        fat: nutrition.fat || 0,
        carbohydrates: nutrition.carbohydrates || 0,
        fiber: nutrition.fiber || 0,
        vitaminC: nutrition.vitaminC || 0,
        calcium: nutrition.calcium || 0,
        iron: nutrition.iron || 0
      }
    })

    this.setData({ ingredients })
    this.calculateTotalNutrition()
  },

  // 复制上一餐记录
  async copyLastMeal() {
    try {
      const existingRecords = util.getStorage('dietRecords', [])
      if (existingRecords.length === 0) {
        util.showError('没有历史记录可复制')
        return
      }

      // 找到最近的同餐次记录
      const currentMealType = this.data.mealTypeValues[this.data.selectedMealIndex]
      const sameMealRecords = existingRecords.filter(record => 
        record.mealType === currentMealType
      ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

      if (sameMealRecords.length === 0) {
        util.showError('没有相同餐次的历史记录')
        return
      }

      const lastRecord = sameMealRecords[0]
      
      wx.showModal({
        title: '复制记录',
        content: `确定要复制${lastRecord.mealTypeName}的记录吗？`,
        success: (res) => {
          if (res.confirm) {
            this.loadIngredientsData(lastRecord.ingredients)
            util.showSuccess('记录复制成功')
          }
        }
      })
    } catch (error) {
      console.error('复制记录失败:', error)
      util.showError('复制失败，请重试')
    }
  }
})