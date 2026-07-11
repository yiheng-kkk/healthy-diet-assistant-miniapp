// pages/debug/debug.js
const errorTracker = require('../../utils/errorTracker.js');
const codeAnalyzer = require('../../utils/codeAnalyzer.js');

Page({
  data: {
    errorReport: null,
    testResults: [],
    analysisResults: null
  },

  onLoad() {
    console.log('Debug page loaded');
    this.runDiagnostics();
  },

  // 运行诊断测试
  runDiagnostics() {
    const results = [];
    
    // 测试1: 基本语法
    try {
      const test1 = { name: 'test', value: 123 };
      results.push({ test: 'Basic Object', status: 'pass' });
    } catch (error) {
      results.push({ test: 'Basic Object', status: 'fail', error: error.message });
    }
    
    // 测试2: 模板字符串
    try {
      const base = 'https://example.com';
      const test2 = `${base}/path`;
      results.push({ test: 'Template String', status: 'pass' });
    } catch (error) {
      results.push({ test: 'Template String', status: 'fail', error: error.message });
    }
    
    // 测试3: 嵌套对象
    try {
      const test3 = {
        level1: {
          level2: {
            value: 'nested'
          }
        }
      };
      results.push({ test: 'Nested Object', status: 'pass' });
    } catch (error) {
      results.push({ test: 'Nested Object', status: 'fail', error: error.message });
    }
    
    // 测试4: 数组和对象混合
    try {
      const test4 = [
        { id: 1, name: 'item1' },
        { id: 2, name: 'item2' }
      ];
      results.push({ test: 'Array with Objects', status: 'pass' });
    } catch (error) {
      results.push({ test: 'Array with Objects', status: 'fail', error: error.message });
    }
    
    this.setData({ testResults: results });
  },

  // 获取错误报告
  getErrorReport() {
    const report = errorTracker.getErrorReport();
    this.setData({ errorReport: report });
    
    wx.showModal({
      title: '错误报告',
      content: `总错误数: ${report.totalErrors}\n语法错误: ${report.errorTypes.syntax || 0}`,
      showCancel: false
    });
  },

  // 清除错误记录
  clearErrors() {
    errorTracker.clearErrors();
    this.setData({ errorReport: null });
    
    wx.showToast({
      title: '错误记录已清除',
      icon: 'success'
    });
  },

  // 触发测试错误
  triggerTestError() {
    try {
      // 故意创建一个语法错误
      eval('const test = { invalid: syntax: error }');
    } catch (error) {
      errorTracker.captureError(error, 'debug.triggerTestError');
      wx.showToast({
        title: '测试错误已触发',
        icon: 'none'
      });
    }
  },

  // 分析代码
  analyzeCode() {
    // 模拟分析一些可能有问题的代码片段
    const testCodes = [
      {
        name: 'test1.js',
        content: 'const obj = { name: "test", value: 123 };'
      },
      {
        name: 'test2.js',
        content: 'const template = `${baseUrl}/path`;'
      },
      {
        name: 'test3.js',
        content: 'const nested = { level1: { level2: { value: "test" } } };'
      }
    ];
    
    const results = codeAnalyzer.analyzeFiles(testCodes);
    this.setData({ analysisResults: results });
    
    wx.showModal({
      title: '代码分析完成',
      content: `分析了${results.overallSummary.totalFiles}个文件，发现${results.overallSummary.totalIssues}个问题`,
      showCancel: false
    });
  }
});