/**
 * 平台兼容性测试工具
 * 用于测试iOS和Android平台的兼容性
 */

const deviceAdapter = require('./deviceAdapter.js');

class PlatformCompatibility {
  constructor() {
    this.testResults = {};
    this.deviceInfo = deviceAdapter.deviceAdapter.getDeviceSummary();
  }

  /**
   * 运行所有兼容性测试
   */
  runAllTests() {
    console.log('开始平台兼容性测试...');
    
    const tests = [
      this.testSystemAPIs(),
      this.testUIComponents(),
      this.testTouchInteractions(),
      this.testPerformance(),
      this.testStorageAPIs(),
      this.testNetworkAPIs(),
      this.testMediaAPIs(),
      this.testDeviceAPIs()
    ];

    return Promise.all(tests).then((results) => {
      this.testResults = {
        systemAPIs: results[0],
        uiComponents: results[1],
        touchInteractions: results[2],
        performance: results[3],
        storageAPIs: results[4],
        networkAPIs: results[5],
        mediaAPIs: results[6],
        deviceAPIs: results[7],
        summary: this.generateSummary(results)
      };

      console.log('平台兼容性测试完成:', this.testResults);
      return this.testResults;
    }).catch((error) => {
      console.error('兼容性测试失败:', error);
      return { error: error.message };
    });
  }

  /**
   * 测试系统API兼容性
   */
  testSystemAPIs() {
    const tests = {
      getSystemInfo: this.testAPI('getSystemInfo', () => {
        try {
          // 使用新的API组合
          const deviceInfo = wx.getDeviceInfo();
          const windowInfo = wx.getWindowInfo();
          const appBaseInfo = wx.getAppBaseInfo();
          return { ...deviceInfo, ...windowInfo, ...appBaseInfo };
        } catch (error) {
          // 降级到旧API
          return wx.getSystemInfoSync();
        }
      }),
      getSystemInfoAsync: this.testAPI('getSystemInfoAsync', () => 
        new Promise((resolve, reject) => {
          try {
            // 使用新的API组合
            const deviceInfo = wx.getDeviceInfo();
            const windowInfo = wx.getWindowInfo();
            const appBaseInfo = wx.getAppBaseInfo();
            resolve({ ...deviceInfo, ...windowInfo, ...appBaseInfo });
          } catch (error) {
            // 降级到旧API
            wx.getSystemInfo({
              success: resolve,
              fail: reject
            });
          }
        })
      ),
      canIUse: this.testAPI('canIUse', () => wx.canIUse('getSystemInfo')),
      getUpdateManager: this.testAPI('getUpdateManager', () => wx.getUpdateManager()),
      getLaunchOptionsSync: this.testAPI('getLaunchOptionsSync', () => wx.getLaunchOptionsSync())
    };

    const testPromises = Object.entries(tests).map(([name, test]) => {
      return test.then(result => ({ name, result }));
    });

    return Promise.all(testPromises).then(testResults => {
      const results = {};
      testResults.forEach(({ name, result }) => {
        results[name] = result;
      });
      return results;
    });
  }

  /**
   * 测试UI组件兼容性
   */
  testUIComponents() {
    const tests = {
      showToast: this.testAPI('showToast', () => 
        new Promise((resolve) => {
          wx.showToast({
            title: '测试',
            duration: 100,
            success: resolve,
            fail: resolve
          });
        })
      ),
      showModal: this.testAPI('showModal', () =>
        new Promise((resolve) => {
          wx.showModal({
            title: '测试',
            content: '兼容性测试',
            showCancel: false,
            success: resolve,
            fail: resolve
          });
        })
      ),
      showActionSheet: this.testAPI('showActionSheet', () =>
        new Promise((resolve) => {
          wx.showActionSheet({
            itemList: ['测试'],
            success: resolve,
            fail: resolve
          });
        })
      ),
      showLoading: this.testAPI('showLoading', () =>
        new Promise((resolve) => {
          wx.showLoading({
            title: '测试',
            success: () => {
              wx.hideLoading();
              resolve({ success: true });
            },
            fail: resolve
          });
        })
      )
    };

    const testPromises = Object.entries(tests).map(([name, test]) => {
      return test.then(result => ({ name, result }));
    });

    return Promise.all(testPromises).then(testResults => {
      const results = {};
      testResults.forEach(({ name, result }) => {
        results[name] = result;
      });
      return results;
    });
  }

