// pages/recommendations/recommendations.js
const util = require('../../utils/util')
const InteractionUtils = require('../../utils/interactionUtils')

Page({
  data: {
    currentDate: '',
    recommendations: [],
    loading: false,
    generating: false
  },

  onLoad() {
    this.initPage()
  },

  onShow() {
    this.loadRecommendations()
  },

  // 初始化页面
  initPage() {
    const today = util.getToday()
    this.setData({
      currentDate: today
    })
    this.loadRecommendations()
  },

  // 加载推荐数据
  async loadRecommendations() {
    this.setData({ loading: true })
    
    // 性能监控
    const performanceMonitor = InteractionUtils.createPerformanceMonitor('recommendations')
    
    try {
      // 模拟数据，后续替换为API调用
      const recommendations = [
        {
          id: 1,
          mealType: '早餐',
          time: '07:00-09:00',
          dishName: '燕麦粥配水果',
          description: '营养丰富的燕麦粥，搭配新鲜蓝莓和香蕉片',
          imageUrl: '/images/emanuel-ekstrom-KJOUnsGXq58-unsplash.jpg',
          calories: 320,
          protein: 12,
          fat: 8,
          carbohydrates: 45,
          fiber: 6,
          preparationTime: 15,
          difficulty: '简单',
          ingredients: ['燕麦片', '蓝莓', '香蕉', '牛奶', '蜂蜜'],
          instructions: '1. 将燕麦片用热水冲泡\n2. 加入牛奶搅拌均匀\n3. 切片香蕉铺在表面\n4. 撒上新鲜蓝莓\n5. 淋上少许蜂蜜即可',
          healthBenefits: ['富含膳食纤维', '提供优质蛋白质', '含有丰富维生素'],
          tags: ['低脂', '高纤维', '营养均衡'],
          nutritionScore: 5,
          isRecommended: true,
          isSeasonal: false
        },
        {
          id: 2,
          mealType: '午餐',
          time: '12:00-13:00',
          dishName: '鸡胸肉沙拉',
          description: '低脂高蛋白的鸡胸肉配新鲜蔬菜沙拉',
          imageUrl: '/images/arturrro-GdTLaWamFHw-unsplash.jpg',
          calories: 450,
          protein: 35,
          fat: 15,
          carbohydrates: 25,
          fiber: 8,
          preparationTime: 20,
          difficulty: '简单',
          ingredients: ['鸡胸肉', '生菜', '西红柿', '黄瓜', '胡萝卜', '橄榄油', '柠檬汁'],
          instructions: '1. 鸡胸肉用少量盐和胡椒腌制\n2. 平底锅煎至两面金黄\n3. 蔬菜洗净切块\n4. 将煎好的鸡肉切片\n5. 所有食材混合，淋上橄榄油和柠檬汁',
          healthBenefits: ['高蛋白低脂', '富含维生素C', '促进新陈代谢'],
          tags: ['高蛋白', '低脂', '减脂餐'],
          nutritionScore: 4,
          isRecommended: false,
          isSeasonal: true
        },
        {
          id: 3,
          mealType: '晚餐',
          time: '18:00-19:00',
          dishName: '蒸蛋羹配青菜',
          description: '嫩滑的蒸蛋羹搭配清爽的时令青菜',
          imageUrl: '/images/deniz-altindas-jVLahCBXaJs-unsplash.jpg',
          calories: 280,
          protein: 18,
          fat: 12,
          carbohydrates: 15,
          fiber: 4,
          preparationTime: 25,
          difficulty: '简单',
          ingredients: ['鸡蛋', '小白菜', '香菇', '胡萝卜', '香油', '生抽'],
          instructions: '1. 鸡蛋打散加温水调匀\n2. 过筛后蒸15分钟\n3. 青菜洗净焯水\n4. 热锅下油爆炒青菜\n5. 蒸蛋出锅淋上香油',
          healthBenefits: ['易消化吸收', '补充优质蛋白', '清淡不油腻'],
          tags: ['清淡', '易消化', '营养丰富'],
          nutritionScore: 4,
          isRecommended: false,
          isSeasonal: false
        }
      ]
      
      this.setData({ recommendations })
      
      // 标记加载完成
      performanceMonitor.markLoadComplete()
    } catch (error) {
      console.error('加载推荐失败:', error)
      InteractionUtils.handleError(error, '加载推荐')
    } finally {
      this.setData({ loading: false })
    }
  },

  // 选择日期
  selectDate() {
    wx.showActionSheet({
      itemList: ['今天', '明天', '后天'],
      success: (res) => {
        const dates = [
          util.getToday(),
          util.formatTime(new Date(Date.now() + 24 * 60 * 60 * 1000), 'YYYY-MM-DD'),
          util.formatTime(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), 'YYYY-MM-DD')
        ]
        
        this.setData({
          currentDate: dates[res.tapIndex]
        })
        this.loadRecommendations()
      }
    })
  },

  // 查看详情
  viewDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/recommendations/detail?id=${id}`
    })
  },

  // 添加到记录
  addToRecord(e) {
    const { id } = e.currentTarget.dataset
    const recommendation = this.data.recommendations.find(item => item.id === id)
    
    if (recommendation) {
      // 触觉反馈
      InteractionUtils.hapticFeedback('light')
      
      wx.navigateTo({
        url: `/pages/diet-record/diet-record?from=recommendation&data=${JSON.stringify(recommendation)}`
      })
    }
  },

  // 处理点赞事件
  onLike(e) {
    const { liked, recommendationId } = e.detail
    console.log('推荐点赞:', { liked, recommendationId })
    
    // 可以在这里更新本地数据或触发其他逻辑
    const recommendations = this.data.recommendations.map(item => {
      if (item.id.toString() === recommendationId) {
        return { ...item, liked }
      }
      return item
    })
    
    this.setData({ recommendations })
  },

  // 处理评论事件
  onComment(e) {
    const { comment, recommendationId } = e.detail
    console.log('推荐评论:', { comment, recommendationId })
    
    wx.showToast({
      title: '评论成功',
      icon: 'success'
    })
  },

  // 处理分享事件
  onShare(e) {
    const { recommendationId } = e.detail
    const recommendation = this.data.recommendations.find(item => item.id.toString() === recommendationId)
    
    if (recommendation) {
      return {
        title: `推荐美食：${recommendation.dishName}`,
        path: `/pages/recommendations/detail?id=${recommendationId}`,
        imageUrl: recommendation.imageUrl
      }
    }
  },

  // 处理评分事件
  onRating(e) {
    const { rating, recommendationId } = e.detail
    console.log('推荐评分:', { rating, recommendationId })
    
    wx.showToast({
      title: `评分：${rating}星`,
      icon: 'success'
    })
  },

  // 处理图片加载错误
  onImageError(e) {
    const { index } = e.currentTarget.dataset
    const recommendations = this.data.recommendations.map((item, i) => {
      if (i === index) {
        return { ...item, imageError: true }
      }
      return item
    })
    this.setData({ recommendations })
  },

  // 生成推荐
  generateRecommendations() {
    this.setData({ generating: true })
    
    const loadingManager = InteractionUtils.createLoadingManager()
    loadingManager.show('生成中...')
    
    // 触觉反馈
    InteractionUtils.hapticFeedback('medium')
    
    setTimeout(() => {
      loadingManager.hide()
      this.loadRecommendations()
      InteractionUtils.showFeedback('success', '推荐生成成功')
      this.setData({ generating: false })
    }, 2000)
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadRecommendations().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  // 分享页面
  onShareAppMessage() {
    return {
      title: '康禾健康饮食助手 - 每日推荐',
      path: '/pages/recommendations/recommendations',
      imageUrl: '/images/anh-nguyen-kcA-c3f_3FE-unsplash.jpg'
    }
  }
})