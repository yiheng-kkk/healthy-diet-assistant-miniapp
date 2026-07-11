// 康禾健康饮食助手 - 设计令牌系统
// Design Tokens for consistent styling across the application

/**
 * 设计令牌使用说明：
 * 1. 在 JS 文件中导入：import { COLORS, SPACING } from '/styles/design-tokens.js'
 * 2. 在组件中使用：style="color: {{COLORS.primary}}"
 * 3. 在 WXSS 中通过 CSS 变量使用：color: var(--primary-color)
 */

// 颜色系统
export const COLORS = {
  // 主色调 - 健康绿色系
  primary: '#1677FF',
  primaryLight: '#81C784',
  primaryDark: '#388E3C',
  primaryGradient: 'linear-gradient(135deg, #1677FF 0%, #81C784 100%)',
  
  // 辅助色 - 清新蓝绿色系
  secondary: '#26A69A',
  secondaryLight: '#80CBC4',
  secondaryDark: '#00695C',
  
  // 强调色 - 温暖橙色系
  accent: '#FF9800',
  accentLight: '#FFB74D',
  accentDark: '#F57C00',
  
  // 中性色系
  textPrimary: '#2E2E2E',
  textSecondary: '#757575',
  textDisabled: '#BDBDBD',
  textWhite: '#FFFFFF',
  
  // 背景色系
  bgPrimary: '#FFFFFF',
  bgSecondary: '#F8F9FA',
  bgCard: '#FFFFFF',
  bgOverlay: 'rgba(0, 0, 0, 0.5)',
  
  // 边框和分割线
  border: '#E0E0E0',
  divider: '#F5F5F5',
  
  // 状态色
  success: '#1677FF',
  warning: '#FF9800',
  error: '#F44336',
  info: '#2196F3',
  
  // 营养素专用颜色
  nutrition: {
    calories: '#FF9800',
    protein: '#1677FF',
    carbs: '#26A69A',
    fat: '#FFC107',
    fiber: '#4096FF',
    vitamin: '#9C27B0',
    mineral: '#607D8B'
  }
};

// 间距系统
export const SPACING = {
  xs: 4,    // 4rpx
  sm: 8,    // 8rpx
  md: 16,   // 16rpx
  lg: 24,   // 24rpx
  xl: 32,   // 32rpx
  xxl: 48   // 48rpx
};

// 字体系统
export const TYPOGRAPHY = {
  fontSize: {
    xs: 24,   // 24rpx
    sm: 28,   // 28rpx
    md: 32,   // 32rpx
    lg: 36,   // 36rpx
    xl: 40,   // 40rpx
    xxl: 48,  // 48rpx
    title: 56 // 56rpx
  },
  
  fontWeight: {
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700
  },
  
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    loose: 1.8
  }
};

// 圆角系统
export const BORDER_RADIUS = {
  small: 4,   // 4rpx
  medium: 8,  // 8rpx
  large: 12,  // 12rpx
  round: 50   // 50%
};

// 阴影系统
export const SHADOWS = {
  light: '0 2px 4px rgba(0, 0, 0, 0.1)',
  medium: '0 4px 8px rgba(0, 0, 0, 0.15)',
  heavy: '0 8px 16px rgba(0, 0, 0, 0.2)'
};

// 动画系统
export const ANIMATIONS = {
  duration: {
    fast: 200,    // 200ms
    normal: 300,  // 300ms
    slow: 500     // 500ms
  },
  
  easing: {
    ease: 'ease',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out'
  }
};

// 断点系统（用于响应式设计）
export const BREAKPOINTS = {
  xs: 320,   // 小屏手机
  sm: 375,   // 中屏手机
  md: 414,   // 大屏手机
  lg: 768,   // 平板
  xl: 1024   // 大平板
};

