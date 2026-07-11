// 用户行为分析和统计系统
class AnalyticsService {
  constructor() {
    this.events = [];
    this.sessionId = this.generateSessionId();
    this.userId = null;
    this.deviceInfo = this.getDeviceInfo();
    this.isEnabled = true;
  }

  // 生成会话ID
  generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // 获取设备信息
  getDeviceInfo() {
    try {
      const systemInfo = wx.getSystemInfoSync();
      return {
        platform: systemInfo.platform,
        system: systemInfo.system,
        version: systemInfo.version,
        model: systemInfo.model,
        pixelRatio: systemInfo.pixelRatio,
        screenWidth: systemInfo.screenWidth,
        screenHeight: systemInfo.screenHeight,
        language: systemInfo.language,
        wechatVersion: systemInfo.version
      };
    } catch (error) {
      console.error('Failed to get device info:', error);
      return {};
    }
  }

  // 设置用户ID
  setUserId(userId) {
    this.userId = userId;
  }

  // 启用/禁用分析
  setEnabled(enabled) {
    this.isEnabled = enabled;
  }

  // 记录页面访问
  trackPageView(pageName, pageParams = {}) {
    if (!this.isEnabled) return;

    const event = {
      type: 'page_view',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userId: this.userId,
      data: {
        pageName,
        pageParams,
        referrer: getCurrentPages().length > 1 ? getCurrentPages()[getCurrentPages().length - 2].route : null
      }
    };

    this.recordEvent(event);
  }

  // 记录用户行为事件
  trackEvent(eventName, eventData = {}) {
    if (!this.isEnabled) return;

    const event = {
      type: 'user_action',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userId: this.userId,
      data: {
        eventName,
        eventData,
        currentPage: getCurrentPages()[getCurrentPages().length - 1]?.route
      }
    };

    this.recordEvent(event);
  }

  // 记录搜索行为
  trackSearch(query, results, category = null) {
    if (!this.isEnabled) return;

    const event = {
      type: 'search',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userId: this.userId,
      data: {
        query,
        resultsCount: results.length,
        category,
        hasResults: results.length > 0
      }
    };

    this.recordEvent(event);
  }

  // 记录功能使用
  trackFeatureUsage(featureName, duration = null, success = true) {
    if (!this.isEnabled) return;

    const event = {
      type: 'feature_usage',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userId: this.userId,
      data: {
        featureName,
        duration,
        success,
        timestamp: Date.now()
      }
    };

    this.recordEvent(event);
  }

  // 记录错误事件
  trackError(error, context = {}) {
    const event = {
      type: 'error',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userId: this.userId,
      data: {
        message: error.message || error,
        stack: error.stack,
        context,
        currentPage: getCurrentPages()[getCurrentPages().length - 1]?.route
      }
    };

    this.recordEvent(event);
  }

  // 记录性能指标
  trackPerformance(metricName, value, unit = 'ms') {
    if (!this.isEnabled) return;

    const event = {
      type: 'performance',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userId: this.userId,
      data: {
        metricName,
        value,
        unit,
        deviceInfo: this.deviceInfo
      }
    };

    this.recordEvent(event);
  }

  // 记录用户偏好
  trackUserPreference(preferenceType, preferenceValue) {
    if (!this.isEnabled) return;

    const event = {
      type: 'user_preference',
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userId: this.userId,
      data: {
        preferenceType,
        preferenceValue
      }
    };

    this.recordEvent(event);
  }

  // 记录事件到本地存储
  recordEvent(event) {
    try {
      // 添加设备信息
      event.deviceInfo = this.deviceInfo;
      
      // 存储到本地队列
      this.events.push(event);
      
      // 如果事件队列过大，发送数据
      if (this.events.length >= 50) {
        this.flushEvents();
      }
      
      // 立即发送错误事件
      if (event.type === 'error') {
        this.sendEvents([event]);
      }
      
    } catch (error) {
      console.error('Failed to record event:', error);
    }
  }

