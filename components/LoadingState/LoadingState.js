// components/LoadingState/LoadingState.js
Component({
  properties: {
    // 加载状态类型
    type: {
      type: String,
      value: 'spinner' // spinner, skeleton, wave, pulse
    },
    // 加载文本
    text: {
      type: String,
      value: '加载中...'
    },
    // 是否显示文本
    showText: {
      type: Boolean,
      value: true
    },
    // 大小
    size: {
      type: String,
      value: 'medium' // small, medium, large
    },
    // 颜色
    color: {
      type: String,
      value: '#1677FF'
    },
    // 是否全屏显示
    fullscreen: {
      type: Boolean,
      value: false
    },
    // 背景遮罩
    mask: {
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
    sizeMap: {
      small: {
        spinner: '40rpx',
        text: '24rpx'
      },
      medium: {
        spinner: '60rpx',
        text: '28rpx'
      },
      large: {
        spinner: '80rpx',
        text: '32rpx'
      }
    }
  },

  methods: {
    // 获取尺寸样式
    getSizeStyle() {
      const sizeConfig = this.data.sizeMap[this.properties.size] || this.data.sizeMap.medium
      return {
        spinnerSize: sizeConfig.spinner,
        textSize: sizeConfig.text
      }
    },

    // 点击遮罩
    onMaskTap() {
      this.triggerEvent('masktap')
    }
  }
})