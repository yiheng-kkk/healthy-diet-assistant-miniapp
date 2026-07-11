// 营养进度条组件
Component({
  properties: {
    // 标签名称
    label: {
      type: String,
      value: ''
    },
    // 当前值
    currentValue: {
      type: Number,
      value: 0
    },
    // 目标值
    targetValue: {
      type: Number,
      value: 100
    },
    // 单位
    unit: {
      type: String,
      value: ''
    },
    // 进度条类型
    type: {
      type: String,
      value: 'normal' // normal, mini, circular, calories, protein, carbs, fat, fiber
    },
    // 是否显示目标值
    showTarget: {
      type: Boolean,
      value: true
    },
    // 是否显示指示器
    showIndicator: {
      type: Boolean,
      value: false
    },
    // 是否显示底部信息
    showFooter: {
      type: Boolean,
      value: true
    }
  },

  data: {
    percentage: 0,
    status: 'normal',
    statusText: '正常'
  },

  observers: {
    'currentValue, targetValue': function(current, target) {
      this.calculateProgress(current, target);
    }
  },

  lifetimes: {
    attached() {
      this.calculateProgress(this.properties.currentValue, this.properties.targetValue);
    }
  },

  methods: {
    calculateProgress(current, target) {
      if (target <= 0) {
        this.setData({
          percentage: 0,
          status: 'normal',
          statusText: '正常'
        });
        return;
      }

      const percentage = Math.min(Math.round((current / target) * 100), 100);
      let status = 'normal';
      let statusText = '正常';

      // 根据百分比确定状态
      if (percentage < 50) {
        status = 'low';
        statusText = '偏低';
      } else if (percentage >= 50 && percentage <= 100) {
        status = 'normal';
        statusText = '正常';
      } else if (percentage > 100 && percentage <= 120) {
        status = 'high';
        statusText = '偏高';
      } else {
        status = 'high';
        statusText = '过高';
      }

      // 特殊情况：如果是优秀范围
      if (percentage >= 90 && percentage <= 100) {
        status = 'excellent';
        statusText = '优秀';
      }

      this.setData({
        percentage: Math.min(percentage, 100), // 显示最大100%
        status,
        statusText
      });

      // 触发进度变化事件
      this.triggerEvent('progresschange', {
        percentage,
        status,
        statusText,
        currentValue: current,
        targetValue: target
      });
    },

    // 获取营养素建议
    getNutritionAdvice() {
      const { currentValue, targetValue } = this.properties;
      const { status } = this.data;
      
      let advice = '';
      
      switch (status) {
        case 'low':
          advice = `建议增加摄入，还需要 ${targetValue - currentValue}${this.properties.unit}`;
          break;
        case 'normal':
        case 'excellent':
          advice = '摄入量合理，继续保持';
          break;
        case 'high':
          advice = `摄入量偏高，建议减少 ${currentValue - targetValue}${this.properties.unit}`;
          break;
      }
      
      return advice;
    }
  }
});