// 错误追踪工具
// 用于捕获和分析语法错误

const errorTracker = {
  errors: [],
  
  // 捕获错误
  captureError: function(error, context) {
    const errorInfo = {
      timestamp: Date.now(),
      message: error.message || error,
      stack: error.stack,
      context: context || 'unknown',
      type: this.classifyError(error)
    };
    
    this.errors.push(errorInfo);
    console.error('Error captured:', errorInfo);
    
    // 只保留最近20个错误
    if (this.errors.length > 20) {
      this.errors.shift();
    }
    
    return errorInfo;
  },
  
  // 分类错误
  classifyError: function(error) {
    const message = error.message || error.toString();
    
    if (message.includes('Unexpected token')) {
      return 'syntax';
    } else if (message.includes('is not defined')) {
      return 'reference';
    } else if (message.includes('Cannot read property')) {
      return 'property';
    } else if (message.includes('is not a function')) {
      return 'function';
    } else {
      return 'other';
    }
  },
  
  // 获取错误报告
  getErrorReport: function() {
    return {
      totalErrors: this.errors.length,
      recentErrors: this.errors.slice(-5),
      errorTypes: this.getErrorTypeStats(),
      suggestions: this.generateSuggestions()
    };
  },
  
  // 获取错误类型统计
  getErrorTypeStats: function() {
    const stats = {};
    this.errors.forEach(function(error) {
      stats[error.type] = (stats[error.type] || 0) + 1;
    });
    return stats;
  },
  
  // 生成修复建议
  generateSuggestions: function() {
    const suggestions = [];
    const syntaxErrors = this.errors.filter(function(error) {
      return error.type === 'syntax';
    });
    
    if (syntaxErrors.length > 0) {
      suggestions.push({
        type: 'syntax',
        message: '检测到语法错误，建议检查对象字面量、模板字符串和函数定义的语法'
      });
    }
    
    return suggestions;
  },
  
  // 清除错误记录
  clearErrors: function() {
    this.errors = [];
    console.log('Error records cleared');
  }
};

// 全局错误处理
if (typeof wx !== 'undefined') {
  const originalOnError = wx.onError;
  wx.onError = function(error) {
    errorTracker.captureError(error, 'wx.onError');
    if (originalOnError) {
      originalOnError.call(this, error);
    }
  };
}

module.exports = errorTracker;