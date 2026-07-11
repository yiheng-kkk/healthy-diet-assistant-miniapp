// 健康卡片组件
Component({
  properties: {
    // 卡片标题
    title: {
      type: String,
      value: ''
    },
    // 卡片副标题
    subtitle: {
      type: String,
      value: ''
    },
    // 卡片图标
    icon: {
      type: String,
      value: ''
    },
    // 卡片类型
    type: {
      type: String,
      value: 'primary', // primary, secondary, accent, success, warning, error, gradient, nutrition, recommendation, knowledge
    },
    // 卡片尺寸
    size: {
      type: String,
      value: 'normal' // small, normal, large
    },
    // 是否显示头部
    showHeader: {
      type: Boolean,
      value: true
    },
    // 是否显示底部
    showFooter: {
      type: Boolean,
      value: false
    },
    // 徽章文本
    badge: {
      type: String,
      value: ''
    },
    // 是否可点击
    clickable: {
      type: Boolean,
      value: true
    }
  },

  data: {
    
  },

  methods: {
    onCardTap() {
      if (this.properties.clickable) {
        this.triggerEvent('cardtap', {
          title: this.properties.title,
          type: this.properties.type
        });
      }
    }
  }
});