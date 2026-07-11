/**
 * 简化版响应式组件混入
 * 为页面和组件提供基础响应式能力
 */

const { getSystemInfoSync } = require('./systemInfo.js');

/**
 * 获取设备信息
 */
function getDeviceInfo() {
  try {
    const systemInfo = getSystemInfoSync();
    return {
      platform: systemInfo.platform,
      system: systemInfo.system,
      screenWidth: systemInfo.screenWidth,
      screenHeight: systemInfo.screenHeight,
      pixelRatio: systemInfo.pixelRatio,
      statusBarHeight: systemInfo.statusBarHeight,
      isIOS: systemInfo.platform === 'ios',
      isAndroid: systemInfo.platform === 'android',
      deviceType: systemInfo.screenWidth > 768 ? 'tablet' : 'mobile',
      screenSize: systemInfo.screenWidth < 375 ? 'xs' : 
                  systemInfo.screenWidth < 414 ? 'sm' : 
                  systemInfo.screenWidth < 768 ? 'md' : 'lg',
      orientation: systemInfo.screenWidth > systemInfo.screenHeight ? 'landscape' : 'portrait'
    };
  } catch (error) {
    console.error('Failed to get device info:', error);
    return {
      platform: 'unknown',
      system: 'unknown',
      screenWidth: 375,
      screenHeight: 667,
      pixelRatio: 2,
      statusBarHeight: 20,
      isIOS: false,
      isAndroid: false,
      deviceType: 'mobile',
      screenSize: 'md',
      orientation: 'portrait'
    };
  }
}

/**
 * 响应式混入对象
 */
const responsiveMixin = {
  data: {
    // 设备信息
    deviceInfo: {},
    
    // 响应式尺寸
    responsiveSizes: {},
    
    // 屏幕方向
    orientation: 'portrait',
    
    // 是否为平板
    isTablet: false,
    
    // 是否为小屏设备
    isSmallScreen: false
  },

  onLoad() {
    this.initResponsive();
  },

  onShow() {
    this.updateResponsiveData();
  },

  /**
   * 初始化响应式功能
   */
  initResponsive() {
    const deviceInfo = getDeviceInfo();
    
    this.setData({
      deviceInfo,
      isTablet: deviceInfo.deviceType === 'tablet',
      isSmallScreen: deviceInfo.screenSize === 'xs' || deviceInfo.screenSize === 'sm',
      orientation: deviceInfo.orientation
    });

    this.calculateResponsiveSizes();
  },

  /**
   * 计算响应式尺寸
   */
  calculateResponsiveSizes() {
    const { deviceInfo } = this.data;
    const baseSize = deviceInfo.screenWidth / 375; // 以iPhone 6为基准
    
    const responsiveSizes = {
      // 字体大小
      fontXs: Math.round(24 * baseSize),
      fontSm: Math.round(28 * baseSize),
      fontMd: Math.round(32 * baseSize),
      fontLg: Math.round(36 * baseSize),
      fontXl: Math.round(40 * baseSize),
      
      // 间距
      spacingXs: Math.round(8 * baseSize),
      spacingSm: Math.round(16 * baseSize),
      spacingMd: Math.round(24 * baseSize),
      spacingLg: Math.round(32 * baseSize),
      spacingXl: Math.round(48 * baseSize),
      
      // 触摸目标
      touchTarget: Math.round(44 * baseSize),
      
      // 圆角
      radiusSm: Math.round(8 * baseSize),
      radiusMd: Math.round(12 * baseSize),
      radiusLg: Math.round(16 * baseSize)
    };

    this.setData({ responsiveSizes });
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
    classes.push(baseClass + '-' + deviceInfo.screenSize);
    
    // 添加设备类型类
    classes.push(baseClass + '-' + deviceInfo.deviceType);
    
    // 添加平台类
    if (deviceInfo.isIOS) {
      classes.push(baseClass + '-ios');
    } else if (deviceInfo.isAndroid) {
      classes.push(baseClass + '-android');
    }
    
    return classes.join(' ');
  },

  /**
   * 获取响应式样式对象
   */
  getResponsiveStyle(baseStyles) {
    baseStyles = baseStyles || {};
    const { responsiveSizes } = this.data;
    
    return Object.assign({}, baseStyles, {
      fontSize: responsiveSizes.fontMd + 'rpx',
      padding: responsiveSizes.spacingSm + 'rpx'
    });
  },

  /**
   * 显示响应式Toast
   */
  showResponsiveToast(options = {}) {
    wx.showToast({
      title: options.title || '操作成功',
      icon: options.icon || 'success',
      duration: options.duration || 2000,
      mask: options.mask || false
    });
  },

  /**
   * 显示响应式Modal
   */
  showResponsiveModal(options = {}) {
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
      }
    });
  }
};

/**
 * 创建响应式页面
 */
function createResponsivePage(pageConfig) {
  // 合并响应式混入
  const responsivePageConfig = Object.assign({}, responsiveMixin, pageConfig, {
    data: Object.assign({}, responsiveMixin.data, pageConfig.data),
    onLoad: function(options) {
      // 先执行响应式初始化
      responsiveMixin.onLoad.call(this);
      
      // 再执行页面的onLoad
      if (pageConfig.onLoad) {
        pageConfig.onLoad.call(this, options);
      }
    },
    onShow: function() {
      // 先执行响应式更新
      responsiveMixin.onShow.call(this);
      
      // 再执行页面的onShow
      if (pageConfig.onShow) {
        pageConfig.onShow.call(this);
      }
    }
  });
  
  return responsivePageConfig;
}

/**
 * 创建响应式组件
 */
function createResponsiveComponent(componentConfig) {
  // 合并响应式混入
  const responsiveComponentConfig = Object.assign({}, responsiveMixin, componentConfig, {
    data: Object.assign({}, responsiveMixin.data, componentConfig.data),
    attached: function() {
      // 先执行响应式初始化
      responsiveMixin.onLoad.call(this);
      
      // 再执行组件的attached
      if (componentConfig.attached) {
        componentConfig.attached.call(this);
      }
    }
  });
  
  return responsiveComponentConfig;
}

module.exports = {
  responsiveMixin,
  createResponsivePage,
  createResponsiveComponent
};