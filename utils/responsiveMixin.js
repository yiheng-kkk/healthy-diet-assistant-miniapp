/**
 * 响应式组件混入
 * 为页面和组件提供响应式能力
 */

// 安全的模块导入
let deviceAdapter, touchInteraction;
let getDeviceInfo, getResponsiveSize, getTouchTargetSize, getFontSize, getSpacing, getPlatformStyles;
let initTouchHandlers;

try {
  deviceAdapter = require('./deviceAdapter.js');
  ({
    getDeviceInfo, 
    getResponsiveSize, 
    getTouchTargetSize,
    getFontSize,
    getSpacing,
    getPlatformStyles
  } = deviceAdapter);
} catch (error) {
  console.warn('Failed to load deviceAdapter:', error);
  // 提供默认实现
  getDeviceInfo = () => ({
    platform: 'unknown',
    deviceType: 'mobile',
    screenSize: 'md',
    orientation: 'portrait',
    isIOS: false,
    isAndroid: false,
    statusBarHeight: 20,
    bottomSafeHeight: 0
  });
  getResponsiveSize = (size) => size;
  getTouchTargetSize = (size) => size;
  getFontSize = (size) => size;
  getSpacing = (size) => size;
  getPlatformStyles = () => ({});
}

try {
  touchInteraction = require('./touchInteraction.js');
  ({ initTouchHandlers } = touchInteraction);
} catch (error) {
  console.warn('Failed to load touchInteraction:', error);
  // 提供默认实现
  initTouchHandlers = () => ({});
}

/**
 * 响应式混入对象
 */