  /**
   * 测试触摸交互兼容性
   */
  testTouchInteractions() {
    const tests = {
      vibrateShort: this.testAPI('vibrateShort', () =>
        new Promise((resolve) => {
          wx.vibrateShort({
            type: 'light',
            success: resolve,
            fail: resolve
          });
        })
      ),
      vibrateLong: this.testAPI('vibrateLong', () =>
        new Promise((resolve) => {
          wx.vibrateLong({
            success: resolve,
            fail: resolve
          });
        })
      ),
      onAccelerometerChange: this.testAPI('onAccelerometerChange', () => {
        try {
          wx.onAccelerometerChange(() => {});
          wx.offAccelerometerChange();
          return { success: true };
        } catch (error) {
          return { success: false, error: error.message };
        }
      }),
      startAccelerometer: this.testAPI('startAccelerometer', () =>
        new Promise((resolve) => {
          wx.startAccelerometer({
            interval: 'normal',
            success: () => {
              wx.stopAccelerometer();
              resolve({ success: true });
            },
            fail: resolve
          });
        })
      )
    };

    const testPromises = Object.entries(tests).map(([name, test]) => {
      return test.then(result => ({ name, result }));
    });

    return Promise.all(testPromises).then(testResults => {
      const results = {};
      testResults.forEach(({ name, result }) => {
        results[name] = result;
      });
      return results;
    });
  }

  /**
   * 测试性能相关API
   */
  testPerformance() {
    const tests = {
      createIntersectionObserver: this.testAPI('createIntersectionObserver', () => {
        try {
          const observer = wx.createIntersectionObserver();
          observer.disconnect();
          return { success: true };
        } catch (error) {
          return { success: false, error: error.message };
        }
      }),
      createSelectorQuery: this.testAPI('createSelectorQuery', () => {
        try {
          const query = wx.createSelectorQuery();
          return { success: true };
        } catch (error) {
          return { success: false, error: error.message };
        }
      }),
      nextTick: this.testAPI('nextTick', () =>
        new Promise((resolve) => {
          wx.nextTick(() => {
            resolve({ success: true });
          });
        })
      ),
      getPerformance: this.testAPI('getPerformance', () => {
        try {
          const performance = wx.getPerformance();
          return { success: true, data: performance };
        } catch (error) {
          return { success: false, error: error.message };
        }
      })
    };

    const testPromises = Object.entries(tests).map(([name, test]) => {
      return test.then(result => ({ name, result }));
    });

    return Promise.all(testPromises).then(testResults => {
      const results = {};
      testResults.forEach(({ name, result }) => {
        results[name] = result;
      });
      return results;
    });
  }

  /**
   * 测试存储API兼容性
   */
  testStorageAPIs() {
    const testKey = 'compatibility_test';
    const testValue = { test: true, timestamp: Date.now() };

    const tests = {
      setStorageSync: this.testAPI('setStorageSync', () => {
        wx.setStorageSync(testKey, testValue);
        return { success: true };
      }),
      getStorageSync: this.testAPI('getStorageSync', () => {
        const data = wx.getStorageSync(testKey);
        return { success: true, data };
      }),
      removeStorageSync: this.testAPI('removeStorageSync', () => {
        wx.removeStorageSync(testKey);
        return { success: true };
      }),
      getStorageInfo: this.testAPI('getStorageInfo', () =>
        new Promise((resolve) => {
          wx.getStorageInfo({
            success: resolve,
            fail: resolve
          });
        })
      ),
      clearStorage: this.testAPI('clearStorage', () =>
        new Promise((resolve) => {
          // 不实际清除，只测试API可用性
          resolve({ success: true });
        })
      )
    };

    const testPromises = Object.entries(tests).map(([name, test]) => {
      return test.then(result => ({ name, result }));
    });

    return Promise.all(testPromises).then(testResults => {
      const results = {};
      testResults.forEach(({ name, result }) => {
        results[name] = result;
      });
      return results;
    });
  }

