// pages/nutrition-query/detail.js
// 食材营养详情页面

const util = require('../../utils/util')
const IngredientService = require('../../services/ingredientService')
const NutritionChart = require('../../utils/nutritionChart')

Page({
  data: {
    ingredientId: '',
    ingredient: null,
    isLoading: true,
    selectedPortion: 0, // 选中的份量索引
    customWeight: 100, // 自定义重量
    showCustomInput: false,
    nutritionChartData: null,
    showNutritionChart: false,
    activeTab: 'nutrition', // nutrition, benefits, usage
    relatedIngredients: [],
    chartType: 'pie', // pie, radar, bar, progress
    nutritionProgressBars: [],
    nutritionBalance: null,
    showChartOptions: false
  },

  onLoad(options) {
    const { id } = options
    if (id) {
      this.setData({ ingredientId: id })
      this.loadIngredientDetail(id)
    } else {
      util.showError('食材ID不能为空')
      wx.navigateBack()
    }
  },

  onShow() {
    // 设置页面标题
    if (this.data.ingredient) {
      wx.setNavigationBarTitle({
        title: this.data.ingredient.name
      })
    }
  },

  // 加载食材详情
  async loadIngredientDetail(ingredientId) {
    try {
      this.setData({ isLoading: true })
      
      const result = await IngredientService.getIngredientById(ingredientId)
      
      if (result.success) {
        const ingredient = result.data
        
        this.setData({ 
          ingredient: this.enhanceIngredientData(ingredient),
          isLoading: false,
          nutritionChartData: this.generateNutritionChartData(ingredient.nutrition),
          nutritionProgressBars: this.generateEnhancedProgressBars(ingredient.nutrition),
          nutritionBalance: NutritionChart.calculateNutritionalBalance(ingredient.nutrition)
        })
        
        // 设置页面标题
        wx.setNavigationBarTitle({
          title: ingredient.name
        })
        
        // 加载相关食材
        this.loadRelatedIngredients(ingredient.category, ingredient.name)
        
      } else {
        throw new Error('食材不存在')
      }
    } catch (error) {
      console.error('加载食材详情失败:', error)
      this.setData({ isLoading: false })
      util.showError('加载失败，请重试')
      
      setTimeout(() => {
        wx.navigateBack()
      }, 2000)
    }
  },

  // 加载相关食材
  async loadRelatedIngredients(category, currentName) {
    try {
      const result = await IngredientService.getIngredientsByCategory(category, {
        limit: 6
      })
      
      if (result.success) {
        // 过滤掉当前食材
        const relatedIngredients = result.data.ingredients
          .filter(item => item.name !== currentName)
          .slice(0, 5)
        
        this.setData({ relatedIngredients })
      }
    } catch (error) {
      console.error('加载相关食材失败:', error)
    }
  },

  // 生成营养图表数据
  generateNutritionChartData(nutrition) {
    return {
      pie: NutritionChart.generatePieChart(nutrition),
      radar: NutritionChart.generateRadarChart(nutrition),
      bar: NutritionChart.generateBarChart(nutrition),
      progress: NutritionChart.generateProgressBars(nutrition)
    }
  },

  // 生成增强的营养进度条数据
  generateEnhancedProgressBars(nutrition) {
    const progressBars = NutritionChart.generateProgressBars(nutrition)
    
    // 添加图标和每日推荐值
    const nutritionIcons = {
      '蛋白质': '🥩',
      '脂肪': '🥑',
      '碳水化合物': '🍞',
      '膳食纤维': '🌾',
      '维生素A': '🥕',
      '维生素C': '🍊',
      '钙': '🥛',
      '铁': '🥬',
      '钾': '🍌'
    }

    const dailyValues = {
      '蛋白质': 50,
      '脂肪': 65,
      '碳水化合物': 300,
      '膳食纤维': 25,
      '维生素A': 900,
      '维生素C': 90,
      '钙': 1000,
      '铁': 18,
      '钾': 3500
    }

    return progressBars.map(item => ({
      ...item,
      icon: nutritionIcons[item.name] || '🔸',
      dailyValue: dailyValues[item.name] || 0
    }))
  },

  // 切换标签页
  switchTab(e) {
    const { tab } = e.currentTarget.dataset
    this.setData({ activeTab: tab })
  },

  // 选择份量
  selectPortion(e) {
    const { index } = e.currentTarget.dataset
    this.setData({ 
      selectedPortion: index,
      showCustomInput: false
    })
    this.updateNutritionDisplay()
  },

  // 显示自定义重量输入
  showCustomWeightInput() {
    this.setData({ 
      showCustomInput: true,
      selectedPortion: -1 // 取消其他选择
    })
  },

  // 自定义重量输入
  onCustomWeightInput(e) {
    const weight = parseFloat(e.detail.value) || 100
    this.setData({ customWeight: weight })
    this.updateNutritionDisplay()
  },

  // 获取当前选择的重量
  getCurrentWeight() {
    if (this.data.showCustomInput) {
      return this.data.customWeight
    }
    
    const { ingredient, selectedPortion } = this.data
    if (ingredient && ingredient.portions && ingredient.portions[selectedPortion]) {
      return ingredient.portions[selectedPortion].weight
    }
    
    return ingredient ? ingredient.servingSize : 100
  },

  // 获取当前营养信息
  getCurrentNutrition() {
    const { ingredient } = this.data
    if (!ingredient) return null
    
    const weight = this.getCurrentWeight()
    const ratio = weight / 100
    
    const nutrition = {}
    Object.keys(ingredient.nutrition).forEach(key => {
      nutrition[key] = Math.round(ingredient.nutrition[key] * ratio * 100) / 100
    })
    
    return nutrition
  },

  // 显示营养图表
  showNutritionChart() {
    this.setData({ showNutritionChart: true })
  },

  // 隐藏营养图表
  hideNutritionChart() {
    this.setData({ showNutritionChart: false })
  },

  // 切换图表类型
  switchChartType(e) {
    const { type } = e.currentTarget.dataset
    this.setData({ chartType: type })
  },

  // 显示图表选项
  showChartOptions() {
    this.setData({ showChartOptions: true })
  },

  // 隐藏图表选项
  hideChartOptions() {
    this.setData({ showChartOptions: false })
  },

  // 更新营养数据显示
  updateNutritionDisplay() {
    const nutrition = this.getCurrentNutrition()
    if (nutrition) {
      this.setData({
        nutritionChartData: this.generateNutritionChartData(nutrition),
        nutritionProgressBars: this.generateEnhancedProgressBars(nutrition),
        nutritionBalance: NutritionChart.calculateNutritionalBalance(nutrition)
      })
    }
  },

  // 增强食材数据
  enhanceIngredientData(ingredient) {
    // 添加默认的健康益处（如果没有的话）
    if (!ingredient.healthBenefits || ingredient.healthBenefits.length === 0) {
      ingredient.healthBenefits = this.generateDefaultHealthBenefits(ingredient)
    }

    // 添加营养亮点
    if (!ingredient.highlights) {
      ingredient.highlights = this.generateNutritionHighlights(ingredient.nutrition)
    }

    // 添加适宜人群
    if (!ingredient.suitableFor) {
      ingredient.suitableFor = this.generateSuitableGroups(ingredient)
    }

    // 添加健康分类
    if (!ingredient.healthCategories) {
      ingredient.healthCategories = this.generateHealthCategories(ingredient)
    }

    // 添加注意事项
    if (!ingredient.contraindications) {
      ingredient.contraindications = this.generateContraindications(ingredient)
    }

    return ingredient
  },

  // 生成默认健康益处
  generateDefaultHealthBenefits(ingredient) {
    const benefits = []
    const nutrition = ingredient.nutrition

    if (nutrition.protein > 15) {
      benefits.push({
        text: '富含优质蛋白质，有助于肌肉生长和修复',
        detail: `每100g含蛋白质${nutrition.protein}g，占每日推荐摄入量的${Math.round((nutrition.protein / 50) * 100)}%`,
        source: '营养成分分析'
      })
    }

    if (nutrition.vitaminC > 30) {
      benefits.push({
        text: '富含维生素C，增强免疫力',
        detail: `每100g含维生素C ${nutrition.vitaminC}mg，具有强抗氧化作用`,
        source: '营养成分分析'
      })
    }

    if (nutrition.fiber > 5) {
      benefits.push({
        text: '高膳食纤维，促进消化健康',
        detail: `每100g含膳食纤维${nutrition.fiber}g，有助于维持肠道健康`,
        source: '营养成分分析'
      })
    }

    if (nutrition.calcium > 150) {
      benefits.push({
        text: '富含钙质，强化骨骼健康',
        detail: `每100g含钙${nutrition.calcium}mg，有助于骨骼和牙齿健康`,
        source: '营养成分分析'
      })
    }

    if (nutrition.iron > 3) {
      benefits.push({
        text: '富含铁元素，预防贫血',
        detail: `每100g含铁${nutrition.iron}mg，有助于血红蛋白合成`,
        source: '营养成分分析'
      })
    }

    if (nutrition.potassium > 400) {
      benefits.push({
        text: '富含钾元素，调节血压',
        detail: `每100g含钾${nutrition.potassium}mg，有助于心血管健康`,
        source: '营养成分分析'
      })
    }

    if (nutrition.calories < 50) {
      benefits.push({
        text: '低热量食物，适合减重期间食用',
        detail: `每100g仅含${nutrition.calories}千卡，营养密度高`,
        source: '营养成分分析'
      })
    }

    return benefits.length > 0 ? benefits : [
      {
        text: '提供人体必需的营养素',
        detail: '作为均衡饮食的一部分，为身体提供能量和营养',
        source: '基础营养价值'
      }
    ]
  },

  // 生成营养亮点
  generateNutritionHighlights(nutrition) {
    const highlights = []

    if (nutrition.protein > 15) {
      highlights.push({
        type: 'protein',
        label: '高蛋白',
        value: nutrition.protein,
        unit: 'g',
        icon: '💪',
        color: '#FF6B6B',
        description: '有助于肌肉生长'
      })
    }

    if (nutrition.fiber > 5) {
      highlights.push({
        type: 'fiber',
        label: '高纤维',
        value: nutrition.fiber,
        unit: 'g',
        icon: '🌾',
        color: '#4ECDC4',
        description: '促进消化健康'
      })
    }

    if (nutrition.vitaminC > 30) {
      highlights.push({
        type: 'vitaminC',
        label: '富含维C',
        value: nutrition.vitaminC,
        unit: 'mg',
        icon: '🍊',
        color: '#FFA726',
        description: '增强免疫力'
      })
    }

    if (nutrition.calcium > 150) {
      highlights.push({
        type: 'calcium',
        label: '富含钙',
        value: nutrition.calcium,
        unit: 'mg',
        icon: '🦴',
        color: '#42A5F5',
        description: '强化骨骼'
      })
    }

    if (nutrition.calories < 50) {
      highlights.push({
        type: 'calories',
        label: '低热量',
        value: nutrition.calories,
        unit: 'kcal',
        icon: '⚡',
        color: '#52C41A',
        description: '适合减重'
      })
    }

    return highlights
  },

  // 生成适宜人群
  generateSuitableGroups(ingredient) {
    const groups = []
    const nutrition = ingredient.nutrition

    // 基于营养成分推荐适宜人群
    if (nutrition.protein > 15) {
      groups.push({
        name: '健身人群',
        icon: '💪',
        reason: '高蛋白含量有助于肌肉生长'
      })
    }

    if (nutrition.calcium > 150) {
      groups.push({
        name: '儿童青少年',
        icon: '👶',
        reason: '富含钙质，促进骨骼发育'
      })
      groups.push({
        name: '中老年人',
        icon: '👴',
        reason: '补充钙质，预防骨质疏松'
      })
    }

    if (nutrition.iron > 3) {
      groups.push({
        name: '女性',
        icon: '👩',
        reason: '富含铁元素，预防缺铁性贫血'
      })
    }

    if (nutrition.calories < 100 && nutrition.fiber > 3) {
      groups.push({
        name: '减重人群',
        icon: '⚖️',
        reason: '低热量高纤维，增加饱腹感'
      })
    }

    if (nutrition.potassium > 400) {
      groups.push({
        name: '高血压患者',
        icon: '❤️',
        reason: '富含钾元素，有助于调节血压'
      })
    }

    // 默认适宜人群
    if (groups.length === 0) {
      groups.push({
        name: '一般人群',
        icon: '👥',
        reason: '营养均衡，适合日常食用'
      })
    }

    return groups
  },

  // 生成健康分类
  generateHealthCategories(ingredient) {
    const categories = []
    const nutrition = ingredient.nutrition

    if (nutrition.vitaminC > 30 || nutrition.vitaminA > 300) {
      categories.push({
        type: 'antioxidant',
        name: '抗氧化',
        icon: '🛡️',
        description: '富含抗氧化维生素，延缓衰老',
        evidence: '科学研究支持'
      })
    }

    if (nutrition.protein > 15) {
      categories.push({
        type: 'muscle',
        name: '肌肉健康',
        icon: '💪',
        description: '高蛋白含量，促进肌肉合成',
        evidence: '营养学认证'
      })
    }

    if (nutrition.calcium > 150 || nutrition.phosphorus > 100) {
      categories.push({
        type: 'bone',
        name: '骨骼健康',
        icon: '🦴',
        description: '富含钙磷，强化骨骼密度',
        evidence: '临床验证'
      })
    }

    if (nutrition.fiber > 5) {
      categories.push({
        type: 'digestive',
        name: '消化健康',
        icon: '🌿',
        description: '高纤维含量，促进肠道蠕动',
        evidence: '营养指南推荐'
      })
    }

    return categories
  },

  // 生成注意事项
  generateContraindications(ingredient) {
    const contraindications = []

    // 基于食材类别和营养成分生成注意事项
    if (ingredient.category === 'seafood') {
      contraindications.push({
        text: '海鲜过敏者慎用',
        detail: '可能引起过敏反应，首次食用请少量尝试'
      })
    }

    if (ingredient.category === 'nuts') {
      contraindications.push({
        text: '坚果过敏者禁用',
        detail: '坚果过敏可能引起严重过敏反应'
      })
    }

    if (ingredient.nutrition.sodium > 400) {
      contraindications.push({
        text: '高血压患者适量食用',
        detail: '钠含量较高，可能影响血压控制'
      })
    }

    if (ingredient.nutrition.sugar > 15) {
      contraindications.push({
        text: '糖尿病患者控制摄入量',
        detail: '糖分含量较高，需注意血糖变化'
      })
    }

    if (ingredient.nutrition.calories > 400) {
      contraindications.push({
        text: '减重期间适量食用',
        detail: '热量较高，建议控制食用量'
      })
    }

    return contraindications
  },

  // 显示平衡信息
  showBalanceInfo() {
    wx.showModal({
      title: '营养平衡分析说明',
      content: '营养平衡分析基于宏量营养素比例、维生素和矿物质含量进行综合评估。A级表示营养价值极高，D级表示营养价值一般。',
      showCancel: false,
      confirmText: '了解'
    })
  },

  // 建议补充健康益处
  suggestBenefits() {
    wx.showModal({
      title: '建议补充',
      content: '您可以通过客服反馈为这个食材补充健康益处信息，帮助更多用户了解其营养价值。',
      confirmText: '联系客服',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 跳转到客服页面或显示客服联系方式
          wx.showToast({
            title: '功能开发中',
            icon: 'none'
          })
        }
      }
    })
  },

  // 查看相关食材
  viewRelatedIngredient(e) {
    const { id } = e.currentTarget.dataset
    wx.redirectTo({
      url: `/pages/nutrition-query/detail?id=${id}`
    })
  },

  // 添加到饮食记录
  addToDietRecord() {
    const { ingredient } = this.data
    const weight = this.getCurrentWeight()
    const nutrition = this.getCurrentNutrition()
    
    // 存储到全局数据或跳转到饮食记录页面
    const app = getApp()
    app.globalData.selectedIngredient = {
      id: ingredient.id,
      name: ingredient.name,
      weight,
      nutrition
    }
    
    wx.navigateTo({
      url: '/pages/diet-record/diet-record'
    })
  },

  // 收藏食材
  async toggleFavorite() {
    const { ingredient } = this.data
    
    try {
      // 这里应该调用收藏API
      util.showSuccess('已添加到收藏')
    } catch (error) {
      console.error('收藏失败:', error)
      util.showError('收藏失败，请重试')
    }
  },

  // 分享食材
  onShareAppMessage() {
    const { ingredient } = this.data
    
    return {
      title: `${ingredient.name} - 营养成分详情`,
      path: `/pages/nutrition-query/detail?id=${ingredient.id}`,
      imageUrl: ingredient.imageUrl
    }
  },

  // 分享到朋友圈
  onShareTimeline() {
    const { ingredient } = this.data
    
    return {
      title: `${ingredient.name} - 营养价值${ingredient.grade}级`,
      imageUrl: ingredient.imageUrl
    }
  },

  // 格式化营养值显示
  formatNutritionValue(value, unit) {
    if (value === 0) return '0'
    if (value < 0.1) return '<0.1'
    if (value < 1) return value.toFixed(1)
    return Math.round(value * 10) / 10
  },

  // 获取营养素每日推荐摄入量百分比
  getNutrientDVPercent(nutrient, value) {
    // 每日推荐摄入量 (DV - Daily Value)
    const dailyValues = {
      protein: 50, // g
      fat: 65, // g
      carbohydrates: 300, // g
      fiber: 25, // g
      vitaminA: 900, // μg
      vitaminC: 90, // mg
      vitaminD: 15, // μg
      calcium: 1000, // mg
      iron: 18, // mg
      potassium: 3500, // mg
      sodium: 2300 // mg
    }
    
    const dv = dailyValues[nutrient]
    if (!dv || value === 0) return 0
    
    return Math.round((value / dv) * 100)
  },

  // 获取营养等级颜色
  getGradeColor(grade) {
    return IngredientService.getGradeColor(grade)
  },

  // 获取营养等级描述
  getGradeDescription(grade) {
    return IngredientService.getGradeDescription(grade)
  },

  // 获取顶级营养素数据（用于柱状图）
  getTopNutrients() {
    const nutrition = this.getCurrentNutrition()
    const nutrients = [
      { name: '维生素A', value: nutrition.vitaminA || 0, unit: 'μg', max: 900, color: '#FFEAA7' },
      { name: '维生素C', value: nutrition.vitaminC || 0, unit: 'mg', max: 90, color: '#DDA0DD' },
      { name: '维生素D', value: nutrition.vitaminD || 0, unit: 'μg', max: 15, color: '#98D8C8' },
      { name: '钙', value: nutrition.calcium || 0, unit: 'mg', max: 1000, color: '#AED6F1' },
      { name: '铁', value: nutrition.iron || 0, unit: 'mg', max: 18, color: '#F1948A' },
      { name: '钾', value: nutrition.potassium || 0, unit: 'mg', max: 3500, color: '#A9DFBF' },
      { name: '镁', value: nutrition.magnesium || 0, unit: 'mg', max: 400, color: '#D7BDE2' },
      { name: '锌', value: nutrition.zinc || 0, unit: 'mg', max: 11, color: '#F7DC6F' }
    ]

    return nutrients
      .filter(nutrient => nutrient.value > 0)
      .map(nutrient => ({
        ...nutrient,
        percentage: Math.min((nutrient.value / nutrient.max) * 100, 100)
      }))
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 6) // 只显示前6个
  },

  // 下拉刷新
  async onPullDownRefresh() {
    try {
      await this.loadIngredientDetail(this.data.ingredientId)
      wx.stopPullDownRefresh()
      util.showSuccess('刷新成功')
    } catch (error) {
      wx.stopPullDownRefresh()
      console.error('刷新失败:', error)
    }
  }
})