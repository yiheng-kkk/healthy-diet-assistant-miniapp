// pages/profile/profile.js
const app = getApp()
const util = require('../../utils/util')

Page({
  data: {
    userInfo: {},
    healthData: {}
  },

  onLoad() {
    this.loadUserData()
  },

  onShow() {
    this.loadUserData()
  },

  // 加载用户数据
  loadUserData() {
    const userInfo = app.globalData.userInfo || util.getStorage('userInfo', {})
    const healthData = util.getStorage('healthData', {})
    
    // 计算BMI
    if (healthData.weight && healthData.height) {
      healthData.bmi = util.calculateBMI(healthData.weight, healthData.height)
    }
    
    this.setData({
      userInfo,
      healthData
    })
  },

  // 编辑个人资料
  editProfile() {
    wx.navigateTo({
      url: '/pages/profile/edit-profile'
    })
  },

  // 导航到设置页面
  navigateToSettings() {
    wx.navigateTo({
      url: '/pages/profile/settings'
    })
  },

  // 导航到健康报告
  navigateToReports() {
    wx.navigateTo({
      url: '/pages/reports/reports'
    })
  },

  // 导航到饮食历史
  navigateToHistory() {
    wx.navigateTo({
      url: '/pages/diet-record/history'
    })
  },

  // 导航到关于页面
  navigateToAbout() {
    wx.navigateTo({
      url: '/pages/profile/about'
    })
  }
})