const responsiveMixin = {
  data: {
    // 设备信息
    deviceInfo: {},
    systemInfo: {},
    
    // 响应式尺寸
    responsiveSizes: {},
    
    // 平台样式
    platformStyles: {},
    
    // 屏幕方向
    orientation: 'portrait',
    
    // 是否为平板
    isTablet: false,
    
    // 是否为小屏设备
    isSmallScreen: false
  },

  onLoad() {
    this.initResponsive();
    this.setupOrientationListener();
  },

  onShow() {
    this.updateResponsiveData();
  },

  onUnload() {
    this.removeOrientationListener();
  },

  /**
   * 初始化响应式功能
   */
  initResponsive() {
    const deviceInfo = getDeviceInfo();
    const platformStyles = getPlatformStyles();
    
    this.setData({
      deviceInfo,
      systemInfo: null, // 将在onLoad中异步获取
      platformStyles,
      isTablet: deviceInfo.deviceType === 'tablet',
      isSmallScreen: deviceInfo.screenSize === 'xs' || deviceInfo.screenSize === 'sm',
      orientation: deviceInfo.orientation
    });

    this.calculateResponsiveSizes();
    this.applyPlatformSpecificStyles();
  },

  /**
   * 计算响应式尺寸
   */
  calculateResponsiveSizes() {
      const responsiveSizes = {
        // 字体大小
        fontXs: getFontSize(24),
        fontSm: getFontSize(28),
        fontMd: getFontSize(32),
        fontLg: getFontSize(36),
        fontXl: getFontSize(40),
        fontTitle: getFontSize(56),
        
        // 间距
        spacingXs: getSpacing(8),
        spacingSm: getSpacing(16),
        spacingMd: getSpacing(24),
        spacingLg: getSpacing(32),
        spacingXl: getSpacing(48),
        
        // 触摸目标
        touchTargetSm: getTouchTargetSize(40),
        touchTargetMd: getTouchTargetSize(44),
        touchTargetLg: getTouchTargetSize(48),
        
        // 容器宽度
        containerPadding: getSpacing(32),
        cardPadding: getSpacing(24),
        
        // 圆角
        radiusSm: getResponsiveSize(8),
        radiusMd: getResponsiveSize(12),
        radiusLg: getResponsiveSize(16),
        
        // 图标大小
        iconSm: getResponsiveSize(32),
        iconMd: getResponsiveSize(48),
        iconLg: getResponsiveSize(64),
        iconXl: getResponsiveSize(96)
      };

    this.setData({ responsiveSizes });
  },

  /**
   * 应用平台特定样式
   */
  applyPlatformSpecificStyles() {
      const { deviceInfo } = this.data;
      
      // 根据平台调整样式
      if (deviceInfo.isIOS) {
        this.applyIOSStyles();
    } else if (deviceInfo.isAndroid) {
      this.applyAndroidStyles();
    }
  },

  /**
   * 应用iOS样式
   */
  applyIOSStyles() {
      // iOS特定的样式调整
      const iosStyles = {
        buttonBorderRadius: '8px',
        cardBorderRadius: '12px',
        inputBorderRadius: '8px',
        shadowStyle: '0 2px 10px rgba(0,0,0,0.1)'
      };
      
    this.setData({
      platformStyles: {
        ...this.data.platformStyles,
        ...iosStyles
      }
    });
  },

  /**
   * 应用Android样式
   */
  applyAndroidStyles() {
      // Android特定的样式调整
      const androidStyles = {
        buttonBorderRadius: '4px',
        cardBorderRadius: '8px',
        inputBorderRadius: '4px',
        shadowStyle: '0 2px 8px rgba(0,0,0,0.15)'
      };
      
    this.setData({
      platformStyles: {
        ...this.data.platformStyles,
        ...androidStyles
      }
    });
  },

  /**
   * 设置屏幕方向监听
   */
  setupOrientationListener() {
      this.orientationChangeHandler = () => {
        setTimeout(() => {
          this.handleOrientationChange();
        }, 100);
      };
      
    // 监听屏幕方向变化
    wx.onWindowResize(this.orientationChangeHandler);
  },

  /**
   * 移除屏幕方向监听
   */
  removeOrientationListener() {
    if (this.orientationChangeHandler) {
      wx.offWindowResize(this.orientationChangeHandler);
    }
  },

  /**
   * 处理屏幕方向变化
   */
  async handleOrientationChange() {
      // 异步获取系统信息
      let systemInfo;
      try {
        // 使用新的API组合
        const deviceInfo = wx.getDeviceInfo();
        const windowInfo = wx.getWindowInfo();
        
        systemInfo = {
          ...deviceInfo,
          ...windowInfo
        };
      } catch (error) {
        console.warn('新API不可用，降级到旧API:', error);
        try {
          if (wx.getSystemInfo) {
            systemInfo = await new Promise((resolve, reject) => {
              wx.getSystemInfo({
                success: resolve,
                fail: reject
              });
            });
          } else {
            // 降级到同步API（已废弃但兼容）
            systemInfo = wx.getSystemInfoSync();
          }
        } catch (error) {
          systemInfo = {
            screenWidth: 375,
            screenHeight: 667,
            pixelRatio: 2,
            platform: 'unknown'
          };
        }
      }
      
      const newOrientation = systemInfo.screenWidth > systemInfo.screenHeight ? 'landscape' : 'portrait';
      
      if (newOrientation !== this.data.orientation) {
        this.setData({
          orientation: newOrientation,
          systemInfo
        });
        
      this.calculateResponsiveSizes();
      this.onOrientationChange && this.onOrientationChange(newOrientation);
    }
  },

  /**
   * 更新响应式数据
   */
  updateResponsiveData() {
    const deviceInfo = getDeviceInfo();
    this.setData({ deviceInfo });
    this.calculateResponsiveSizes();
  },

  /**
   * 获取响应式类名
   */
  getResponsiveClass(baseClass) {
      const { deviceInfo } = this.data;
      const classes = [baseClass];
      
      // 添加屏幕尺寸类
      classes.push(`${baseClass}-${deviceInfo.screenSize}`);
      
      // 添加设备类型类
      classes.push(`${baseClass}-${deviceInfo.deviceType.replace('-', '_')}`);
      
      // 添加平台类
      if (deviceInfo.isIOS) {
        classes.push(`${baseClass}-ios`);
      } else if (deviceInfo.isAndroid) {
        classes.push(`${baseClass}-android`);
      }
      
      // 添加方向类
      classes.push(`${baseClass}-${this.data.orientation}`);
      
    return classes.join(' ');
  },

  /**
   * 获取响应式样式对象
   */
  getResponsiveStyle(baseStyles = {}) {
      const { responsiveSizes, platformStyles } = this.data;
      
    return {
      ...baseStyles,
      fontSize: `${responsiveSizes.fontMd}rpx`,
      padding: `${responsiveSizes.spacingSm}rpx`,
      borderRadius: platformStyles.buttonBorderRadius || '8px'
    };
  },

  /**
   * 初始化触摸交互
   */
  initTouchInteraction(element, options = {}) {
    return initTouchHandlers(element, {
      hapticFeedback: true,
      ...options
    });
  },

  /**
   * 创建响应式网格配置
   */
  createResponsiveGrid(columns = {}) {
    const { deviceInfo } = this.data;
    const defaultColumns = {
      xs: 1,
      sm: 2,
      md: 2,
      lg: 3,
      xl: 4
    };
    
    const gridColumns = { ...defaultColumns, ...columns };
    const currentColumns = gridColumns[deviceInfo.screenSize] || gridColumns.md;
    
    return {
      columns: currentColumns,
      gap: this.data.responsiveSizes.spacingSm,
      style: `grid-template-columns: repeat(${currentColumns}, 1fr); gap: ${this.data.responsiveSizes.spacingSm}rpx;`
    };
  },

  /**
   * 创建响应式列表配置
   */
  createResponsiveList(options = {}) {
    const { deviceInfo, responsiveSizes } = this.data;
    const defaultOptions = {
      itemHeight: 'auto',
      itemPadding: responsiveSizes.spacingSm,
      showDivider: true,
      enableSwipe: false
    };
    
    const config = { ...defaultOptions, ...options };
    
    // 根据设备调整配置
    if (deviceInfo.deviceType === 'tablet') {
      config.itemPadding = responsiveSizes.spacingMd;
    }
    
    return config;
  },

  /**
   * 创建响应式模态框配置
   */
  createResponsiveModal(options = {}) {
    const { deviceInfo, responsiveSizes } = this.data;
    const defaultOptions = {
      width: '90%',
      maxWidth: '600rpx',
      padding: responsiveSizes.spacingMd,
      borderRadius: responsiveSizes.radiusLg
    };
    
    const config = { ...defaultOptions, ...options };
    
    // 平板设备调整
    if (deviceInfo.deviceType === 'tablet') {
      config.width = '70%';
      config.maxWidth = '800rpx';
      config.padding = responsiveSizes.spacingLg;
    }
    
    // 小屏设备调整
    if (deviceInfo.screenSize === 'xs') {
      config.width = '95%';
      config.padding = responsiveSizes.spacingSm;
    }
    
    return config;
  },

  /**
   * 获取安全区域样式
   */
  getSafeAreaStyle(position = 'top') {
    const { deviceInfo } = this.data;
    const styles = {};
    
    switch (position) {
      case 'top':
        styles.paddingTop = `${deviceInfo.statusBarHeight}px`;
        break;
      case 'bottom':
        styles.paddingBottom = `${deviceInfo.bottomSafeHeight}px`;
        break;
      case 'both':
        styles.paddingTop = `${deviceInfo.statusBarHeight}px`;
        styles.paddingBottom = `${deviceInfo.bottomSafeHeight}px`;
        break;
    }
    
    return styles;
  },

  /**
   * 检查功能支持
   */
  checkFeatureSupport(feature) {
    try {
      return deviceAdapter && deviceAdapter.supportsFeature ? deviceAdapter.supportsFeature(feature) : false;
    } catch (error) {
      console.warn('Feature support check failed:', error);
      return false;
    }
  },

  /**
   * 执行触觉反馈
   */
  performHapticFeedback(type = 'light') {
    try {
      if (this.checkFeatureSupport('hapticFeedback') && deviceAdapter && deviceAdapter.hapticFeedback) {
        deviceAdapter.hapticFeedback(type);
      }
    } catch (error) {
      console.warn('Haptic feedback failed:', error);
    }
  },

  /**
   * 显示适配后的Toast
   */
  showResponsiveToast(options = {}) {
    const { responsiveSizes } = this.data;
    
    wx.showToast({
      title: options.title || '操作成功',
      icon: options.icon || 'success',
      duration: options.duration || 2000,
      mask: options.mask || false
    });
    
    // 添加触觉反馈
    if (options.haptic !== false) {
      this.performHapticFeedback('light');
    }
  },

  /**
   * 显示适配后的Modal
   */
  showResponsiveModal(options = {}) {
    const modalConfig = this.createResponsiveModal(options);
    
    wx.showModal({
      title: options.title || '提示',
      content: options.content || '',
      showCancel: options.showCancel !== false,
      cancelText: options.cancelText || '取消',
      confirmText: options.confirmText || '确定',
      success: (res) => {
        if (res.confirm && options.onConfirm) {
          options.onConfirm();
        } else if (res.cancel && options.onCancel) {
          options.onCancel();
        }
        
        // 添加触觉反馈
        this.performHapticFeedback(res.confirm ? 'medium' : 'light');
      }
    });
  }
};