// 组件尺寸系统
export const COMPONENT_SIZES = {
  button: {
    small: { height: 64, padding: '8rpx 16rpx', fontSize: 28 },
    normal: { height: 88, padding: '16rpx 32rpx', fontSize: 32 },
    large: { height: 96, padding: '24rpx 48rpx', fontSize: 36 }
  },
  
  input: {
    small: { height: 64, padding: '8rpx 16rpx', fontSize: 28 },
    normal: { height: 88, padding: '16rpx 24rpx', fontSize: 32 },
    large: { height: 96, padding: '20rpx 24rpx', fontSize: 36 }
  },
  
  card: {
    small: { padding: '16rpx', borderRadius: 8 },
    normal: { padding: '24rpx', borderRadius: 12 },
    large: { padding: '32rpx', borderRadius: 16 }
  },
  
  icon: {
    small: { width: 32, height: 32 },
    normal: { width: 48, height: 48 },
    large: { width: 64, height: 64 },
    xl: { width: 96, height: 96 }
  }
};

// 营养数据可视化配置
export const NUTRITION_CHART = {
  colors: {
    calories: '#FF9800',
    protein: '#1677FF',
    carbohydrates: '#26A69A',
    fat: '#FFC107',
    fiber: '#4096FF',
    sugar: '#E91E63',
    sodium: '#FF5722',
    calcium: '#9C27B0',
    iron: '#795548',
    vitaminC: '#FFEB3B'
  },
  
  ranges: {
    excellent: { min: 90, max: 100, color: '#1677FF' },
    good: { min: 70, max: 89, color: '#4096FF' },
    normal: { min: 50, max: 69, color: '#FF9800' },
    low: { min: 0, max: 49, color: '#F44336' }
  }
};

// 主题配置
export const THEMES = {
  light: {
    name: 'light',
    colors: {
      ...COLORS,
      background: '#FFFFFF',
      surface: '#F8F9FA',
      text: '#2E2E2E'
    }
  },
  
  // 预留深色主题
  dark: {
    name: 'dark',
    colors: {
      ...COLORS,
      background: '#121212',
      surface: '#1E1E1E',
      text: '#FFFFFF',
      textSecondary: '#B0B0B0'
    }
  }
};

// 工具函数
export const UTILS = {
  /**
   * 将rpx转换为px
   * @param {number} rpx - rpx值
   * @returns {number} px值
   */
  rpxToPx(rpx) {
    try {
      const windowInfo = wx.getWindowInfo();
      return (rpx / 750) * windowInfo.screenWidth;
    } catch (error) {
      // 降级到旧API
      try {
        const screenWidth = wx.getSystemInfoSync().screenWidth;
        return (rpx / 750) * screenWidth;
      } catch (error) {
        // 默认值
        return (rpx / 750) * 375;
      }
    }
  },
  
  /**
   * 将px转换为rpx
   * @param {number} px - px值
   * @returns {number} rpx值
   */
  pxToRpx(px) {
    try {
      const windowInfo = wx.getWindowInfo();
      return (px * 750) / windowInfo.screenWidth;
    } catch (error) {
      // 降级到旧API
      try {
        const screenWidth = wx.getSystemInfoSync().screenWidth;
        return (px * 750) / screenWidth;
      } catch (error) {
        // 默认值
        return (px * 750) / 375;
      }
    }
  },
  
  /**
   * 获取营养素对应的颜色
   * @param {string} nutrient - 营养素名称
   * @returns {string} 颜色值
   */
  getNutrientColor(nutrient) {
    return COLORS.nutrition[nutrient] || COLORS.primary;
  },
  
  /**
   * 根据百分比获取状态颜色
   * @param {number} percentage - 百分比值
   * @returns {string} 状态颜色
   */
  getStatusColor(percentage) {
    if (percentage >= 90) return COLORS.success;
    if (percentage >= 70) return COLORS.primary;
    if (percentage >= 50) return COLORS.warning;
    return COLORS.error;
  },
  
  /**
   * 生成渐变色
   * @param {string} startColor - 起始颜色
   * @param {string} endColor - 结束颜色
   * @param {string} direction - 渐变方向，默认135deg
   * @returns {string} 渐变CSS
   */
  createGradient(startColor, endColor, direction = '135deg') {
    return `linear-gradient(${direction}, ${startColor} 0%, ${endColor} 100%)`;
  }
};

// 导出默认配置
export default {
  COLORS,
  SPACING,
  TYPOGRAPHY,
  BORDER_RADIUS,
  SHADOWS,
  ANIMATIONS,
  BREAKPOINTS,
  COMPONENT_SIZES,
  NUTRITION_CHART,
  THEMES,
  UTILS
};