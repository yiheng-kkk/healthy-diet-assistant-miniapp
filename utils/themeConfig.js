// 主题色配置文件
// 使用现代化的蓝色主题，参考主流UI设计

const ThemeConfig = {
  // 主色调 - 蓝色系
  primary: '#1677FF',        // 主蓝色
  primaryLight: '#4096FF',   // 浅蓝色
  primaryDark: '#0958D9',    // 深蓝色
  
  // 辅助色
  secondary: '#722ED1',      // 紫色
  success: '#52C41A',        // 成功绿色
  warning: '#FAAD14',        // 警告橙色
  error: '#FF4D4F',          // 错误红色
  info: '#13C2C2',           // 信息青色
  
  // 中性色
  text: '#262626',           // 主文本色
  textSecondary: '#8C8C8C',  // 次要文本色
  textDisabled: '#BFBFBF',   // 禁用文本色
  border: '#D9D9D9',         // 边框色
  background: '#FAFAFA',     // 背景色
  backgroundLight: '#FFFFFF', // 浅背景色
  
  // 渐变色
  gradients: {
    primary: 'linear-gradient(135deg, #1677FF 0%, #4096FF 100%)',
    secondary: 'linear-gradient(135deg, #722ED1 0%, #9254DE 100%)',
    success: 'linear-gradient(135deg, #52C41A 0%, #73D13D 100%)',
    warm: 'linear-gradient(135deg, #FF7A45 0%, #FFA940 100%)',
    cool: 'linear-gradient(135deg, #13C2C2 0%, #36CFC9 100%)'
  },
  
  // 阴影
  shadows: {
    small: '0 2rpx 8rpx rgba(0, 0, 0, 0.06)',
    medium: '0 4rpx 16rpx rgba(0, 0, 0, 0.08)',
    large: '0 8rpx 24rpx rgba(0, 0, 0, 0.12)'
  }
};

// 获取主题色的函数
function getThemeColor(colorName) {
  return ThemeConfig[colorName] || ThemeConfig.primary;
}

// 获取渐变色的函数
function getGradient(gradientName) {
  return ThemeConfig.gradients[gradientName] || ThemeConfig.gradients.primary;
}

module.exports = {
  ThemeConfig,
  getThemeColor,
  getGradient
};