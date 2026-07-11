// pages/intermittent-fasting/intermittent-fasting.js
const { createResponsivePage } = require('../../utils/responsiveMixin.simple.js');

const pageConfig = {
  data: {
    currentPlan: '14-10',
    fastingTime: '14:00:22',
    remainingTime: '09:59:37',
    isFasting: true,
    fastingStartTime: null,
    timerInterval: null
  },

  onLoad() {
    console.log('轻断食页面加载')
    this.initTimer()
    this.drawTimerCircle()
  },

  onUnload() {
    // 清理定时器
    if (this.data.timerInterval) {
      clearInterval(this.data.timerInterval)
    }
  },

  // 返回上一页
  goBack() {
    wx.navigateBack()
  },

  // 初始化计时器
  initTimer() {
    // 模拟断食开始时间（当前时间减去14小时）
    const now = new Date()
    const startTime = new Date(now.getTime() - 14 * 60 * 60 * 1000)
    
    this.setData({
      fastingStartTime: startTime
    })

    // 开始计时
    this.startTimer()
  },

  // 开始计时器
  startTimer() {
    const timerInterval = setInterval(() => {
      this.updateTimer()
    }, 1000)

    this.setData({
      timerInterval
    })
  },

  // 更新计时器
  updateTimer() {
    if (!this.data.fastingStartTime) return

    const now = new Date()
    const startTime = new Date(this.data.fastingStartTime)
    const elapsed = now.getTime() - startTime.getTime()
    
    // 计算已断食时间
    const hours = Math.floor(elapsed / (1000 * 60 * 60))
    const minutes = Math.floor((elapsed % (1000 * 60 * 60)) / (1000 * 60))
    const seconds = Math.floor((elapsed % (1000 * 60)) / 1000)
    
    const fastingTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
    
    // 计算剩余时间（假设目标是16小时）
    const targetHours = 16
    const remaining = (targetHours * 60 * 60 * 1000) - elapsed
    
    if (remaining > 0) {
      const remainingHours = Math.floor(remaining / (1000 * 60 * 60))
      const remainingMinutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60))
      const remainingSeconds = Math.floor((remaining % (1000 * 60)) / 1000)
      
      const remainingTime = `${remainingHours.toString().padStart(2, '0')}:${remainingMinutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`
      
      this.setData({
        fastingTime,
        remainingTime
      })
    } else {
      // 断食完成
      this.setData({
        fastingTime,
        remainingTime: '00:00:00',
        isFasting: false
      })
      
      this.showFastingComplete()
    }

    // 更新圆形进度
    this.drawTimerCircle()
  },

  // 绘制计时器圆形进度
  drawTimerCircle() {
    const ctx = wx.createCanvasContext('timerCanvas', this)
    const centerX = 200
    const centerY = 200
    const radius = 180
    const lineWidth = 8
    
    // 背景圆环
    ctx.setLineWidth(lineWidth)
    ctx.setStrokeStyle('#f0f0f0')
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI)
    ctx.stroke()
    
    // 进度圆环
    if (this.data.fastingStartTime) {
      const now = new Date()
      const startTime = new Date(this.data.fastingStartTime)
      const elapsed = now.getTime() - startTime.getTime()
      const targetTime = 16 * 60 * 60 * 1000 // 16小时
      const progress = Math.min(elapsed / targetTime, 1)
      const endAngle = -Math.PI / 2 + 2 * Math.PI * progress
      
      const gradient = ctx.createLinearGradient(0, 0, 400, 400)
      gradient.addColorStop(0, '#4A90E2')
      gradient.addColorStop(1, '#7B68EE')
      
      ctx.setStrokeStyle(gradient)
      ctx.setLineCap('round')
      ctx.beginPath()
      ctx.arc(centerX, centerY, radius, -Math.PI / 2, endAngle)
      ctx.stroke()
    }
    
    ctx.draw()
  },

  // 选择计划
  selectPlan(e) {
    const { plan } = e.currentTarget.dataset
    console.log('选择计划:', plan)
    
    this.setData({
      currentPlan: plan
    })

    wx.showToast({
      title: `已选择${plan}计划`,
      icon: 'success'
    })
  },

  // 开始断食
  startFasting() {
    console.log('开始断食')
    
    if (this.data.isFasting) {
      wx.showToast({
        title: '断食进行中',
        icon: 'none'
      })
      return
    }

    wx.showModal({
      title: '开始断食',
      content: `确定要开始${this.data.currentPlan}断食计划吗？`,
      success: (res) => {
        if (res.confirm) {
          const now = new Date()
          this.setData({
            fastingStartTime: now,
            isFasting: true
          })
          
          this.startTimer()
          
          wx.showToast({
            title: '断食开始！',
            icon: 'success'
          })
        }
      }
    })
  },

  // 暂停断食
  pauseFasting() {
    console.log('暂停断食')
    
    if (!this.data.isFasting) {
      wx.showToast({
        title: '当前未在断食',
        icon: 'none'
      })
      return
    }

    wx.showModal({
      title: '暂停断食',
      content: '确定要暂停当前的断食计划吗？',
      success: (res) => {
        if (res.confirm) {
          if (this.data.timerInterval) {
            clearInterval(this.data.timerInterval)
          }
          
          this.setData({
            isFasting: false,
            timerInterval: null
          })
          
          wx.showToast({
            title: '断食已暂停',
            icon: 'success'
          })
        }
      }
    })
  },

  // 显示断食完成
  showFastingComplete() {
    wx.showModal({
      title: '恭喜！',
      content: '你已经完成了本次断食计划！',
      showCancel: false,
      confirmText: '太棒了',
      success: () => {
        // 清理定时器
        if (this.data.timerInterval) {
          clearInterval(this.data.timerInterval)
        }
      }
    })
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '我正在进行轻断食计划',
      path: '/pages/intermittent-fasting/intermittent-fasting',
      imageUrl: '/images/IMG_2566.PNG'
    }
  }
}

// 使用响应式页面创建器
Page(createResponsivePage(pageConfig));