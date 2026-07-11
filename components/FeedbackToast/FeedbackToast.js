// components/FeedbackToast/FeedbackToast.js
Component({
  properties: {
    // 是否显示
    show: {
      type: Boolean,
      value: false
    },
    // 类型：success, error, warning, info, loading
    type: {
      type: String,
      value: 'info'
    },
    // 消息内容
    message: {
      type: String,
      value: ''
    },
    // 显示时长（毫秒）
    duration: {
      type: Number,
      value: 2000
    },
    // 位置：top, center, bottom
    position: {
      type: String,
      value: 'center'
    },
    // 是否显示图标
    showIcon: {
      type: Boolean,
      value: true
    },
    // 自定义图标
    customIcon: {
      type: String,
      value: ''
    },
    // 是否可以点击关闭
    closable: {
      type: Boolean,
      value: false
    },
    // 自定义样式类
    customClass: {
      type: String,
      value: ''
    }
  },

  data: {
    visible: false,
    animating: false,
    timer: null,
    iconMap: {
      success: 'check-circle',
      error: 'x-circle',
      warning: 'alert-triangle',
      info: 'info',
      loading: 'loader'
    }
  },

  observers: {
    'show': function(show) {
      if (show) {
        this.showToast()
      } else {
        this.hideToast()
      }
    }
  },

  lifetimes: {
    detached() {
      this.clearTimer()
    }
  },

  methods: {
    // 显示提示
    showToast() {
      if (this.data.animating) return
      
      this.setData({
        visible: true,
        animating: true
      })

      // 触发显示动画
      setTimeout(() => {
        this.setData({ animating: false })
      }, 300)

      // 自动隐藏
      if (this.properties.duration > 0 && this.properties.type !== 'loading') {
        this.data.timer = setTimeout(() => {
          this.hideToast()
        }, this.properties.duration)
      }

      // 触发显示事件
      this.triggerEvent('show', {
        type: this.properties.type,
        message: this.properties.message
      })
    },

    // 隐藏提示
    hideToast() {
      if (!this.data.visible) return

      this.clearTimer()
      this.setData({
        visible: false,
        animating: true
      })

      // 触发隐藏动画
      setTimeout(() => {
        this.setData({ animating: false })
        this.triggerEvent('hide')
      }, 300)
    },

    // 清除定时器
    clearTimer() {
      if (this.data.timer) {
        clearTimeout(this.data.timer)
        this.setData({ timer: null })
      }
    },

    // 点击关闭
    onClose() {
      if (this.properties.closable) {
        this.hideToast()
        this.triggerEvent('close')
      }
    },

    // 点击遮罩
    onMaskTap() {
      if (this.properties.closable) {
        this.hideToast()
      }
    },

    // 获取图标名称
    getIconName() {
      return this.properties.customIcon || this.data.iconMap[this.properties.type] || 'info'
    },

    // 获取样式类
    getToastClass() {
      const classes = ['feedback-toast']
      
      classes.push(`toast-${this.properties.type}`)
      classes.push(`toast-${this.properties.position}`)
      
      if (this.data.visible) {
        classes.push('toast-show')
      }
      
      if (this.data.animating) {
        classes.push('toast-animating')
      }
      
      if (this.properties.customClass) {
        classes.push(this.properties.customClass)
      }
      
      return classes.join(' ')
    }
  }
})