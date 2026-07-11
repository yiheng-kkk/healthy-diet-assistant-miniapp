// 监控系统初始化脚本
const { monitoringDashboard } = require('./monitoring-dashboard');

// 监控系统配置
const MONITORING_CONFIG = {
  // 是否启用监控
  enabled: true,
  
  // 数据发送间隔（毫秒）
  reportInterval: 10 * 60 * 1000, // 10分钟
  
  // 警报规则配置
  alertRules: {
    errorRate: { 
      threshold: 0.05,    // 5% 错误率
      enabled: true 
    },
    responseTime: { 
      threshold: 3000,    // 3秒响应时间
      enabled: true 
    },
    memoryUsage: { 
      threshold: 100,     // 100MB 内存使用
      enabled: true 
    },
    crashRate: { 
      threshold: 0.01,    // 1% 崩溃率
      enabled: true 
    }
  },
  
  // 数据保留策略
  dataRetention: {
    events: 7 * 24 * 60 * 60 * 1000,      // 7天
    errors: 30 * 24 * 60 * 60 * 1000,     // 30天
    performance: 7 * 24 * 60 * 60 * 1000  // 7天
  }
};

// 初始化监控系统
function initializeMonitoring() {
  try {
    console.log('Initializing monitoring system...');
    
    // 检查是否启用监控
    if (!MONITORING_CONFIG.enabled) {
      console.log('Monitoring is disabled');
      return;
    }
    
    // 初始化监控仪表板
    monitoringDashboard.init();
    
    // 配置警报规则
    monitoringDashboard.configureAlerts(MONITORING_CONFIG.alertRules);
    
    // 设置应用生命周期监听
    setupAppLifecycleMonitoring();
    
    // 设置定期清理
    setupPeriodicCleanup();
    
    console.log('Monitoring system initialized successfully');
    
    // 返回监控实例供外部使用
    return {
      dashboard: monitoringDashboard,
      config: MONITORING_CONFIG
    };
    
  } catch (error) {
    console.error('Failed to initialize monitoring system:', error);
    return null;
  }
}

// 设置应用生命周期监控
function setupAppLifecycleMonitoring() {
  try {
    // 监听应用启动
    const originalOnLaunch = App.onLaunch;
    App.onLaunch = function(options) {
      console.log('App launched, starting monitoring');
      
      // 记录应用启动事件
      const { analytics } = require('./analytics');
      analytics.trackEvent('app_launch', {
        launchOptions: options,
        timestamp: Date.now()
      });
      
      if (originalOnLaunch) {
        return originalOnLaunch.call(this, options);
      }
    };
    
    // 监听应用显示
    const originalOnShow = App.onShow;
    App.onShow = function(options) {
      console.log('App shown, resuming monitoring');
      
      // 记录应用显示事件
      const { analytics } = require('./analytics');
      analytics.trackEvent('app_show', {
        showOptions: options,
        timestamp: Date.now()
      });
      
      if (originalOnShow) {
        return originalOnShow.call(this, options);
      }
    };
    
    // 监听应用隐藏
    const originalOnHide = App.onHide;
    App.onHide = function() {
      console.log('App hidden, flushing monitoring data');
      
      // 发送待发送的数据
      const { analytics } = require('./analytics');
      analytics.flushEvents();
      
      const { errorLogger } = require('./error-logger');
      errorLogger.sendLogs();
      
      if (originalOnHide) {
        return originalOnHide.call(this);
      }
    };
    
  } catch (error) {
    console.error('Failed to setup app lifecycle monitoring:', error);
  }
}

// 设置定期清理
function setupPeriodicCleanup() {
  try {
    // 每小时清理一次旧数据
    setInterval(() => {
      console.log('Running periodic monitoring data cleanup');
      
      const { analytics } = require('./analytics');
      const { errorLogger } = require('./error-logger');
      
      // 清理旧数据
      analytics.cleanup();
      errorLogger.cleanup();
      
    }, 60 * 60 * 1000); // 1小时
    
  } catch (error) {
    console.error('Failed to setup periodic cleanup:', error);
  }
}

// 获取监控状态
function getMonitoringStatus() {
  try {
    return {
      enabled: MONITORING_CONFIG.enabled,
      dashboard: monitoringDashboard.getStatus(),
      config: MONITORING_CONFIG
    };
  } catch (error) {
    console.error('Failed to get monitoring status:', error);
    return null;
  }
}

// 停止监控系统
function stopMonitoring() {
  try {
    console.log('Stopping monitoring system...');
    
    monitoringDashboard.stop();
    
    console.log('Monitoring system stopped');
  } catch (error) {
    console.error('Failed to stop monitoring system:', error);
  }
}

// 手动发送监控报告
function sendManualReport() {
  try {
    console.log('Generating manual monitoring report...');
    
    const report = monitoringDashboard.generateReport();
    if (report) {
      console.log('Manual report generated:', {
        reportId: report.reportId,
        health: report.summary.health,
        score: report.summary.score
      });
      return report;
    }
    
    return null;
  } catch (error) {
    console.error('Failed to generate manual report:', error);
    return null;
  }
}

// 导出监控数据
function exportMonitoringData(timeRange = '24h') {
  try {
    console.log(`Exporting monitoring data for ${timeRange}...`);
    
    const exportData = monitoringDashboard.exportData(timeRange);
    if (exportData) {
      console.log('Monitoring data exported successfully');
      return exportData;
    }
    
    return null;
  } catch (error) {
    console.error('Failed to export monitoring data:', error);
    return null;
  }
}

// 更新监控配置
function updateMonitoringConfig(newConfig) {
  try {
    console.log('Updating monitoring configuration...');
    
    // 合并配置
    Object.assign(MONITORING_CONFIG, newConfig);
    
    // 更新警报规则
    if (newConfig.alertRules) {
      monitoringDashboard.configureAlerts(newConfig.alertRules);
    }
    
    console.log('Monitoring configuration updated');
    return true;
  } catch (error) {
    console.error('Failed to update monitoring configuration:', error);
    return false;
  }
}

module.exports = {
  // 主要方法
  initializeMonitoring,
  stopMonitoring,
  
  // 状态和报告
  getMonitoringStatus,
  sendManualReport,
  exportMonitoringData,
  
  // 配置管理
  updateMonitoringConfig,
  
  // 配置常量
  MONITORING_CONFIG
};