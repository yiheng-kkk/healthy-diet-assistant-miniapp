/**
 * 设备适配工具类
 * 用于检测设备类型、屏幕尺寸、平台等信息，并提供相应的适配方案
 */

class DeviceAdapter {
  constructor() {
    this.systemInfo = null;
    this.deviceInfo = null;
    this.init();
  }

  /**
   * 初始化设备信息
   */
  init() {
    try {
      // 使用新的API获取系统信息
      try {
        // 使用新的API组合
        const systemInfo = Object.assign({}, 
          wx.getDeviceInfo(),
          wx.getWindowInfo(),
          wx.getAppBaseInfo(),
          wx.getSystemSetting()
        );
        
        this.systemInfo = systemInfo;
        this.deviceInfo = this.analyzeDevice();
        this.setupGlobalStyles();
      } catch (error) {
        console.warn('新API不可用，降级到旧API:', error);
        // 降级到旧API
        if (wx.getSystemInfo) {
          wx.getSystemInfo({
            success: (res) => {
              this.systemInfo = res;
              this.deviceInfo = this.analyzeDevice();
              this.setupGlobalStyles();
            },
            fail: (error) => {
              console.error('设备信息获取失败:', error);
              this.setDefaultSystemInfo();
            }
          });
        } else {
          // 最后降级到同步API（已废弃但兼容）
          this.systemInfo = wx.getSystemInfoSync();
          this.deviceInfo = this.analyzeDevice();
          this.setupGlobalStyles();
        }
      }
    } catch (error) {
      console.error('设备信息获取失败:', error);
      this.setDefaultSystemInfo();
    }
  }

  setDefaultSystemInfo() {
    // 设置默认值
    this.systemInfo = {
      screenWidth: 375,
      screenHeight: 667,
      pixelRatio: 2,
      platform: 'unknown'
    };
    this.deviceInfo = this.analyzeDevice();
  }

  /**
   * 分析设备特征
   */
  analyzeDevice() {
    const { screenWidth, screenHeight, pixelRatio, platform, system } = this.systemInfo;
    
    return {
      // 屏幕分类
      screenSize: this.getScreenSize(screenWidth),
      screenType: this.getScreenType(screenWidth, screenHeight),
      
      // 平台信息
      platform: platform.toLowerCase(),
      isIOS: platform.toLowerCase().includes('ios'),
      isAndroid: platform.toLowerCase().includes('android'),
      
      // 系统版本
      systemVersion: this.parseSystemVersion(system),
      
      // 屏幕特征
      pixelRatio,
      isHighDPI: pixelRatio >= 2,
      isRetinaDisplay: pixelRatio >= 3,
      
      // 设备类型
      deviceType: this.getDeviceType(screenWidth, screenHeight),
      
      // 屏幕方向
      orientation: screenWidth > screenHeight ? 'landscape' : 'portrait',
      
      // 安全区域
      safeArea: this.systemInfo.safeArea || {
        top: 0,
        bottom: screenHeight,
        left: 0,
        right: screenWidth
      },
      
      // 状态栏高度
      statusBarHeight: this.systemInfo.statusBarHeight || 20,
      
      // 导航栏高度（估算）
      navigationBarHeight: this.getNavigationBarHeight(),
      
      // 底部安全区域高度
      bottomSafeHeight: this.getBottomSafeHeight()
    };
  }

  /**
   * 获取屏幕尺寸分类
   */
  getScreenSize(width) {
    if (width <= 320) return 'xs';
    if (width <= 375) return 'sm';
    if (width <= 414) return 'md';
    if (width <= 768) return 'lg';
    return 'xl';
  }

  /**
   * 获取屏幕类型
   */
  getScreenType(width, height) {
    const aspectRatio = height / width;
    
    if (aspectRatio > 2.1) return 'long'; // 长屏幕（如iPhone X系列）
    if (aspectRatio < 1.5) return 'wide'; // 宽屏幕
    return 'normal'; // 标准屏幕
  }

  /**
   * 获取设备类型
   */
  getDeviceType(width, height) {
    const minDimension = Math.min(width, height);
    
    if (minDimension >= 768) return 'tablet';
    if (minDimension >= 414) return 'large-phone';
    if (minDimension >= 375) return 'medium-phone';
    return 'small-phone';
  }

