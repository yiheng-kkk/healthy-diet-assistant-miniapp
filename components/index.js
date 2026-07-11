// 康禾健康饮食助手 - 组件库索引
// 统一导出所有自定义组件，便于管理和使用

/**
 * 组件库使用说明：
 * 
 * 1. 在页面的 .json 文件中引入需要的组件：
 *    "usingComponents": {
 *      "health-card": "/components/HealthCard/HealthCard",
 *      "nutrition-progress": "/components/NutritionProgress/NutritionProgress"
 *    }
 * 
 * 2. 在页面的 .wxml 文件中使用组件：
 *    <health-card title="每日推荐" type="primary">
 *      <view>卡片内容</view>
 *    </health-card>
 * 
 * 3. 组件事件监听：
 *    <health-card bind:cardtap="onCardTap">
 */

// 组件路径映射
const COMPONENT_PATHS = {
  // 基础组件
  'health-card': '/components/HealthCard/HealthCard',
  'nutrition-progress': '/components/NutritionProgress/NutritionProgress',
  'interaction-bar': '/components/InteractionBar',
  
  // 业务组件（待实现）
  'food-item': '/components/FoodItem/FoodItem',
  'meal-card': '/components/MealCard/MealCard',
  'recipe-card': '/components/RecipeCard/RecipeCard',
  'nutrition-chart': '/components/NutritionChart/NutritionChart',
  'diet-calendar': '/components/DietCalendar/DietCalendar',
  'knowledge-card': '/components/KnowledgeCard/KnowledgeCard',
  'user-avatar': '/components/UserAvatar/UserAvatar',
  'loading-skeleton': '/components/LoadingSkeleton/LoadingSkeleton',
  'empty-state': '/components/EmptyState/EmptyState',
  'action-sheet': '/components/ActionSheet/ActionSheet',
  'toast': '/components/Toast/Toast',
  'modal': '/components/Modal/Modal'
};

// 组件分类
const COMPONENT_CATEGORIES = {
  // 基础UI组件
  basic: [
    'health-card',
    'nutrition-progress',
    'user-avatar',
    'loading-skeleton',
    'empty-state'
  ],
  
  // 交互组件
  interactive: [
    'interaction-bar',
    'action-sheet',
    'toast',
    'modal'
  ],
  
  // 业务组件
  business: [
    'food-item',
    'meal-card',
    'recipe-card',
    'nutrition-chart',
    'diet-calendar',
    'knowledge-card'
  ]
};

// 常用组件配置
const COMMON_COMPONENTS = {
  'health-card': '/components/HealthCard/HealthCard',
  'nutrition-progress': '/components/NutritionProgress/NutritionProgress',
  'interaction-bar': '/components/InteractionBar'
};

// 页面级组件配置预设
const PAGE_COMPONENT_PRESETS = {
  // 首页组件
  index: {
    'health-card': '/components/HealthCard/HealthCard',
    'nutrition-progress': '/components/NutritionProgress/NutritionProgress',
    'meal-card': '/components/MealCard/MealCard'
  },
  
  // 推荐页组件
  recommendations: {
    'health-card': '/components/HealthCard/HealthCard',
    'recipe-card': '/components/RecipeCard/RecipeCard',
    'interaction-bar': '/components/InteractionBar'
  },
  
  // 营养查询页组件
  nutrition: {
    'food-item': '/components/FoodItem/FoodItem',
    'nutrition-chart': '/components/NutritionChart/NutritionChart',
    'health-card': '/components/HealthCard/HealthCard'
  },
  
  // 饮食记录页组件
  record: {
    'meal-card': '/components/MealCard/MealCard',
    'nutrition-progress': '/components/NutritionProgress/NutritionProgress',
    'diet-calendar': '/components/DietCalendar/DietCalendar'
  },
  
  // 知识页组件
  knowledge: {
    'knowledge-card': '/components/KnowledgeCard/KnowledgeCard',
    'health-card': '/components/HealthCard/HealthCard'
  },
  
  // 个人资料页组件
  profile: {
    'user-avatar': '/components/UserAvatar/UserAvatar',
    'health-card': '/components/HealthCard/HealthCard',
    'nutrition-progress': '/components/NutritionProgress/NutritionProgress'
  }
};

/**
 * 获取页面所需的组件配置
 * @param {string} pageName - 页面名称
 * @returns {object} 组件配置对象
 */
function getPageComponents(pageName) {
  return PAGE_COMPONENT_PRESETS[pageName] || {};
}

/**
 * 获取所有基础组件配置
 * @returns {object} 基础组件配置对象
 */
function getBasicComponents() {
  const basicComponents = {};
  COMPONENT_CATEGORIES.basic.forEach(componentName => {
    if (COMPONENT_PATHS[componentName]) {
      basicComponents[componentName] = COMPONENT_PATHS[componentName];
    }
  });
  return basicComponents;
}

/**
 * 获取完整的组件配置
 * @param {array} componentNames - 需要的组件名称数组
 * @returns {object} 组件配置对象
 */
function getComponents(componentNames = []) {
  const components = {};
  componentNames.forEach(name => {
    if (COMPONENT_PATHS[name]) {
      components[name] = COMPONENT_PATHS[name];
    }
  });
  return components;
}

module.exports = {
  COMPONENT_PATHS,
  COMPONENT_CATEGORIES,
  COMMON_COMPONENTS,
  PAGE_COMPONENT_PRESETS,
  getPageComponents,
  getBasicComponents,
  getComponents
};