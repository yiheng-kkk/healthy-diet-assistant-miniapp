// pages/ar-recognition/ar-recognition.js
const { createResponsivePage } = require('../../utils/responsiveMixin.simple.js');

const pageConfig = {
  data: {
    isScanning: false,
    isCapturing: false,
    flashEnabled: false,
    recognitionResult: null,
    showResultModal: false,
    capturedImage: '',
    markerPosition: { x: 300, y: 400 }
  },

  onLoad() {
    console.log('AR识别页面加载')
    this.startScanning()
  },

  onUnload() {
    this.stopScanning()
  },

  // 返回上一页
  goBack() {
    wx.navigateBack()
  },

  // 相机准备就绪
  onCameraReady() {
    console.log('相机准备就绪')
  },

  // 相机错误
  onCameraError(e) {
    console.error('相机错误:', e)
    wx.showToast({
      title: '相机启动失败',
      icon: 'none'
    })
  },

  // 开始扫描动画
  startScanning() {
    this.setData({
      isScanning: true
    })
  },

  // 停止扫描动画
  stopScanning() {
    this.setData({
      isScanning: false
    })
  },

  // 切换闪光灯
  toggleFlash() {
    const flashEnabled = !this.data.flashEnabled
    this.setData({
      flashEnabled
    })
    
    wx.showToast({
      title: flashEnabled ? '闪光灯已开启' : '闪光灯已关闭',
      icon: 'none'
    })
  },

  // 拍照识别
  capturePhoto() {
    if (this.data.isCapturing) return

    this.setData({
      isCapturing: true
    })

    const ctx = wx.createCameraContext()
    ctx.takePhoto({
      quality: 'high',
      success: (res) => {
        console.log('拍照成功:', res.tempImagePath)
        this.setData({
          capturedImage: res.tempImagePath
        })
        
        // 模拟AI识别
        this.simulateRecognition(res.tempImagePath)
      },
      fail: (error) => {
        console.error('拍照失败:', error)
        wx.showToast({
          title: '拍照失败',
          icon: 'none'
        })
        this.setData({
          isCapturing: false
        })
      }
    })
  },

  // 模拟AI识别
  simulateRecognition(imagePath) {
    // 模拟识别延迟
    setTimeout(() => {
      const mockResult = {
        name: '沙拉',
        calories: 204,
        confidence: 95,
        nutrients: [
          { name: '碳水', value: '30g', x: 250, y: 300, color: '#ffeaa7' },
          { name: '蛋白质', value: '15g', x: 400, y: 350, color: '#fd79a8' },
          { name: '脂肪', value: '8g', x: 350, y: 450, color: '#74b9ff' }
        ],
        detailedNutrients: [
          { name: '碳水化合物', amount: '30', unit: 'g', percentage: 60, color: '#ffeaa7' },
          { name: '蛋白质', amount: '15', unit: 'g', percentage: 75, color: '#fd79a8' },
          { name: '脂肪', amount: '8', unit: 'g', percentage: 40, color: '#74b9ff' },
          { name: '纤维', amount: '7.5', unit: 'g', percentage: 30, color: '#00b894' },
          { name: '糖分', amount: '7.2', unit: 'g', percentage: 25, color: '#e17055' },
          { name: '钠', amount: '48', unit: 'mg', percentage: 15, color: '#a29bfe' }
        ],
        advice: '这是一份营养均衡的沙拉！富含维生素和纤维，建议搭配一些坚果增加健康脂肪的摄入。'
      }

      this.setData({
        recognitionResult: mockResult,
        isCapturing: false,
        showResultModal: true
      })

      // 停止扫描动画
      this.stopScanning()

      wx.showToast({
        title: '识别成功！',
        icon: 'success'
      })
    }, 2000)
  },

  // 从相册选择
  openGallery() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album'],
      success: (res) => {
        console.log('选择图片成功:', res)
        const imagePath = res.tempFiles[0].tempFilePath
        this.setData({
          capturedImage: imagePath
        })
        this.simulateRecognition(imagePath)
      },
      fail: (error) => {
        console.error('选择图片失败:', error)
      }
    })
  },

  // 显示历史记录
  showHistory() {
    wx.navigateTo({
      url: '/pages/recognition-history/recognition-history'
    })
  },

  // 关闭结果弹窗
  closeResultModal() {
    this.setData({
      showResultModal: false,
      recognitionResult: null
    })
    
    // 重新开始扫描
    this.startScanning()
  },

  // 重新拍摄
  retakePhoto() {
    this.setData({
      showResultModal: false,
      recognitionResult: null,
      capturedImage: ''
    })
    
    // 重新开始扫描
    this.startScanning()
  },

  // 保存识别结果
  saveResult() {
    const { recognitionResult } = this.data
    
    if (!recognitionResult) return

    wx.showLoading({
      title: '保存中...'
    })

    // 模拟保存到饮食记录
    setTimeout(() => {
      wx.hideLoading()
      
      wx.showToast({
        title: '已保存到饮食记录',
        icon: 'success'
      })

      // 关闭弹窗并返回
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }, 1000)
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: 'AI+AR热量识别，营养分析更准确',
      path: '/pages/ar-recognition/ar-recognition',
      imageUrl: '/images/IMG_2559.PNG'
    }
  }
}

// 使用响应式页面创建器
Page(createResponsivePage(pageConfig));