  /**
   * 解析系统版本
   */
  parseSystemVersion(system) {
    if (!system) return { major: 0, minor: 0 };
    
    const match = system.match(/(\d+)\.(\d+)/);
    if (match) {
      return {
        major: parseInt(match[1]),
        minor: parseInt(match[2]),
        full: system
      };
    }
    
    return { major: 0, minor: 0, full: system };
  }

  /**
   * 获取导航栏高度
   */
  getNavigationBarHeight() {
    const { platform, statusBarHeight } = this.systemInfo;
    
    if (platform.toLowerCase().includes('ios')) {
      return 44; // iOS标准导航栏高度
    } else {
      return 48; // Android标准导航栏高度
    }
  }

  /**
   * 获取底部安全区域高度
   */
  getBottomSafeHeight() {
    const { safeArea, screenHeight } = this.systemInfo;
    
    if (safeArea && safeArea.bottom < screenHeight) {
      return screenHeight - safeArea.bottom;
    }
    
    return 0;
  }

  /**
   * 设置全局样式变量
   */
  setupGlobalStyles() {
    const { screenWidth, screenHeight, pixelRatio } = this.systemInfo;
    const { statusBarHeight, navigationBarHeight, bottomSafeHeight } = this.deviceInfo;
    
    // 设置CSS变量
    const styleSheet = `
      page {
        --screen-width: ${screenWidth}px;
        --screen-height: ${screenHeight}px;
        --pixel-ratio: ${pixelRatio};
        --status-bar-height: ${statusBarHeight}px;
        --navigation-bar-height: ${navigationBarHeight}px;
        --bottom-safe-height: ${bottomSafeHeight}px;
        --safe-area-top: ${statusBarHeight}px;
        --safe-area-bottom: ${bottomSafeHeight}px;
      }
    `;
    
    // 注入样式（在小程序中通过其他方式实现）
    this.injectGlobalStyles(styleSheet);
  }

  /**
   * 注入全局样式
   */
  injectGlobalStyles(styleSheet) {
    // 在小程序中，我们通过设置全局数据来实现
    const app = getApp();
    if (app) {
      app.globalData = app.globalData || {};
      app.globalData.deviceInfo = this.deviceInfo;
      app.globalData.systemInfo = this.systemInfo;
    }
  }

  /**
   * 获取响应式尺寸
   */
  getResponsiveSize(baseSize, scaleFactor = 1) {
    const { screenSize } = this.deviceInfo;
    const sizeMap = {
      xs: 0.8,
      sm: 0.9,
      md: 1.0,
      lg: 1.2,
      xl: 1.4
    };
    
    return Math.round(baseSize * (sizeMap[screenSize] || 1) * scaleFactor);
  }

  /**
   * 获取触摸目标尺寸
   */
  getTouchTargetSize(baseSize = 44) {
    const { deviceType, pixelRatio } = this.deviceInfo;
    
    let multiplier = 1;
    
    // 根据设备类型调整
    switch (deviceType) {
      case 'small-phone':
        multiplier = 0.9;
        break;
      case 'tablet':
        multiplier = 1.2;
        break;
      default:
        multiplier = 1;
    }
    
    // 根据像素密度调整
    if (pixelRatio >= 3) {
      multiplier *= 1.1;
    }
    
    return Math.max(baseSize * multiplier, 44); // 最小44px
  }

  /**
   * 获取字体大小
   */
  getFontSize(baseSize) {
    const { screenSize, isHighDPI } = this.deviceInfo;
    
    const sizeMap = {
      xs: 0.85,
      sm: 0.9,
      md: 1.0,
      lg: 1.1,
      xl: 1.2
    };
    
    let size = baseSize * (sizeMap[screenSize] || 1);
    
    // 高DPI屏幕微调
    if (isHighDPI) {
      size *= 1.05;
    }
    
    return Math.round(size);
  }

  /**
   * 获取间距大小
   */
  getSpacing(baseSpacing) {
    const { screenSize } = this.deviceInfo;
    
    const spacingMap = {
      xs: 0.8,
      sm: 0.9,
      md: 1.0,
      lg: 1.15,
      xl: 1.3
    };
    
    return Math.round(baseSpacing * (spacingMap[screenSize] || 1));
  }

