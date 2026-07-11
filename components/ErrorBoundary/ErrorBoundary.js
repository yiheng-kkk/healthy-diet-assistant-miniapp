// components/ErrorBoundary/ErrorBoundary.js
// 错误边界组件

const errorHandler = require('../../utils/errorHandler')

Component({
  properties: {
    // 是否显示错误详情
    showDetails: {
      type: Boolean,
      value: false
    },
    // 自定义错误消息
    customMessage: {
      type: String,
      value: ''
    },
    // 是否显示重试按钮
    showRetry: {
      type: Boolean,
      value: true
    }
  },

  data: {
    hasError: false,
    errorInfo: null,
    isRetrying: false
  },

  methods: {
    /**
     * 捕获错误
     * @param {Error} error 错误对象
     * @param {Object} context 错误上下文
     */
    catchError(error, context = {}) {
      const errorInfo = errorHandler.handleError(error, {
        ...context,
        component: 'ErrorBoundary'
      })

      this.setData({
        hasError: true,
        errorInfo,
        isRetrying: false
      })
    },

    /**
     * 重试操作
     */
    onRetry() {
      this.setData({
        isRetrying: true
      })

      // 延迟重置错误状态，给用户反馈
      setTimeout(() => {
        this.setData({
          hasError: false,
          errorInfo: null,
          isRetrying: false
        })

        // 触发重试事件
        this.triggerEvent('retry', {
          errorInfo: this.data.errorInfo
        })
      }, 500)
    },

    /**
     * 关闭错误提示
     */
    onClose() {
      this.setData({
        hasError: false,
        errorInfo: null
      })

      this.triggerEvent('close')
    },

    /**
     * 查看错误详情
     */
    onShowDetails() {
      const errorInfo = this.data.errorInfo
      if (!errorInfo) return

      wx.showModal({
        title: '错误详情',
        content: `错误ID: ${errorInfo.id}\n时间: ${new Date(errorInfo.timestamp).toLocaleString()}\n类型: ${errorInfo.type}\n消息: ${errorInfo.message}`,
        showCancel: true,
        confirmText: '复制',
        cancelText: '关闭',
        success: (res) => {
          if (res.confirm) {
            wx.setClipboardData({
              data: JSON.stringify(errorInfo, null, 2),
              success: () => {
                wx.showToast({
                  title: '错误信息已复制',
                  icon: 'success'
                })
              }
            })
          }
        }
      })
    },

    /**
     * 反馈错误
     */
    onFeedback() {
      const errorInfo = this.data.errorInfo
      if (!errorInfo) return

      // 跳转到反馈页面，携带错误信息
      wx.navigateTo({
        url: `/pages/feedback/feedback?errorId=${errorInfo.id}`
      })
    }
  },

  lifetimes: {
    attached() {
      // 组件初始化时注册全局错误监听
      this.errorListener = (error, context) => {
        this.catchError(error, context)
      }
    },

    detached() {
      // 组件销毁时清理监听器
      if (this.errorListener) {
        this.errorListener = null
      }
    }
  }
})