  // 发送事件到服务器
  async sendEvents(events) {
    if (!events || events.length === 0) return;

    try {
      const response = await wx.request({
        url: 'https://api.kanghe-health.com/analytics/events',
        method: 'POST',
        data: {
          events,
          appVersion: '1.0.0',
          timestamp: Date.now()
        },
        header: {
          'Content-Type': 'application/json'
        }
      });

      if (response.statusCode === 200) {
        console.log(`Successfully sent ${events.length} analytics events`);
        return true;
      } else {
        throw new Error(`Server returned status ${response.statusCode}`);
      }
    } catch (error) {
      console.error('Failed to send analytics events:', error);
      // 将失败的事件重新加入队列
      this.events.unshift(...events);
      return false;
    }
  }

  // 批量发送事件
  async flushEvents() {
    if (this.events.length === 0) return;

    const eventsToSend = [...this.events];
    this.events = [];

    const success = await this.sendEvents(eventsToSend);
    if (!success) {
      // 如果发送失败，保留最近的事件
      this.events = eventsToSend.slice(-20).concat(this.events);
    }
  }

  // 获取本地统计数据
  getLocalStats() {
    try {
      const stats = wx.getStorageSync('analytics_stats') || {
        totalEvents: 0,
        sessionCount: 0,
        lastActiveDate: null,
        featureUsage: {},
        errorCount: 0
      };

      return stats;
    } catch (error) {
      console.error('Failed to get local stats:', error);
      return {};
    }
  }

  // 更新本地统计数据
  updateLocalStats(newData) {
    try {
      const currentStats = this.getLocalStats();
      const updatedStats = { ...currentStats, ...newData };
      wx.setStorageSync('analytics_stats', updatedStats);
    } catch (error) {
      console.error('Failed to update local stats:', error);
    }
  }

  // 生成使用报告
  generateUsageReport() {
    const stats = this.getLocalStats();
    const currentEvents = this.events;

    // 分析当前会话的事件
    const sessionEvents = currentEvents.filter(event => event.sessionId === this.sessionId);
    const pageViews = sessionEvents.filter(event => event.type === 'page_view');
    const userActions = sessionEvents.filter(event => event.type === 'user_action');
    const searches = sessionEvents.filter(event => event.type === 'search');

    return {
      session: {
        sessionId: this.sessionId,
        duration: Date.now() - (sessionEvents[0]?.timestamp || Date.now()),
        pageViews: pageViews.length,
        userActions: userActions.length,
        searches: searches.length
      },
      overall: {
        totalEvents: stats.totalEvents + currentEvents.length,
        sessionCount: stats.sessionCount,
        errorCount: stats.errorCount,
        lastActiveDate: stats.lastActiveDate
      },
      device: this.deviceInfo
    };
  }

  // 清理旧数据
  cleanup() {
    try {
      // 只保留最近100个事件
      if (this.events.length > 100) {
        this.events = this.events.slice(-100);
      }

      // 清理本地存储中的旧数据
      const stats = this.getLocalStats();
      const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      
      if (stats.lastActiveDate && stats.lastActiveDate < oneWeekAgo) {
        // 重置统计数据
        this.updateLocalStats({
          totalEvents: 0,
          sessionCount: 0,
          featureUsage: {},
          errorCount: 0
        });
      }
    } catch (error) {
      console.error('Failed to cleanup analytics data:', error);
    }
  }
}

// 创建全局实例
const analytics = new AnalyticsService();

// 导出实例和工具函数
module.exports = {
  analytics,
  
  // 便捷方法
  trackPageView: (pageName, params) => analytics.trackPageView(pageName, params),
  trackEvent: (eventName, data) => analytics.trackEvent(eventName, data),
  trackSearch: (query, results, category) => analytics.trackSearch(query, results, category),
  trackFeature: (featureName, duration, success) => analytics.trackFeatureUsage(featureName, duration, success),
  trackError: (error, context) => analytics.trackError(error, context),
  trackPerformance: (metricName, value, unit) => analytics.trackPerformance(metricName, value, unit),
  
  // 配置方法
  setUserId: (userId) => analytics.setUserId(userId),
  setEnabled: (enabled) => analytics.setEnabled(enabled),
  
  // 数据方法
  flushEvents: () => analytics.flushEvents(),
  generateReport: () => analytics.generateUsageReport(),
  cleanup: () => analytics.cleanup()
};