  /**
   * 检查是否支持某个功能
   */
  supportsFeature(feature) {
    const { platform, systemVersion } = this.deviceInfo;
    
    switch (feature) {
      case 'hapticFeedback':
        return platform === 'ios' || 
               (platform === 'android' && systemVersion.major >= 8);
      
      case 'darkMode':
        return (platform === 'ios' && systemVersion.major >= 13) ||
               (platform === 'android' && systemVersion.major >= 10);
      
      case 'safeArea':
        return this.systemInfo.safeArea !== undefined;
      
      case 'vibrate':
        return wx.canIUse('vibrateShort');
      
      default:
        return false;
    }
  }

  /**
   * 获取平台特定样式
   */
  getPlatformStyles() {
    const { platform, isIOS, isAndroid } = this.deviceInfo;
    
    return {
      // 按钮样式
      button: {
        borderRadius: isIOS ? '8px' : '4px',
        fontWeight: isIOS ? '600' : '500'
      },
      
      // 输入框样式
      input: {
        borderRadius: isIOS ? '8px' : '4px',
        padding: isIOS ? '12px 16px' : '14px 16px'
      },
      
      // 卡片样式
      card: {
        borderRadius: isIOS ? '12px' : '8px',
        boxShadow: isIOS 
          ? '0 2px 10px rgba(0,0,0,0.1)' 
          : '0 2px 8px rgba(0,0,0,0.15)'
      },
      
      // 导航样式
      navigation: {
        height: isIOS ? '44px' : '48px',
        backgroundColor: isIOS ? '#f8f8f8' : '#ffffff'
      }
    };
  }

  /**
   * 获取手势配置
   */
  getGestureConfig() {
    const { platform, deviceType } = this.deviceInfo;
    
    return {
      // 滑动阈值
      swipeThreshold: deviceType === 'tablet' ? 100 : 50,
      
      // 长按时间
      longPressTime: platform === 'ios' ? 500 : 600,
      
      // 双击间隔
      doubleTapInterval: 300,
      
      // 滚动惯性
      scrollInertia: platform === 'ios' ? 0.9 : 0.8
    };
  }

  /**
   * 执行触觉反馈
   */
  hapticFeedback(type = 'light') {
    if (!this.supportsFeature('hapticFeedback')) {
      return;
    }
    
    try {
      switch (type) {
        case 'light':
          wx.vibrateShort({ type: 'light' });
          break;
        case 'medium':
          wx.vibrateShort({ type: 'medium' });
          break;
        case 'heavy':
          wx.vibrateShort({ type: 'heavy' });
          break;
        default:
          wx.vibrateShort();
      }
    } catch (error) {
      console.warn('触觉反馈执行失败:', error);
    }
  }

  /**
   * 获取设备信息摘要
   */
  getDeviceSummary() {
    return Object.assign({}, this.deviceInfo, {
      screenWidth: this.systemInfo.screenWidth,
      screenHeight: this.systemInfo.screenHeight,
      brand: this.systemInfo.brand,
      model: this.systemInfo.model
    });
  }
}

// 创建全局实例
const deviceAdapter = new DeviceAdapter();

// 导出工具函数
const getDeviceInfo = () => deviceAdapter.getDeviceSummary();
const getResponsiveSize = (size, scale) => deviceAdapter.getResponsiveSize(size, scale);
const getTouchTargetSize = (size) => deviceAdapter.getTouchTargetSize(size);
const getFontSize = (size) => deviceAdapter.getFontSize(size);
const getSpacing = (spacing) => deviceAdapter.getSpacing(spacing);
const supportsFeature = (feature) => deviceAdapter.supportsFeature(feature);
const getPlatformStyles = () => deviceAdapter.getPlatformStyles();
const getGestureConfig = () => deviceAdapter.getGestureConfig();
const hapticFeedback = (type) => deviceAdapter.hapticFeedback(type);

module.exports = {
  deviceAdapter,
  getDeviceInfo,
  getResponsiveSize,
  getTouchTargetSize,
  getFontSize,
  getSpacing,
  supportsFeature,
  getPlatformStyles,
  getGestureConfig,
  hapticFeedback
};