/**
 * 创建响应式页面
 */
function createResponsivePage(pageConfig) {
  // 合并响应式混入
  const responsivePageConfig = {
    ...responsiveMixin,
    ...pageConfig,
    data: {
      ...responsiveMixin.data,
      ...pageConfig.data
    },
    onLoad(options) {
      // 先执行响应式初始化
      responsiveMixin.onLoad.call(this);
      
      // 再执行页面的onLoad
      if (pageConfig.onLoad) {
        pageConfig.onLoad.call(this, options);
      }
    },
    onShow() {
      // 先执行响应式更新
      responsiveMixin.onShow.call(this);
      
      // 再执行页面的onShow
      if (pageConfig.onShow) {
        pageConfig.onShow.call(this);
      }
    },
    onUnload() {
      // 先执行页面的onUnload
      if (pageConfig.onUnload) {
        pageConfig.onUnload.call(this);
      }
      
      // 再执行响应式清理
      responsiveMixin.onUnload.call(this);
    }
  };
  
  return responsivePageConfig;
}

/**
 * 创建响应式组件
 */
function createResponsiveComponent(componentConfig) {
  // 合并响应式混入
  const responsiveComponentConfig = {
    ...responsiveMixin,
    ...componentConfig,
    data: {
      ...responsiveMixin.data,
      ...componentConfig.data
    },
    attached() {
      // 先执行响应式初始化
      responsiveMixin.onLoad.call(this);
      
      // 再执行组件的attached
      if (componentConfig.attached) {
        componentConfig.attached.call(this);
      }
    },
    detached() {
      // 先执行组件的detached
      if (componentConfig.detached) {
        componentConfig.detached.call(this);
      }
      
      // 再执行响应式清理
      responsiveMixin.onUnload.call(this);
    }
  };
  
  return responsiveComponentConfig;
}

module.exports = {
  responsiveMixin,
  createResponsivePage,
  createResponsiveComponent
};