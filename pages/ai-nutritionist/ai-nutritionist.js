// pages/ai-nutritionist/ai-nutritionist.js
const { createResponsivePage } = require('../../utils/responsiveMixin.simple.js');

const pageConfig = {
  data: {
    inputText: '',
    scrollIntoView: 'bottom',
    messages: []
  },

  onLoad() {
    console.log('AI营养师页面加载')
    this.scrollToBottom()
  },

  onReady() {
    this.scrollToBottom()
  },

  // 返回上一页
  goBack() {
    wx.navigateBack()
  },

  // 输入框内容变化
  onInputChange(e) {
    this.setData({
      inputText: e.detail.value
    })
  },

  // 发送消息
  sendMessage() {
    const { inputText } = this.data
    if (!inputText.trim()) return

    console.log('发送消息:', inputText)
    
    // 清空输入框
    this.setData({
      inputText: ''
    })

    // 模拟AI回复
    setTimeout(() => {
      this.simulateAIReply(inputText)
    }, 1000)

    this.scrollToBottom()
  },

  // 模拟AI回复
  simulateAIReply(userMessage) {
    const replies = [
      '好的，我已经记录了你的信息！',
      '根据你的情况，我建议你多吃一些蔬菜和水果。',
      '记得要保持规律的饮食习惯哦～',
      '你今天的营养搭配很不错！继续保持！',
      '建议你增加一些蛋白质的摄入。'
    ]
    
    const randomReply = replies[Math.floor(Math.random() * replies.length)]
    console.log('AI回复:', randomReply)
    
    this.scrollToBottom()
  },

  // 滚动到底部
  scrollToBottom() {
    setTimeout(() => {
      this.setData({
        scrollIntoView: 'bottom'
      })
    }, 100)
  },

  // 记录体重
  recordWeight() {
    console.log('记录体重')
    wx.navigateTo({
      url: '/pages/weight-record/weight-record'
    })
  },

  // 记录运动
  recordExercise() {
    console.log('记录运动')
    wx.navigateTo({
      url: '/pages/exercise-record/exercise-record'
    })
  },

  // 记录饮食
  recordMeal() {
    console.log('记录饮食')
    wx.navigateTo({
      url: '/pages/meal-record/meal-record'
    })
  },

  // 询问问题
  askQuestion() {
    console.log('询问问题')
    const questions = [
      '如何科学减肥？',
      '什么是健康的饮食搭配？',
      '运动后应该吃什么？',
      '如何计算每日所需热量？'
    ]
    
    wx.showActionSheet({
      itemList: questions,
      success: (res) => {
        const selectedQuestion = questions[res.tapIndex]
        this.setData({
          inputText: selectedQuestion
        })
      }
    })
  },

  // 打开相机
  openCamera() {
    console.log('打开相机')
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera'],
      success: (res) => {
        console.log('拍照成功:', res)
        // 这里可以调用AI识别接口
        this.recognizeFood(res.tempFiles[0].tempFilePath)
      }
    })
  },

  // 识别食物
  recognizeFood(imagePath) {
    wx.showLoading({
      title: 'AI识别中...'
    })
    
    // 模拟AI识别
    setTimeout(() => {
      wx.hideLoading()
      wx.showToast({
        title: '识别成功！',
        icon: 'success'
      })
      
      // 模拟识别结果
      this.simulateAIReply('我识别到了一个苹果，热量约52卡路里')
    }, 2000)
  },

  // 打开设置
  openSettings() {
    console.log('打开设置')
    wx.navigateTo({
      url: '/pages/ai-settings/ai-settings'
    })
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '我的AI营养师小卡',
      path: '/pages/ai-nutritionist/ai-nutritionist',
      imageUrl: '/images/IMG_2545.jpg'
    }
  }
}

// 使用响应式页面创建器
Page(createResponsivePage(pageConfig));