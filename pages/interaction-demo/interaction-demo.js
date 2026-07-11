// pages/interaction-demo/interaction-demo.js
const InteractionUtils = require('../../utils/interactionUtils')

Page({
  data: {
    // 加载状态演示
    loadingType: 'spinner',
    showLoading: false,
    
    // 反馈提示演示
    showToast: false,
    toastType: 'success',
    toastMessage: '操作成功',
    
    // 表单演示
    formData: {
      username: '',
      email: '',
      password: '',
      description: ''
    },
    
    // 动画演示
    animationClass: '',
    
    // 性能监控
    performanceMonitor: null
  },

  onLoad() {
    // 初始化性能监控
    this.data.performanceMonitor = InteractionUtils.createPerformanceMonitor('interaction-demo')
    
    // 页面加载动画
    this.setData({
      animationClass: 'fade-in'
    })
    
    // 标记加载完成
    setTimeout(() => {
      this.data.performanceMonitor.markLoadComplete()
    }, 100)
  },

  // 加载状态演示
  showLoadingDemo(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      loadingType: type,
      showLoading: true
    })
    
    setTimeout(() => {
      this.setData({ showLoading: false })
    }, 3000)
  },

  // 反馈提示演示
  showToastDemo(e) {
    const type = e.currentTarget.dataset.type
    const messages = {
      success: '操作成功！',
      error: '操作失败，请重试',
      warning: '请注意检查输入',
      info: '这是一条信息提示',
      loading: '正在处理中...'
    }
    
    InteractionUtils.showFeedback(type, messages[type])
    InteractionUtils.hapticFeedback('light')
  },

  // 确认对话框演示
  async showConfirmDemo() {
    const result = await InteractionUtils.showConfirm({
      title: '确认操作',
      content: '您确定要执行此操作吗？这个操作不可撤销。',
      confirmText: '确定',
      cancelText: '取消'
    })
    
    if (result.confirmed) {
      InteractionUtils.showFeedback('success', '操作已确认')
    } else {
      InteractionUtils.showFeedback('info', '操作已取消')
    }
  },

  // 操作菜单演示
  async showActionSheetDemo() {
    const items = ['拍照', '从相册选择', '查看大图', '删除']
    const result = await InteractionUtils.showActionSheet(items)
    
    if (!result.cancelled) {
      InteractionUtils.showFeedback('info', `您选择了：${result.selectedItem}`)
    }
  },

  // 表单输入演示
  onFormInput(e) {
    const { field } = e.currentTarget.dataset
    const { value } = e.detail
    
    this.setData({
      [`formData.${field}`]: value
    })
  },

  // 表单验证演示
  validateForm() {
    const rules = {
      username: {
        required: true,
        minLength: 2,
        maxLength: 20,
        label: '用户名'
      },
      email: {
        required: true,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        patternMessage: '请输入有效的邮箱地址',
        label: '邮箱'
      },
      password: {
        required: true,
        minLength: 6,
        label: '密码'
      }
    }
    
    const result = InteractionUtils.validateForm(this.data.formData, rules)
    
    if (result.isValid) {
      InteractionUtils.showFeedback('success', '表单验证通过')
      InteractionUtils.hapticFeedback('medium')
    } else {
      InteractionUtils.showFeedback('error', result.firstError.message)
      InteractionUtils.hapticFeedback('heavy')
    }
  },

  // 动画演示
  playAnimation(e) {
    const animation = e.currentTarget.dataset.animation
    
    this.setData({
      animationClass: animation
    })
    
    // 重置动画
    setTimeout(() => {
      this.setData({
        animationClass: ''
      })
    }, 1000)
  },

  // 触觉反馈演示
  hapticFeedbackDemo(e) {
    const type = e.currentTarget.dataset.type
    InteractionUtils.hapticFeedback(type)
    InteractionUtils.showFeedback('info', `${type} 触觉反馈`)
  },

  // 网络状态检查演示
  async checkNetworkDemo() {
    InteractionUtils.showLoading('检查中...')
    
    const networkStatus = await InteractionUtils.checkNetworkStatus()
    
    InteractionUtils.hideLoading()
    
    const statusText = networkStatus.isConnected 
      ? `网络已连接 (${networkStatus.networkType})`
      : '网络未连接'
    
    InteractionUtils.showFeedback('info', statusText)
  },

  // 防抖演示
  debouncedAction: InteractionUtils.debounce(function() {
    InteractionUtils.showFeedback('info', '防抖函数执行')
  }, 1000),

  // 节流演示
  throttledAction: InteractionUtils.throttle(function() {
    InteractionUtils.showFeedback('info', '节流函数执行')
  }, 1000),

  // 错误处理演示
  errorHandlingDemo() {
    try {
      // 模拟错误
      throw new Error('这是一个模拟错误')
    } catch (error) {
      InteractionUtils.handleError(error, '错误处理演示')
    }
  }
})