  /**
   * 测试网络API兼容性
   */
  testNetworkAPIs() {
    const tests = {
      getNetworkType: this.testAPI('getNetworkType', () =>
        new Promise((resolve) => {
          wx.getNetworkType({
            success: resolve,
            fail: resolve
          });
        })
      ),
      onNetworkStatusChange: this.testAPI('onNetworkStatusChange', () => {
        try {
          wx.onNetworkStatusChange(() => {});
          wx.offNetworkStatusChange();
          return { success: true };
        } catch (error) {
          return { success: false, error: error.message };
        }
      }),
      request: this.testAPI('request', () =>
        new Promise((resolve) => {
          // 测试一个简单的请求
          wx.request({
            url: 'https://httpbin.org/get',
            method: 'GET',
            timeout: 5000,
            success: resolve,
            fail: resolve
          });
        })
      )
    };

    const testPromises = Object.entries(tests).map(([name, test]) => {
      return test.then(result => ({ name, result }));
    });

    return Promise.all(testPromises).then(testResults => {
      const results = {};
      testResults.forEach(({ name, result }) => {
        results[name] = result;
      });
      return results;
    });
  }

  /**
   * 测试媒体API兼容性
   */
  testMediaAPIs() {
    const tests = {
      chooseImage: this.testAPI('chooseImage', () => {
        // 只测试API是否存在，不实际调用
        return { success: wx.canIUse('chooseImage') };
      }),
      previewImage: this.testAPI('previewImage', () => {
        return { success: wx.canIUse('previewImage') };
      }),
      getImageInfo: this.testAPI('getImageInfo', () => {
        return { success: wx.canIUse('getImageInfo') };
      }),
      createVideoContext: this.testAPI('createVideoContext', () => {
        try {
          const context = wx.createVideoContext('test');
          return { success: true };
        } catch (error) {
          return { success: false, error: error.message };
        }
      }),
      createAudioContext: this.testAPI('createAudioContext', () => {
        try {
          const context = wx.createAudioContext('test');
          return { success: true };
        } catch (error) {
          return { success: false, error: error.message };
        }
      })
    };

    const testPromises = Object.entries(tests).map(([name, test]) => {
      return test.then(result => ({ name, result }));
    });

    return Promise.all(testPromises).then(testResults => {
      const results = {};
      testResults.forEach(({ name, result }) => {
        results[name] = result;
      });
      return results;
    });
  }

  /**
   * 测试设备API兼容性
   */
  testDeviceAPIs() {
    const tests = {
      getBatteryInfo: this.testAPI('getBatteryInfo', () =>
        new Promise((resolve) => {
          wx.getBatteryInfo({
            success: resolve,
            fail: resolve
          });
        })
      ),
      getClipboardData: this.testAPI('getClipboardData', () =>
        new Promise((resolve) => {
          wx.getClipboardData({
            success: resolve,
            fail: resolve
          });
        })
      ),
      setClipboardData: this.testAPI('setClipboardData', () =>
        new Promise((resolve) => {
          wx.setClipboardData({
            data: 'test',
            success: resolve,
            fail: resolve
          });
        })
      ),
      makePhoneCall: this.testAPI('makePhoneCall', () => {
        return { success: wx.canIUse('makePhoneCall') };
      }),
      scanCode: this.testAPI('scanCode', () => {
        return { success: wx.canIUse('scanCode') };
      })
    };

    const testPromises = Object.entries(tests).map(([name, test]) => {
      return test.then(result => ({ name, result }));
    });

    return Promise.all(testPromises).then(testResults => {
      const results = {};
      testResults.forEach(({ name, result }) => {
        results[name] = result;
      });
      return results;
    });
  }

