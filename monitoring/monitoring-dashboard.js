// 监控数据仪表板和报告生成
const { analytics } = require('./analytics');
const { performanceMonitor } = require('./performance-monitor');
const { errorLogger } = require('./error-logger');

class MonitoringDashboard {
  constructor() {
    this.isInitialized = false;
    this.reportInterval = null;
    this.alertRules = {
      errorRate: { threshold: 0.05, enabled: true },
      responseTime: { threshold: 3000, enabled: true },
      memoryUsage: { threshold: 100, enabled: true },
      crashRate: { threshold: 0.01, enabled: true }
    };
  }

  // 初始化监控仪表板
  init() {
    if (this.isInitialized) return;
    
    try {
      // 初始化各个监控模块
      analytics.setEnabled(true);
      performanceMonitor.startMonitoring();
      errorLogger.init();
      
      // 开始定期报告
      this.startPeriodicReporting();
      
      this.isInitialized = true;
      console.log('Monitoring dashboard initialized');
      
    } catch (error) {
      console.error('Failed to initialize monitoring dashboard:', error);
    }
  }

  // 停止监控
  stop() {
    if (!this.isInitialized) return;
    
    try {
      performanceMonitor.stopMonitoring();
      
      if (this.reportInterval) {
        clearInterval(this.reportInterval);
        this.reportInterval = null;
      }
      
      this.isInitialized = false;
      console.log('Monitoring dashboard stopped');
      
    } catch (error) {
      console.error('Failed to stop monitoring dashboard:', error);
    }
  }

  // 开始定期报告
  startPeriodicReporting() {
    // 每10分钟生成一次报告
    this.reportInterval = setInterval(() => {
      this.generateAndSendReport();
    }, 10 * 60 * 1000);
  }

  // 生成综合监控报告
  generateComprehensiveReport() {
    try {
      const timestamp = Date.now();
      
      // 获取各模块数据
      const analyticsReport = analytics.generateReport();
      const performanceReport = performanceMonitor.generateReport();
      const errorReport = errorLogger.generateErrorReport();
      
      // 生成综合报告
      const comprehensiveReport = {
        timestamp,
        reportId: this.generateReportId(),
        summary: this.generateSummary(analyticsReport, performanceReport, errorReport),
        analytics: analyticsReport,
        performance: performanceReport,
        errors: errorReport,
        alerts: this.checkAlerts(performanceReport, errorReport),
        recommendations: this.generateRecommendations(performanceReport, errorReport),
        metadata: {
          appVersion: '1.0.0',
          reportVersion: '1.0',
          generatedAt: new Date().toISOString()
        }
      };
      
      return comprehensiveReport;
      
    } catch (error) {
      console.error('Failed to generate comprehensive report:', error);
      return null;
    }
  }

  // 生成报告摘要
  generateSummary(analyticsReport, performanceReport, errorReport) {
    const summary = {
      health: 'good', // good, warning, critical
      score: 100,     // 0-100
      issues: [],
      highlights: []
    };
    
    try {
      // 计算健康分数
      let score = 100;
      
      // 错误率影响
      if (errorReport.summary.errorRate > 0.05) {
        score -= 30;
        summary.issues.push('High error rate detected');
        summary.health = 'warning';
      }
      
      // 性能影响
      if (performanceReport.metrics.page_performance) {
        const avgLoadTime = performanceReport.metrics.page_performance.avg;
        if (avgLoadTime > 3000) {
          score -= 20;
          summary.issues.push('Slow page load times');
          summary.health = 'warning';
        }
      }
      
      // 内存使用影响
      if (performanceReport.metrics.memory_usage) {
        const avgMemory = performanceReport.metrics.memory_usage.avg;
        if (avgMemory > 100) {
          score -= 15;
          summary.issues.push('High memory usage');
        }
      }
      
      // 设置健康状态
      if (score < 60) {
        summary.health = 'critical';
      } else if (score < 80) {
        summary.health = 'warning';
      }
      
      summary.score = Math.max(0, score);
      
      // 添加亮点
      if (analyticsReport.session.userActions > 10) {
        summary.highlights.push('High user engagement');
      }
      
      if (errorReport.summary.recentErrors === 0) {
        summary.highlights.push('No recent errors');
      }
      
    } catch (error) {
      console.error('Failed to generate summary:', error);
      summary.health = 'unknown';
      summary.score = 0;
    }
    
    return summary;
  }

  // 检查警报规则
  checkAlerts(performanceReport, errorReport) {
    const alerts = [];
    
    try {
      // 检查错误率警报
      if (this.alertRules.errorRate.enabled) {
        const errorRate = errorReport.summary.errorRate;
        if (errorRate > this.alertRules.errorRate.threshold) {
          alerts.push({
            type: 'error_rate',
            severity: 'high',
            message: `Error rate (${(errorRate * 100).toFixed(2)}%) exceeds threshold`,
            value: errorRate,
            threshold: this.alertRules.errorRate.threshold,
            timestamp: Date.now()
          });
        }
      }
      
      // 检查响应时间警报
      if (this.alertRules.responseTime.enabled && performanceReport.metrics.api_request) {
        const avgResponseTime = performanceReport.metrics.api_request.avg;
        if (avgResponseTime > this.alertRules.responseTime.threshold) {
          alerts.push({
            type: 'response_time',
            severity: 'medium',
            message: `Average response time (${avgResponseTime}ms) exceeds threshold`,
            value: avgResponseTime,
            threshold: this.alertRules.responseTime.threshold,
            timestamp: Date.now()
          });
        }
      }
      
      // 检查内存使用警报
      if (this.alertRules.memoryUsage.enabled && performanceReport.metrics.memory_usage) {
        const avgMemory = performanceReport.metrics.memory_usage.avg;
        if (avgMemory > this.alertRules.memoryUsage.threshold) {
          alerts.push({
            type: 'memory_usage',
            severity: 'medium',
            message: `Average memory usage (${avgMemory}MB) exceeds threshold`,
            value: avgMemory,
            threshold: this.alertRules.memoryUsage.threshold,
            timestamp: Date.now()
          });
        }
      }
      
    } catch (error) {
      console.error('Failed to check alerts:', error);
    }
    
    return alerts;
  }

