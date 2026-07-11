// pages/diet-history/detail.js
const util = require('../../utils/util')
const NutritionCalculator = require('../../utils/nutritionCalculator')

Page({
  data: {
    recordId: '',
    record: null,
    loading: true,
    
    // 营养分析数据
    nutritionAnalysis: null,
    calorieDistribution: null,
    nutritionDensityScore: 0,
    
    // 界面状态
    showNutritionDetail: false,
    showIngredientDetail: false,
    selectedIngredient: null,
    
    // 编辑模式
    editMode: false,
    editData: {}
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ recordId: options.id })
      this.loadRecordDetail()
    } else {
      util.showError('记录ID不能为空')
      wx.navigateBack()
    }
  },

  onShareAppMessage() {
    return {
      title: `我的${this.data.record?.mealTypeName || ''}记录`,
      path: `/pages/diet-history/detail?id=${this.data.recordId}`,
      imageUrl: '/images/IMG_2562.PNG'
    }
  },

  // 加载记录详情
  async loadRecordDetail() {
    try {
      this.setData({ loading: true })

      // 从本地存储获取记录（实际应该调用API）
      const existingRecords = util.getStorage('dietRecords', [])
      const record = existingRecords.find(r => r.id === this.data.recordId)

      if (!record) {
        util.showError('记录不存在')
        wx.navigateBack()
        return
      }

      // 计算营养分析
      const nutritionAnalysis = this.analyzeNutrition(record)
      const calorieDistribution = NutritionCalculator.calculateCalorieDistribution(record.totalNutrition)
      const nutritionDensityScore = NutritionCalculator.calculateNutrientDensityScore(record.totalNutrition)

      this.setData({
        record,
        nutritionAnalysis,
        calorieDistribution,
        nutritionDensityScore,
        loading: false
      })

      // 设置页面标题
      wx.setNavigationBarTitle({
        title: `${record.date} ${record.mealTypeName || record.mealType}`
      })

    } catch (error) {
      console.error('加载记录详情失败:', error)
      util.showError('加载失败，请重试')
      this.setData({ loading: false })
    }
  },

  // 营养分析
  analyzeNutrition(record) {
    const nutrition = record.totalNutrition
    const analysis = {
      summary: {
        totalCalories: Math.round(nutrition.calories || 0),
        totalWeight: record.ingredients.reduce((sum, ing) => sum + (ing.weight || 0), 0),
        ingredientCount: record.ingredients.length,
        averageCaloriesPerIngredient: record.ingredients.length > 0 
          ? Math.round((nutrition.calories || 0) / record.ingredients.length)
          : 0
      },
      macronutrients: {
        protein: {
          amount: Math.round((nutrition.protein || 0) * 10) / 10,
          calories: Math.round((nutrition.protein || 0) * 4),
          percentage: nutrition.calories > 0 
            ? Math.round(((nutrition.protein || 0) * 4 / nutrition.calories) * 100)
            : 0
        },
        fat: {
          amount: Math.round((nutrition.fat || 0) * 10) / 10,
          calories: Math.round((nutrition.fat || 0) * 9),
          percentage: nutrition.calories > 0 
            ? Math.round(((nutrition.fat || 0) * 9 / nutrition.calories) * 100)
            : 0
        },
        carbohydrates: {
          amount: Math.round((nutrition.carbohydrates || 0) * 10) / 10,
          calories: Math.round((nutrition.carbohydrates || 0) * 4),
          percentage: nutrition.calories > 0 
            ? Math.round(((nutrition.carbohydrates || 0) * 4 / nutrition.calories) * 100)
            : 0
        }
      },
      micronutrients: {
        fiber: Math.round((nutrition.fiber || 0) * 10) / 10,
        vitaminC: Math.round((nutrition.vitaminC || 0) * 10) / 10,
        calcium: Math.round(nutrition.calcium || 0),
        iron: Math.round((nutrition.iron || 0) * 10) / 10
      }
    }

    return analysis
  },

  // 切换营养详情显示
  toggleNutritionDetail() {
    this.setData({
      showNutritionDetail: !this.data.showNutritionDetail
    })
  },

  // 查看食材详情
  viewIngredientDetail(e) {
    const index = e.currentTarget.dataset.index
    const ingredient = this.data.record.ingredients[index]
    
    this.setData({
      selectedIngredient: ingredient,
      showIngredientDetail: true
    })
  },

  // 关闭食材详情
  closeIngredientDetail() {
    this.setData({
      showIngredientDetail: false,
      selectedIngredient: null
    })
  },

  // 编辑记录
  editRecord() {
    wx.navigateTo({
      url: `/pages/diet-record/diet-record?mode=edit&id=${this.data.recordId}`
    })
  },

  // 删除记录
  async deleteRecord() {
    const confirmed = await util.showConfirm(
      `确定要删除这条${this.data.record.mealTypeName}记录吗？`,
      '删除确认'
    )

    if (!confirmed) return

    try {
      wx.showLoading({ title: '删除中...' })

      // 从本地存储中删除（实际应该调用API）
      const existingRecords = util.getStorage('dietRecords', [])
      const updatedRecords = existingRecords.filter(r => r.id !== this.data.recordId)
      util.setStorage('dietRecords', updatedRecords)

      wx.hideLoading()
      util.showSuccess('删除成功')

      // 返回上一页
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)

    } catch (error) {
      wx.hideLoading()
      console.error('删除记录失败:', error)
      util.showError('删除失败，请重试')
    }
  },

  // 复制记录
  copyRecord() {
    const record = this.data.record
    const copyData = {
      ingredients: record.ingredients,
      mealType: record.mealType,
      notes: record.notes
    }

    wx.navigateTo({
      url: `/pages/diet-record/diet-record?mode=copy&data=${encodeURIComponent(JSON.stringify(copyData))}`
    })
  },

  // 查看食材营养信息
  viewIngredientNutrition(e) {
    const ingredientId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/nutrition-query/detail?id=${ingredientId}`
    })
  },

  // 添加到收藏
  addToFavorites() {
    try {
      const favorites = util.getStorage('favoriteMeals', [])
      const favoriteData = {
        id: util.generateId(),
        name: `${this.data.record.mealTypeName} - ${this.data.record.date}`,
        ingredients: this.data.record.ingredients,
        totalNutrition: this.data.record.totalNutrition,
        createdAt: new Date().toISOString()
      }

      favorites.push(favoriteData)
      util.setStorage('favoriteMeals', favorites)
      
      util.showSuccess('已添加到收藏')
    } catch (error) {
      console.error('添加收藏失败:', error)
      util.showError('添加失败，请重试')
    }
  },

  // 生成报告
  generateReport() {
    const record = this.data.record
    wx.navigateTo({
      url: `/pages/reports/single-meal?recordId=${record.id}`
    })
  },

  // 查看相似记录
  viewSimilarRecords() {
    const record = this.data.record
    wx.navigateTo({
      url: `/pages/diet-history/diet-history?mealType=${record.mealType}&similar=true`
    })
  },

  // 导出记录
  async exportRecord() {
    try {
      wx.showLoading({ title: '导出中...' })

      const record = this.data.record
      
      // 生成详细的记录数据
      const exportData = {
        基本信息: {
          日期: record.date,
          餐次: record.mealTypeName || record.mealType,
          时间: record.mealTime || '未记录',
          备注: record.notes || '无'
        },
        食材列表: record.ingredients.map(ing => ({
          名称: ing.ingredientName,
          重量: `${ing.weight}g`,
          热量: `${Math.round(ing.nutrition?.calories || 0)}kcal`,
          蛋白质: `${Math.round((ing.nutrition?.protein || 0) * 10) / 10}g`,
          脂肪: `${Math.round((ing.nutrition?.fat || 0) * 10) / 10}g`,
          碳水化合物: `${Math.round((ing.nutrition?.carbohydrates || 0) * 10) / 10}g`
        })),
        营养统计: {
          总热量: `${Math.round(record.totalNutrition.calories || 0)}kcal`,
          蛋白质: `${Math.round((record.totalNutrition.protein || 0) * 10) / 10}g`,
          脂肪: `${Math.round((record.totalNutrition.fat || 0) * 10) / 10}g`,
          碳水化合物: `${Math.round((record.totalNutrition.carbohydrates || 0) * 10) / 10}g`,
          膳食纤维: `${Math.round((record.totalNutrition.fiber || 0) * 10) / 10}g`,
          维生素C: `${Math.round((record.totalNutrition.vitaminC || 0) * 10) / 10}mg`,
          钙: `${Math.round(record.totalNutrition.calcium || 0)}mg`,
          铁: `${Math.round((record.totalNutrition.iron || 0) * 10) / 10}mg`
        },
        营养分析: {
          营养密度评分: `${this.data.nutritionDensityScore}/100`,
          蛋白质占比: `${this.data.nutritionAnalysis.macronutrients.protein.percentage}%`,
          脂肪占比: `${this.data.nutritionAnalysis.macronutrients.fat.percentage}%`,
          碳水化合物占比: `${this.data.nutritionAnalysis.macronutrients.carbohydrates.percentage}%`
        }
      }

      // 转换为JSON字符串
      const jsonString = JSON.stringify(exportData, null, 2)
      
      // 保存到临时文件
      const fs = wx.getFileSystemManager()
      const fileName = `diet_record_${record.date}_${record.mealType}.json`
      const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`
      
      fs.writeFileSync(filePath, jsonString, 'utf8')

      wx.hideLoading()

      // 分享文件
      wx.shareFileMessage({
        filePath: filePath,
        fileName: fileName,
        success: () => {
          util.showSuccess('导出成功')
        },
        fail: (error) => {
          console.error('分享文件失败:', error)
          util.showError('导出失败')
        }
      })

    } catch (error) {
      wx.hideLoading()
      console.error('导出记录失败:', error)
      util.showError('导出失败，请重试')
    }
  },

  // 预览图片
  previewImage(e) {
    const current = e.currentTarget.dataset.src
    const urls = this.data.record.images || []
    
    wx.previewImage({
      current,
      urls
    })
  },

  // 添加图片
  addImage() {
    wx.chooseImage({
      count: 3,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        // 这里应该上传图片到服务器
        const images = [...(this.data.record.images || []), ...res.tempFilePaths]
        
        // 更新记录
        this.updateRecordImages(images)
      }
    })
  },

  // 更新记录图片
  async updateRecordImages(images) {
    try {
      const existingRecords = util.getStorage('dietRecords', [])
      const recordIndex = existingRecords.findIndex(r => r.id === this.data.recordId)
      
      if (recordIndex > -1) {
        existingRecords[recordIndex].images = images
        existingRecords[recordIndex].updatedAt = new Date().toISOString()
        
        util.setStorage('dietRecords', existingRecords)
        
        // 更新页面数据
        const updatedRecord = { ...this.data.record, images }
        this.setData({ record: updatedRecord })
        
        util.showSuccess('图片更新成功')
      }
    } catch (error) {
      console.error('更新图片失败:', error)
      util.showError('更新失败，请重试')
    }
  },

  // 删除图片
  async deleteImage(e) {
    const index = e.currentTarget.dataset.index
    const confirmed = await util.showConfirm('确定要删除这张图片吗？')
    
    if (!confirmed) return

    const images = [...(this.data.record.images || [])]
    images.splice(index, 1)
    
    this.updateRecordImages(images)
  }
})