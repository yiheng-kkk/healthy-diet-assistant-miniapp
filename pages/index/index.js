// pages/index/index.js
const app = getApp()
const util = require('../../utils/util')
const { createResponsivePage } = require('../../utils/responsiveMixin.simple.js');
const platformCompatibility = require('../../utils/platformCompatibility.js');
const { ImageConfig, getImageUrl, loadImageSafely, preloadCriticalImages } = require('../../utils/imageConfig.js');

const pageConfig = {
  data: {
    greeting: '早上好',
    userInfo: {},
    currentDate: '',
    todayCalories: 1059,
    consumedCalories: 937,
    burnedCalories: 368,
    nutritionStats: {
      carbs: 30,
      protein: 15,
      fat: 8
    },
    currentWeight: 50.4,
    weightChange: -0.6,
    bmiValue: 18.97,
    bmiPercentage: 25,
    watchStats: {
      activityGoal: 100,
      activityTarget: 1800,
      todaySwim: 3
    },
    recommendedRecipes: [
      {
        id: 1,
        name: '苹果',
        calories: 52,
        carbs: 14,
        protein: 0,
        fat: 0,
        image: getImageUrl('food', 'apple')
      },
      {
        id: 2,
        name: '香蕉',
        calories: 89,
        carbs: 23,
        protein: 1,
        fat: 0,
        image: getImageUrl('food', 'banana')
      },
      {
        id: 3,
        name: '健康水果',
        calories: 70,
        carbs: 18,
        protein: 1,
        fat: 0,
        image: getImageUrl('food', 'apple')
      }
    ],
    // 功能背景图片
    arBgImage: getImageUrl('features', 'ar-recognition'),
    exerciseBgImage: getImageUrl('features', 'exercise'),
    watchImage: getImageUrl('devices', 'apple-watch')
  },

  onLoad() {
    this.initPage()
    
    // 在开发环境下运行兼容性测试
    if (wx.getAccountInfoSync().miniProgram.envVersion === 'develop') {
      this.runCompatibilityTest();
    }
  },

  onReady() {
    // 页面渲染完成后设置交互
    this.setupPageInteractions();
  },

  onShow() {
    this.refreshData()
  },

  /**
   * 屏幕方向变化处理
   */
  onOrientationChange(orientation) {
    console.log('屏幕方向变化:', orientation);
    this.adjustLayoutForOrientation(orientation);
  },

  // 初始化页面
  initPage() {
    this.setGreeting()
    this.getUserInfo()
    this.setCurrentDate()
    this.loadTodayData()
    this.loadImages()
    this.drawCalorieRing()
    // 预加载关键图片
    preloadCriticalImages()
  },

  // 加载图片资源 - 使用安全加载
  loadImages() {
    Promise.all([
      loadImageSafely('avatars', 'user'),
      loadImageSafely('food', 'apple'),
      loadImageSafely('food', 'banana')
    ]).then((results) => {
      const [userAvatar, appleImage, bananaImage] = results;
      this.setData({
        userAvatar,
        appleImage,
        bananaImage
      });
    }).catch((error) => {
      console.error('图片加载失败:', error);
      // 使用默认图片
      this.setData({
        userAvatar: getImageUrl('avatars', 'user'),
        appleImage: getImageUrl('food', 'apple'),
        bananaImage: getImageUrl('food', 'banana')
      });
    });
  },

  // 设置问候语
  setGreeting() {
    const hour = new Date().getHours()
    let greeting = '早上好'
    
    if (hour >= 6 && hour < 12) {
      greeting = '早上好'
    } else if (hour >= 12 && hour < 18) {
      greeting = '下午好'
    } else {
      greeting = '晚上好'
    }
    
    this.setData({ greeting })
  },

  // 设置当前日期
  setCurrentDate() {
    const now = new Date()
    const month = now.getMonth() + 1
    const date = now.getDate()
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const weekday = weekdays[now.getDay()]
    
    this.setData({
      currentDate: `${month}月${date}日 ${weekday}`
    })
  },

  // 获取用户信息
  getUserInfo() {
    const userInfo = app.globalData.userInfo || util.getStorage('userInfo', {})
    this.setData({ userInfo })
  },

  // 加载今日数据
  loadTodayData() {
    try {
      // 这里后续会调用API获取真实数据
      // 现在使用模拟数据
      console.log('今日数据加载完成')
    } catch (error) {
      console.error('加载今日数据失败:', error)
    }
  },

  // 绘制热量环形图
  drawCalorieRing() {
    const ctx = wx.createCanvasContext('calorieRing', this)
    const centerX = 100
    const centerY = 100
    const radius = 80
    const lineWidth = 12
    
    // 背景圆环
    ctx.setLineWidth(lineWidth)
    ctx.setStrokeStyle('#f0f0f0')
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI)
    ctx.stroke()
    
    // 进度圆环
    const progress = this.data.consumedCalories / this.data.todayCalories
    const endAngle = -Math.PI / 2 + 2 * Math.PI * progress
    
    const gradient = ctx.createLinearGradient(0, 0, 200, 200)
    gradient.addColorStop(0, '#667eea')
    gradient.addColorStop(1, '#764ba2')
    
    ctx.setStrokeStyle(gradient)
    ctx.setLineCap('round')
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, -Math.PI / 2, endAngle)
    ctx.stroke()
    
    ctx.draw()
  },

  // 加载知识列表
  loadKnowledgeList() {
    try {
      // 这里后续会调用API获取真实数据
      // 现在使用模拟数据
      const knowledgeList = [
        {
          id: 1,
          title: '如何科学搭配三餐',
          summary: '了解营养搭配的基本原则，让每一餐都更健康',
          readingTime: 5,
          category: '营养搭配'
        },
        {
          id: 2,
          title: '维生素C的重要性',
          summary: '维生素C对人体的作用及如何通过饮食补充',
          readingTime: 3,
          category: '营养知识'
        }
      ]
      
      this.setData({ knowledgeList })
    } catch (error) {
      console.error('加载知识列表失败:', error)
    }
  },

  // 刷新数据
  refreshData() {
    this.loadTodayData()
  },

  /**
   * 设置页面交互
   */
  setupPageInteractions() {
    // 为快捷操作按钮添加触摸交互
    const touchHandlers = this.initTouchInteraction && this.initTouchInteraction(null, {
      onTap: (e) => {
        this.performHapticFeedback && this.performHapticFeedback('light');
      },
      onLongPress: (e) => {
        this.showResponsiveModal && this.showResponsiveModal({
          title: '快捷操作',
          content: '长按可以查看更多选项',
          showCancel: false
        });
      }
    });
  },

  /**
   * 根据屏幕方向调整布局
   */
  adjustLayoutForOrientation(orientation) {
    if (orientation === 'landscape') {
      console.log('切换到横屏布局');
    } else {
      console.log('切换到竖屏布局');
    }
  },

  /**
   * 运行兼容性测试
   */
  runCompatibilityTest() {
    try {
      console.log('开始运行平台兼容性测试...');
      platformCompatibility.runCompatibilityTests().then((results) => {
        console.log('兼容性测试结果:', results);
        
        if (results.summary && results.summary.failedTests > 0) {
          this.showResponsiveToast && this.showResponsiveToast({
            title: `发现${results.summary.failedTests}个兼容性问题`,
            icon: 'none',
            duration: 3000
          });
        }
      }).catch((error) => {
        console.error('兼容性测试失败:', error);
      });
    } catch (error) {
      console.error('兼容性测试失败:', error);
    }
  },

  // 导航到饮食记录页面
  navigateToRecord() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: '/pages/diet-record/diet-record'
    })
  },

  // 导航到营养查询页面
  navigateToQuery() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: '/pages/nutrition-query/nutrition-query'
    })
  },

  // 导航到推荐页面
  navigateToRecommendations() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.switchTab({
      url: '/pages/recommendations/recommendations'
    })
  },

  // 导航到历史记录页面
  navigateToHistory() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: '/pages/diet-history/diet-history'
    })
  },

  // 导航到报告页面
  navigateToReports() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: '/pages/reports/reports'
    })
  },

  // 查看推荐详情
  viewRecommendationDetail() {
    this.performHapticFeedback && this.performHapticFeedback('medium');
    wx.navigateTo({
      url: '/pages/recommendations/recommendations'
    })
  },

  // 查看知识详情
  viewKnowledgeDetail(e) {
    const { id } = e.currentTarget.dataset
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: `/pages/knowledge/knowledge?id=${id}`
    })
  },

  // 导航到食物日记
  navigateToFoodDiary() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: '/pages/food-diary/food-diary'
    })
  },

  // 导航到食谱定制
  navigateToCustomMeal() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: '/pages/custom-meal/custom-meal'
    })
  },

  // 导航到轻断食
  navigateToIntermittentFasting() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: '/pages/intermittent-fasting/intermittent-fasting'
    })
  },

  // 导航到AI营养师
  navigateToAINutritionist() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: '/pages/ai-nutritionist/ai-nutritionist'
    })
  },

  // 导航到AR识别
  navigateToARRecognition() {
    this.performHapticFeedback && this.performHapticFeedback('medium');
    wx.navigateTo({
      url: '/pages/ar-recognition/ar-recognition'
    })
  },

  // 导航到运动记录
  navigateToExercise() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: '/pages/exercise/exercise'
    })
  },

  // 导航到手表同步
  navigateToWatchSync() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: '/pages/watch-sync/watch-sync'
    })
  },

  // 导航到食谱列表
  navigateToRecipes() {
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.switchTab({
      url: '/pages/recommendations/recommendations'
    })
  },

  // 查看食谱详情
  viewRecipeDetail(e) {
    const { id } = e.currentTarget.dataset
    this.performHapticFeedback && this.performHapticFeedback('light');
    wx.navigateTo({
      url: `/pages/recipe-detail/recipe-detail?id=${id}`
    })
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    this.refreshData();
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {
    console.log('加载更多内容');
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '康禾健康饮食助手',
      path: '/pages/index/index',
      imageUrl: '/images/anh-nguyen-kcA-c3f_3FE-unsplash.jpg'
    };
  }
};

// 使用响应式页面创建器
Page(createResponsivePage(pageConfig));