  /**
   * 测试API可用性的通用方法
   */
  testAPI(apiName, testFunction) {
    return new Promise((resolve) => {
      const startTime = Date.now();
      
      try {
        // 首先检查API是否存在
        if (!wx.canIUse(apiName)) {
          resolve({
            success: false,
            error: 'API not supported',
            apiName,
            platform: this.deviceInfo.platform,
            duration: Date.now() - startTime
          });
          return;
        }

        // 执行测试函数
        Promise.resolve(testFunction()).then((result) => {
          resolve({
            success: result.success !== false,
            data: result.data || result,
            error: result.error,
            apiName,
            platform: this.deviceInfo.platform,
            duration: Date.now() - startTime
          });
        }).catch((error) => {
          resolve({
            success: false,
            error: error.message,
            apiName,
            platform: this.deviceInfo.platform,
            duration: Date.now() - startTime
          });
        });
      } catch (error) {
        resolve({
          success: false,
          error: error.message,
          apiName,
          platform: this.deviceInfo.platform,
          duration: Date.now() - startTime
        });
      }
    });
  }

  /**
   * 生成测试摘要
   */
  generateSummary(results) {
    const summary = {
      totalTests: 0,
      passedTests: 0,
      failedTests: 0,
      platformIssues: [],
      recommendations: []
    };

    // 统计测试结果
    results.forEach(category => {
      Object.values(category).forEach(test => {
        summary.totalTests++;
        if (test.success) {
          summary.passedTests++;
        } else {
          summary.failedTests++;
          summary.platformIssues.push({
            api: test.apiName,
            error: test.error,
            platform: test.platform
          });
        }
      });
    });

    // 生成建议
    summary.recommendations = this.generateRecommendations(summary.platformIssues);

    return summary;
  }

  /**
   * 生成兼容性建议
   */
  generateRecommendations(issues) {
    const recommendations = [];
    const { platform, systemVersion } = this.deviceInfo;

    // 基于平台的建议
    if (platform === 'ios') {
      recommendations.push({
        type: 'platform',
        message: 'iOS平台建议使用原生样式风格，注意安全区域适配'
      });
      
      if (systemVersion.major < 12) {
        recommendations.push({
          type: 'version',
          message: 'iOS版本较低，建议测试兼容性并提供降级方案'
        });
      }
    } else if (platform === 'android') {
      recommendations.push({
        type: 'platform',
        message: 'Android平台注意不同厂商的定制化差异'
      });
      
      if (systemVersion.major < 8) {
        recommendations.push({
          type: 'version',
          message: 'Android版本较低，部分新特性可能不支持'
        });
      }
    }

    // 基于失败的API生成建议
    issues.forEach(issue => {
      if (issue.api.includes('vibrate')) {
        recommendations.push({
          type: 'feature',
          message: '触觉反馈不支持，建议提供视觉反馈替代方案'
        });
      }
      
      if (issue.api.includes('Accelerometer')) {
        recommendations.push({
          type: 'feature',
          message: '加速度计不支持，建议禁用相关手势功能'
        });
      }
    });

    return recommendations;
  }

  /**
   * 获取测试报告
   */
  getTestReport() {
    return {
      deviceInfo: this.deviceInfo,
      testResults: this.testResults,
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    };
  }

  /**
   * 导出测试报告
   */
  exportTestReport() {
    const report = this.getTestReport();
    
    try {
      wx.setStorageSync('compatibility_test_report', report);
      console.log('兼容性测试报告已保存到本地存储');
      return true;
    } catch (error) {
      console.error('保存测试报告失败:', error);
      return false;
    }
  }
}

// 创建全局实例
const platformCompatibility = new PlatformCompatibility();

// 导出工具函数
const runCompatibilityTests = () => platformCompatibility.runAllTests();
const getTestReport = () => platformCompatibility.getTestReport();
const exportTestReport = () => platformCompatibility.exportTestReport();

module.exports = {
  platformCompatibility,
  runCompatibilityTests,
  getTestReport,
  exportTestReport
};