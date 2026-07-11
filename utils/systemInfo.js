/**
 * 系统信息获取工具
 * 处理新旧API兼容性问题
 */

/**
 * 获取系统信息（同步）
 */
function getSystemInfoSync() {
  try {
    // 尝试使用新的API组合
    const deviceInfo = wx.getDeviceInfo();
    const windowInfo = wx.getWindowInfo();
    const appBaseInfo = wx.getAppBaseInfo();
    
    return Object.assign({}, deviceInfo, windowInfo, appBaseInfo);
  } catch (error) {
    console.warn('新API不可用，降级到旧API:', error);
    try {
      // 尝试使用基础的新API
      const basicDeviceInfo = wx.getDeviceInfo ? wx.getDeviceInfo() : {};
      const basicWindowInfo = wx.getWindowInfo ? wx.getWindowInfo() : {};
      const basicAppInfo = wx.getAppBaseInfo ? wx.getAppBaseInfo() : {};
      
      return Object.assign({}, basicDeviceInfo, basicWindowInfo, basicAppInfo);
    } catch (fallbackError) {
      console.error('获取系统信息失败:', fallbackError);
      // 返回默认值
      return {
        platform: 'unknown',
        system: 'unknown',
        screenWidth: 375,
        screenHeight: 667,
        pixelRatio: 2,
        statusBarHeight: 20,
        safeArea: {
          top: 20,
          bottom: 0,
          left: 0,
          right: 375
        }
      };
    }
  }
}

/**
 * 获取系统信息（异步）
 */
function getSystemInfo() {
  return new Promise((resolve, reject) => {
    try {
      // 尝试使用新的API组合
      const deviceInfo = wx.getDeviceInfo();
      const windowInfo = wx.getWindowInfo();
      const appBaseInfo = wx.getAppBaseInfo();
      
      resolve(Object.assign({}, deviceInfo, windowInfo, appBaseInfo));
    } catch (error) {
      console.warn('新API不可用，降级到旧API:', error);
      try {
        // 尝试使用基础的新API
        const basicDeviceInfo = wx.getDeviceInfo ? wx.getDeviceInfo() : {};
        const basicWindowInfo = wx.getWindowInfo ? wx.getWindowInfo() : {};
        const basicAppInfo = wx.getAppBaseInfo ? wx.getAppBaseInfo() : {};
        
        resolve(Object.assign({}, basicDeviceInfo, basicWindowInfo, basicAppInfo));
      } catch (fallbackError) {
        reject(fallbackError);
      }
    }
  });
}

/**
 * 获取设备信息
 */
function getDeviceInfo() {
  try {
    return wx.getDeviceInfo();
  } catch (error) {
    console.warn('getDeviceInfo不可用，使用系统信息:', error);
    const systemInfo = getSystemInfoSync();
    return {
      abi: systemInfo.abi,
      deviceAbi: systemInfo.deviceAbi,
      deviceType: systemInfo.deviceType,
      deviceBrand: systemInfo.brand,
      deviceModel: systemInfo.model,
      devicePixelRatio: systemInfo.pixelRatio,
      deviceOrientation: systemInfo.deviceOrientation,
      system: systemInfo.system,
      platform: systemInfo.platform
    };
  }
}

/**
 * 获取窗口信息
 */
function getWindowInfo() {
  try {
    return wx.getWindowInfo();
  } catch (error) {
    console.warn('getWindowInfo不可用，使用系统信息:', error);
    const systemInfo = getSystemInfoSync();
    return {
      pixelRatio: systemInfo.pixelRatio,
      screenWidth: systemInfo.screenWidth,
      screenHeight: systemInfo.screenHeight,
      windowWidth: systemInfo.windowWidth,
      windowHeight: systemInfo.windowHeight,
      statusBarHeight: systemInfo.statusBarHeight,
      safeArea: systemInfo.safeArea
    };
  }
}

/**
 * 获取应用基础信息
 */
function getAppBaseInfo() {
  try {
    return wx.getAppBaseInfo();
  } catch (error) {
    console.warn('getAppBaseInfo不可用，使用系统信息:', error);
    const systemInfo = getSystemInfoSync();
    return {
      SDKVersion: systemInfo.SDKVersion,
      enableDebug: systemInfo.enableDebug,
      host: systemInfo.host,
      language: systemInfo.language,
      version: systemInfo.version,
      theme: systemInfo.theme
    };
  }
}

module.exports = {
  getSystemInfoSync,
  getSystemInfo,
  getDeviceInfo,
  getWindowInfo,
  getAppBaseInfo
};