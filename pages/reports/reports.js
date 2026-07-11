// pages/reports/reports.js
const util = require('../../utils/util')

Page({
  data: {
    selectedRange: 'week',
    timeRanges: [
      { value: 'week', label: '本周' },
      { value: 'month', label: '本月' },
      { value: 'quarter', label: '本季度' }
    ],
    loading: false,
    reportData: null,
    nutritionOverview: {},
    dietAnalysis: {},
    healthSuggestions: [],
    chartData: {},
    trendAnalysis: {},
    healthScore: {}
  },

  onLoad(options) {
    // 从URL参数获取日期范围
    if (options.startDate && options.endDate) {
      this.setData({
        customDateRange: {
          startDate: options.startDate,
          endDate: options.endDate
        }
      })
    }
    this.initPage()
  },

  onShow() {
    this.loadReportData()
  },

  // 初始化页面
  initPage() {
    this.loadReportData()
  },

  // 选择时间范围
  selectTimeRange(e) {
    const range = e.currentTarget.dataset.value
    this.setData({ 
      selectedRange: range,
      customDateRange: null // 清除自定义日期范围
    })
    this.loadReportData()
  },

  // 加载报告数据
  async loadReportData() {
    if (this.data.loading) return
    
    this.setData({ loading: true })
    wx.showLoading({ title: '生成报告中...' })
    
    try {
      // 准备报告参数
      const reportOptions = {
        reportType: this.data.selectedRange,
        includeCharts: true,
        includeTrends: true,
        includeRecommendations: true
      }

      // 如果有自定义日期范围，使用自定义日期
      if (this.data.customDateRange) {
        reportOptions.startDate = this.data.customDateRange.startDate
        reportOptions.endDate = this.data.customDateRange.endDate
      }

      // 调用云函数生成报告
      const result = await wx.cloud.callFunction({
        name: 'nutritionReport',
        data: {
          action: 'generateReport',
          data: reportOptions
        }
      })

      if (result.result.success) {
        const reportData = result.result.data
        this.processReportData(reportData)
      } else {
        throw new Error(result.result.error || '报告生成失败')
      }
      
    } catch (error) {
      console.error('加载报告数据失败:', error)
      this.handleReportError(error)
    } finally {
      this.setData({ loading: false })
      wx.hideLoading()
    }
  },

  // 处理报告数据
  processReportData(reportData) {
    // 如果是空报告
    if (reportData.isEmpty) {
      this.setData({
        reportData: null,
        nutritionOverview: {},
        dietAnalysis: {},
        healthSuggestions: reportData.suggestions || [],
        chartData: {},
        trendAnalysis: {},
        healthScore: {}
      })
      
      wx.showToast({
        title: '该时间段暂无数据',
        icon: 'none',
        duration: 2000
      })
      return
    }

    // 处理营养概览数据
    const nutritionOverview = this.processNutritionOverview(reportData.nutritionSummary)
    
    // 处理饮食分析数据
    const dietAnalysis = this.processDietAnalysis(reportData.habitAnalysis, reportData.summary)
    
    // 处理健康建议
    const healthSuggestions = this.processHealthSuggestions(reportData.recommendations)
    
    // 处理图表数据
    const chartData = reportData.chartData || {}
    
    // 处理趋势分析
    const trendAnalysis = reportData.trendAnalysis || {}
    
    // 处理健康评分
    const healthScore = reportData.healthScore || {}

    this.setData({
      reportData,
      nutritionOverview,
      dietAnalysis,
      healthSuggestions,
      chartData,
      trendAnalysis,
      healthScore
    })
  },

  // 处理营养概览数据
  processNutritionOverview(nutritionSummary) {
    if (!nutritionSummary || !nutritionSummary.keyMetrics) {
      return {}
    }

    const metrics = nutritionSummary.keyMetrics
    const trends = nutritionSummary.trends || {}

    return {
      avgCalories: metrics.avgDailyCalories || 0,
      caloriesTrend: trends.calories ? trends.calories.change : 0,
      avgProtein: metrics.avgDailyProtein || 0,
      proteinTrend: trends.protein ? trends.protein.change : 0,
      avgFiber: metrics.avgDailyFiber || 0,
      fiberTrend: trends.fiber ? trends.fiber.change : 0,
      avgVitaminC: metrics.avgDailyVitaminC || 0,
      vitaminCTrend: trends.vitaminC ? trends.vitaminC.change : 0,
      nutritionDensity: nutritionSummary.nutritionDensity || 0
    }
  },

  // 处理饮食分析数据
  processDietAnalysis(habitAnalysis, summary) {
    const analysis = {
      recordDays: summary ? summary.recordedDays : 0,
      totalRecords: summary ? summary.totalRecords : 0,
      averageDailyRecords: summary ? summary.averageDailyRecords : 0
    }

    if (habitAnalysis) {
      // 最常记录的餐次
      if (habitAnalysis.mealDistribution && habitAnalysis.mealDistribution.mostFrequentMeal) {
        analysis.mostFrequentMeal = habitAnalysis.mealDistribution.mostFrequentMeal
      }

      // 最爱食材
      if (habitAnalysis.ingredientPreferences && habitAnalysis.ingredientPreferences.topIngredients) {
        const topIngredients = habitAnalysis.ingredientPreferences.topIngredients
        analysis.favoriteIngredient = topIngredients.length > 0 ? topIngredients[0].name : '暂无数据'
      }

      // 饮食规律性
      if (habitAnalysis.habitScore) {
        analysis.habitScore = habitAnalysis.habitScore
      }
    }

    return analysis
  },

  // 处理健康建议
  processHealthSuggestions(recommendations) {
    if (!recommendations || !Array.isArray(recommendations)) {
      return []
    }

    return recommendations.slice(0, 5).map((rec, index) => ({
      id: index + 1,
      icon: this.getRecommendationIcon(rec.type),
      title: rec.title || '健康建议',
      description: rec.message || '',
      priority: rec.priority || 'medium',
      priorityText: this.getPriorityText(rec.priority)
    }))
  },

  // 获取建议图标
  getRecommendationIcon(type) {
    const icons = {
      nutrition: '🥗',
      variety: '🌈',
      timing: '⏰',
      hydration: '💧',
      exercise: '🏃',
      balance: '⚖️',
      default: '💡'
    }
    return icons[type] || icons.default
  },

  // 获取优先级文本
  getPriorityText(priority) {
    const texts = {
      high: '重要',
      medium: '建议',
      low: '提示'
    }
    return texts[priority] || '建议'
  },

  // 处理报告错误
  handleReportError(error) {
    console.error('报告生成错误:', error)
    
    let errorMessage = '报告生成失败'
    if (error.message) {
      errorMessage = error.message
    }

    wx.showModal({
      title: '提示',
      content: errorMessage,
      showCancel: false,
      confirmText: '知道了'
    })

    // 设置空数据状态
    this.setData({
      reportData: null,
      nutritionOverview: {},
      dietAnalysis: {},
      healthSuggestions: [],
      chartData: {},
      trendAnalysis: {},
      healthScore: {}
    })
  },

  // 查看详细趋势
  viewTrendDetail() {
    if (!this.data.trendAnalysis || !this.data.trendAnalysis.dailyStats) {
      wx.showToast({
        title: '暂无趋势数据',
        icon: 'none'
      })
      return
    }

    wx.navigateTo({
      url: '/pages/reports/trend-detail',
      success: () => {
        // 可以通过全局数据或事件传递趋势数据
        getApp().globalData.trendData = this.data.trendAnalysis
      }
    })
  },

  // 查看营养详情
  viewNutritionDetail() {
    if (!this.data.reportData || !this.data.reportData.nutritionSummary) {
      wx.showToast({
        title: '暂无营养数据',
        icon: 'none'
      })
      return
    }

    wx.navigateTo({
      url: '/pages/reports/nutrition-detail',
      success: () => {
        getApp().globalData.nutritionData = this.data.reportData.nutritionSummary
      }
    })
  },

  // 导出报告
  exportReport() {
    if (!this.data.reportData) {
      wx.showToast({
        title: '暂无报告数据',
        icon: 'none'
      })
      return
    }

    wx.showActionSheet({
      itemList: ['导出摘要', '导出详细报告', '导出数据表格'],
      success: (res) => {
        const formats = ['summary', 'json', 'csv']
        const format = formats[res.tapIndex]
        this.performExport(format)
      }
    })
  },

  // 执行导出
  async performExport(format) {
    if (!this.data.reportData || !this.data.reportData.reportId) {
      wx.showToast({
        title: '报告数据无效',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '导出中...' })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'nutritionReport',
        data: {
          action: 'exportReport',
          data: {
            reportId: this.data.reportData.reportId,
            format: format
          }
        }
      })

      if (result.result.success) {
        const exportData = result.result.data
        
        // 保存文件到本地
        const downloadResult = await wx.cloud.downloadFile({
          fileID: exportData.fileID
        })

        wx.saveFile({
          tempFilePath: downloadResult.tempFilePath,
          success: () => {
            wx.showToast({
              title: '导出成功',
              icon: 'success'
            })
          },
          fail: () => {
            wx.showToast({
              title: '保存失败',
              icon: 'none'
            })
          }
        })
      } else {
        throw new Error(result.result.error || '导出失败')
      }
      
    } catch (error) {
      console.error('导出报告失败:', error)
      wx.showToast({
        title: '导出失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  // 刷新报告
  refreshReport() {
    this.loadReportData()
  },

  // 分享报告
  shareReport() {
    if (!this.data.reportData) {
      wx.showToast({
        title: '暂无报告数据',
        icon: 'none'
      })
      return
    }

    const healthScore = this.data.healthScore
    const shareText = `我的营养报告：健康评分${healthScore.totalScore || 0}分，等级${healthScore.grade ? healthScore.grade.label : ''}。快来康禾记录你的健康饮食吧！`

    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })

    // 设置分享内容
    this.setData({
      shareText: shareText
    })
  },

  // 微信分享
  onShareAppMessage() {
    const shareText = this.data.shareText || '我的营养健康报告'
    
    return {
      title: shareText,
      path: '/pages/index/index',
      imageUrl: '/images/IMG_2561.PNG'
    }
  },

  // 导航到记录页面
  navigateToRecord() {
    wx.switchTab({
      url: '/pages/diet-record/diet-record'
    })
  }
})