  // 生成改进建议
  generateRecommendations(performanceReport, errorReport) {
    const recommendations = [];
    
    try {
      // 性能优化建议
      if (performanceReport.metrics.page_performance) {
        const avgLoadTime = performanceReport.metrics.page_performance.avg;
        if (avgLoadTime > 2000) {
          recommendations.push({
            type: 'performance',
            priority: 'high',
            title: '优化页面加载性能',
            description: '页面平均加载时间较长，建议优化图片加载、减少同步请求',
            impact: 'high',
            effort: 'medium'
          });
        }
      }
      
      // 错误处理建议
      if (errorReport.summary.totalErrors > 10) {
        const topErrorCategory = Object.keys(errorReport.categories)[0];
        recommendations.push({
          type: 'error_handling',
          priority: 'high',
          title: `改进${topErrorCategory}错误处理`,
          description: `${topErrorCategory}类错误较多，建议加强错误处理和用户提示`,
          impact: 'high',
          effort: 'low'
        });
      }
      
      // 内存优化建议
      if (performanceReport.metrics.memory_usage) {
        const maxMemory = performanceReport.metrics.memory_usage.max;
        if (maxMemory > 150) {
          recommendations.push({
            type: 'memory',
            priority: 'medium',
            title: '优化内存使用',
            description: '内存使用峰值较高，建议优化数据缓存策略和页面栈管理',
            impact: 'medium',
            effort: 'medium'
          });
        }
      }
      
      // 用户体验建议
      if (errorReport.summary.recentErrors > 5) {
        recommendations.push({
          type: 'user_experience',
          priority: 'medium',
          title: '改善错误用户体验',
          description: '近期错误较多，建议优化错误提示和降级处理',
          impact: 'medium',
          effort: 'low'
        });
      }
      
    } catch (error) {
      console.error('Failed to generate recommendations:', error);
    }
    
    return recommendations;
  }

  // 生成并发送报告
  async generateAndSendReport() {
    try {
      const report = this.generateComprehensiveReport();
      if (!report) return;
      
      // 发送到服务器
      await this.sendReport(report);
      
      // 检查是否需要立即处理的警报
      if (report.alerts && report.alerts.length > 0) {
        await this.handleCriticalAlerts(report.alerts);
      }
      
      console.log('Monitoring report generated and sent successfully');
      
    } catch (error) {
      console.error('Failed to generate and send report:', error);
    }
  }

  // 发送报告到服务器
  async sendReport(report) {
    try {
      await wx.request({
        url: 'https://api.kanghe-health.com/monitoring/reports',
        method: 'POST',
        data: report,
        header: {
          'Content-Type': 'application/json'
        }
      });
    } catch (error) {
      console.error('Failed to send monitoring report:', error);
      throw error;
    }
  }

  // 处理严重警报
  async handleCriticalAlerts(alerts) {
    const criticalAlerts = alerts.filter(alert => alert.severity === 'high');
    
    if (criticalAlerts.length > 0) {
      try {
        await wx.request({
          url: 'https://api.kanghe-health.com/monitoring/alerts/critical',
          method: 'POST',
          data: {
            alerts: criticalAlerts,
            timestamp: Date.now(),
            requiresImmediate: true
          },
          header: {
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`Sent ${criticalAlerts.length} critical alerts`);
      } catch (error) {
        console.error('Failed to send critical alerts:', error);
      }
    }
  }

  // 获取实时监控数据
  getRealTimeData() {
    try {
      return {
        analytics: analytics.generateReport(),
        performance: performanceMonitor.getStats(),
        errors: errorLogger.getStats(),
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Failed to get real-time data:', error);
      return null;
    }
  }

  // 导出监控数据
  exportData(timeRange = '24h') {
    try {
      const report = this.generateComprehensiveReport();
      
      // 格式化为可导出的数据
      const exportData = {
        exportedAt: new Date().toISOString(),
        timeRange,
        data: report,
        format: 'json',
        version: '1.0'
      };
      
      return exportData;
    } catch (error) {
      console.error('Failed to export monitoring data:', error);
      return null;
    }
  }

  // 配置警报规则
  configureAlerts(rules) {
    try {
      this.alertRules = { ...this.alertRules, ...rules };
      console.log('Alert rules updated:', this.alertRules);
    } catch (error) {
      console.error('Failed to configure alerts:', error);
    }
  }

  // 生成报告ID
  generateReportId() {
    return 'report_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // 获取监控状态
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      isReporting: this.reportInterval !== null,
      alertRules: this.alertRules,
      lastReportTime: this.lastReportTime || null
    };
  }
}

// 创建全局实例
const monitoringDashboard = new MonitoringDashboard();

module.exports = {
  monitoringDashboard,
  
  // 便捷方法
  init: () => monitoringDashboard.init(),
  stop: () => monitoringDashboard.stop(),
  generateReport: () => monitoringDashboard.generateComprehensiveReport(),
  getRealTimeData: () => monitoringDashboard.getRealTimeData(),
  exportData: (timeRange) => monitoringDashboard.exportData(timeRange),
  configureAlerts: (rules) => monitoringDashboard.configureAlerts(rules),
  getStatus: () => monitoringDashboard.getStatus()
};