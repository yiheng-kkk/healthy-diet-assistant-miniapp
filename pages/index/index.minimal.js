// 最简化的index页面 - 用于测试语法错误
const app = getApp()

Page({
  data: {
    greeting: '早上好',
    userInfo: {},
    currentDate: ''
  },

  onLoad: function() {
    console.log('Minimal index page loaded');
    this.setGreeting();
    this.setCurrentDate();
  },

  onShow: function() {
    console.log('Minimal index page shown');
  },

  // 设置问候语
  setGreeting: function() {
    const hour = new Date().getHours()
    let greeting = '早上好'
    
    if (hour >= 6 && hour < 12) {
      greeting = '早上好'
    } else if (hour >= 12 && hour < 18) {
      greeting = '下午好'
    } else {
      greeting = '晚上好'
    }
    
    this.setData({ greeting: greeting })
  },

  // 设置当前日期
  setCurrentDate: function() {
    const now = new Date()
    const month = now.getMonth() + 1
    const date = now.getDate()
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const weekday = weekdays[now.getDay()]
    
    this.setData({
      currentDate: month + '月' + date + '日 ' + weekday
    })
  }
});