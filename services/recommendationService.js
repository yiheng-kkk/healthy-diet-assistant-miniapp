/**
 * 推荐算法核心服务
 * Recommendation Algorithm Core Service
 */

const User = require('../models/User');
const Ingredient = require('../models/Ingredient');
const DietRecord = require('../models/DietRecord');

class RecommendationService {
  constructor() {
    // 营养素每日推荐摄入量 (Daily Recommended Intake)
    this.dailyNutritionTargets = {
      calories: { male: 2500, female: 2000 },
      protein: { male: 60, female: 50 }, // g
      fat: { male: 80, female: 65 }, // g
      carbohydrates: { male: 300, female: 250 }, // g
      fiber: { male: 25, female: 20 }, // g
      vitaminC: { male: 90, female: 75 }, // mg
      calcium: { male: 1000, female: 1000 }, // mg
      iron: { male: 8, female: 18 } // mg
    };

    // 餐食类型权重分配
    this.mealTypeWeights = {
      breakfast: 0.25,
      lunch: 0.40,
      dinner: 0.30,
      snack: 0.05
    };
  }

  /**
   * 生成每日饮食推荐
   * @param {string} userId - 用户ID
   * @returns {Object} 推荐结果
   */
  async generateDailyRecommendations(userId) {
    try {
      // 获取用户信息和偏好
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('用户不存在');
      }

      // 计算用户每日营养需求
      const nutritionNeeds = this.calculateUserNutritionNeeds(user);

      // 获取用户饮食历史分析偏好
      const userPreferences = await this.analyzeUserPreferences(userId);

      // 生成各餐推荐
      const recommendations = {
        date: new Date().toISOString().split('T')[0],
        userId: userId,
        meals: {
          breakfast: await this.generateMealRecommendation('breakfast', nutritionNeeds, userPreferences),
          lunch: await this.generateMealRecommendation('lunch', nutritionNeeds, userPreferences),
          dinner: await this.generateMealRecommendation('dinner', nutritionNeeds, userPreferences),
          snack: await this.generateMealRecommendation('snack', nutritionNeeds, userPreferences)
        },
        totalNutrition: {},
        score: 0
      };

      // 计算总营养和评分
      recommendations.totalNutrition = this.calculateTotalNutrition(recommendations.meals);
      recommendations.score = this.calculateRecommendationScore(recommendations.totalNutrition, nutritionNeeds);

      return recommendations;
    } catch (error) {
      console.error('生成推荐失败:', error);
      throw error;
    }
  }

  /**
   * 计算用户营养需求
   * @param {Object} user - 用户信息
   * @returns {Object} 营养需求
   */
  calculateUserNutritionNeeds(user) {
    const { profile } = user;
    const gender = profile.gender || 'male';
    const age = profile.age || 30;
    const weight = profile.weight || 70;
    const height = profile.height || 170;
    const activityLevel = profile.activityLevel || 'moderate';

    // 基础代谢率计算 (BMR - Basal Metabolic Rate)
    let bmr;
    if (gender === 'male') {
      bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
    } else {
      bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
    }

    // 活动系数
    const activityMultipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9
    };

    const totalCalories = Math.round(bmr * (activityMultipliers[activityLevel] || 1.55));

    return {
      calories: totalCalories,
      protein: Math.round(totalCalories * 0.15 / 4), // 15% of calories from protein
      fat: Math.round(totalCalories * 0.25 / 9), // 25% of calories from fat
      carbohydrates: Math.round(totalCalories * 0.60 / 4), // 60% of calories from carbs
      fiber: gender === 'male' ? 25 : 20,
      vitaminC: gender === 'male' ? 90 : 75,
      calcium: 1000,
      iron: gender === 'male' ? 8 : 18
    };
  }  /**
   *
 分析用户偏好
   * @param {string} userId - 用户ID
   * @returns {Object} 用户偏好分析结果
   */
  async analyzeUserPreferences(userId) {
    try {
      const user = await User.findById(userId);
      const recentRecords = await DietRecord.find({ userId })
        .sort({ date: -1 })
        .limit(30)
        .populate('meals.ingredients.ingredientId');

      // 基础偏好设置
      const preferences = {
        cuisineTypes: user.preferences?.cuisineTypes || [],
        dislikedIngredients: user.preferences?.dislikedIngredients || [],
        allergies: user.profile?.allergies || [],
        dietaryRestrictions: user.profile?.dietaryRestrictions || [],
        preferredIngredients: [],
        nutritionPreferences: {},
        mealTimePreferences: user.preferences?.mealTimes || {}
      };

      // 从历史记录分析偏好
      if (recentRecords.length > 0) {
        const ingredientFrequency = {};
        const nutritionTrends = {
          calories: [],
          protein: [],
          fat: [],
          carbohydrates: []
        };

        recentRecords.forEach(record => {
          record.meals.forEach(meal => {
            meal.ingredients.forEach(item => {
              const ingredientName = item.ingredientId.name;
              ingredientFrequency[ingredientName] = (ingredientFrequency[ingredientName] || 0) + 1;
            });
          });

          // 收集营养趋势数据
          if (record.dailyTotals) {
            nutritionTrends.calories.push(record.dailyTotals.calories);
            nutritionTrends.protein.push(record.dailyTotals.protein);
            nutritionTrends.fat.push(record.dailyTotals.fat);
            nutritionTrends.carbohydrates.push(record.dailyTotals.carbohydrates);
          }
        });

        // 提取最常用的食材作为偏好
        preferences.preferredIngredients = Object.entries(ingredientFrequency)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 20)
          .map(([ingredient]) => ingredient);

        // 分析营养偏好
        Object.keys(nutritionTrends).forEach(nutrient => {
          const values = nutritionTrends[nutrient].filter(v => v > 0);
          if (values.length > 0) {
            preferences.nutritionPreferences[nutrient] = {
              average: values.reduce((a, b) => a + b, 0) / values.length,
              trend: this.calculateTrend(values)
            };
          }
        });
      }

      return preferences;
    } catch (error) {
      console.error('分析用户偏好失败:', error);
      return {
        cuisineTypes: [],
        dislikedIngredients: [],
        allergies: [],
        dietaryRestrictions: [],
        preferredIngredients: [],
        nutritionPreferences: {},
        mealTimePreferences: {}
      };
    }
  }

  /**
   * 计算数值趋势
   * @param {Array} values - 数值数组
   * @returns {string} 趋势方向
   */
  calculateTrend(values) {
    if (values.length < 2) return 'stable';
    
    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));
    
    const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
    
    const change = (secondAvg - firstAvg) / firstAvg;
    
    if (change > 0.1) return 'increasing';
    if (change < -0.1) return 'decreasing';
    return 'stable';
  }

  /**
   * 生成单餐推荐
   * @param {string} mealType - 餐食类型
   * @param {Object} nutritionNeeds - 营养需求
   * @param {Object} userPreferences - 用户偏好
   * @returns {Object} 餐食推荐
   */
  async generateMealRecommendation(mealType, nutritionNeeds, userPreferences) {
    try {
      // 计算该餐的营养目标
      const mealNutritionTarget = this.calculateMealNutritionTarget(mealType, nutritionNeeds);

      // 获取候选食材
      const candidateIngredients = await this.getCandidateIngredients(mealType, userPreferences);

      // 生成推荐菜品组合
      const recommendedDishes = await this.generateDishCombinations(
        candidateIngredients,
        mealNutritionTarget,
        userPreferences,
        mealType
      );

      // 评分和排序
      const scoredDishes = recommendedDishes.map(dish => ({
        ...dish,
        score: this.calculateDishScore(dish, mealNutritionTarget, userPreferences)
      })).sort((a, b) => b.score - a.score);

      return {
        mealType,
        target: mealNutritionTarget,
        recommendations: scoredDishes.slice(0, 3), // 返回前3个推荐
        timestamp: new Date()
      };
    } catch (error) {
      console.error(`生成${mealType}推荐失败:`, error);
      return {
        mealType,
        target: this.calculateMealNutritionTarget(mealType, nutritionNeeds),
        recommendations: [],
        timestamp: new Date()
      };
    }
  }

  /**
   * 计算餐食营养目标
   * @param {string} mealType - 餐食类型
   * @param {Object} nutritionNeeds - 总营养需求
   * @returns {Object} 餐食营养目标
   */
  calculateMealNutritionTarget(mealType, nutritionNeeds) {
    const weight = this.mealTypeWeights[mealType] || 0.25;
    
    return {
      calories: Math.round(nutritionNeeds.calories * weight),
      protein: Math.round(nutritionNeeds.protein * weight),
      fat: Math.round(nutritionNeeds.fat * weight),
      carbohydrates: Math.round(nutritionNeeds.carbohydrates * weight),
      fiber: Math.round(nutritionNeeds.fiber * weight)
    };
  }

  /**
   * 获取候选食材
   * @param {string} mealType - 餐食类型
   * @param {Object} userPreferences - 用户偏好
   * @returns {Array} 候选食材列表
   */
  async getCandidateIngredients(mealType, userPreferences) {
    try {
      // 基础查询条件
      const query = {
        name: { $nin: userPreferences.dislikedIngredients.concat(userPreferences.allergies) }
      };

      // 根据餐食类型筛选合适的食材
      const mealTypeCategories = {
        breakfast: ['谷物', '蛋类', '奶制品', '水果', '坚果'],
        lunch: ['肉类', '蔬菜', '谷物', '豆类', '水果'],
        dinner: ['肉类', '蔬菜', '谷物', '豆类', '汤类'],
        snack: ['水果', '坚果', '奶制品', '小食']
      };

      if (mealTypeCategories[mealType]) {
        query.category = { $in: mealTypeCategories[mealType] };
      }

      // 获取食材
      let ingredients = await Ingredient.find(query).limit(100);

      // 根据用户偏好调整权重
      ingredients = ingredients.map(ingredient => {
        let preferenceScore = 0.5; // 基础分数

        // 偏好食材加分
        if (userPreferences.preferredIngredients.includes(ingredient.name)) {
          preferenceScore += 0.3;
        }

        // 应季食材加分
        const currentMonth = new Date().getMonth() + 1;
        if (ingredient.seasonality && ingredient.seasonality.includes(currentMonth.toString())) {
          preferenceScore += 0.2;
        }

        return {
          ...ingredient.toObject(),
          preferenceScore
        };
      });

      return ingredients.sort((a, b) => b.preferenceScore - a.preferenceScore);
    } catch (error) {
      console.error('获取候选食材失败:', error);
      return [];
    }
  }

  /**
   * 生成菜品组合
   * @param {Array} ingredients - 候选食材
   * @param {Object} nutritionTarget - 营养目标
   * @param {Object} userPreferences - 用户偏好
   * @param {string} mealType - 餐食类型
   * @returns {Array} 菜品组合
   */
  async generateDishCombinations(ingredients, nutritionTarget, userPreferences, mealType) {
    const dishes = [];
    const maxDishes = 5;

    // 预定义的菜品模板
    const dishTemplates = this.getDishTemplates(mealType);

    for (let i = 0; i < Math.min(maxDishes, dishTemplates.length); i++) {
      const template = dishTemplates[i];
      const dish = await this.createDishFromTemplate(template, ingredients, nutritionTarget);
      
      if (dish) {
        dishes.push(dish);
      }
    }

    // 如果模板生成的菜品不够，使用算法生成
    while (dishes.length < maxDishes && ingredients.length > 0) {
      const dish = this.generateOptimalDish(ingredients, nutritionTarget, userPreferences);
      if (dish) {
        dishes.push(dish);
      } else {
        break;
      }
    }

    return dishes;
  }

  /**
   * 获取菜品模板
   * @param {string} mealType - 餐食类型
   * @returns {Array} 菜品模板
   */
  getDishTemplates(mealType) {
    const templates = {
      breakfast: [
        {
          name: '营养早餐',
          categories: ['谷物', '蛋类', '奶制品'],
          ratios: [0.5, 0.3, 0.2]
        },
        {
          name: '水果燕麦',
          categories: ['谷物', '水果', '坚果'],
          ratios: [0.6, 0.3, 0.1]
        }
      ],
      lunch: [
        {
          name: '均衡午餐',
          categories: ['肉类', '蔬菜', '谷物'],
          ratios: [0.3, 0.4, 0.3]
        },
        {
          name: '素食午餐',
          categories: ['豆类', '蔬菜', '谷物'],
          ratios: [0.3, 0.4, 0.3]
        }
      ],
      dinner: [
        {
          name: '清淡晚餐',
          categories: ['蔬菜', '肉类', '汤类'],
          ratios: [0.5, 0.3, 0.2]
        },
        {
          name: '营养晚餐',
          categories: ['蔬菜', '豆类', '谷物'],
          ratios: [0.4, 0.3, 0.3]
        }
      ],
      snack: [
        {
          name: '健康零食',
          categories: ['水果', '坚果'],
          ratios: [0.7, 0.3]
        }
      ]
    };

    return templates[mealType] || [];
  }

  /**
   * 从模板创建菜品
   * @param {Object} template - 菜品模板
   * @param {Array} ingredients - 可用食材
   * @param {Object} nutritionTarget - 营养目标
   * @returns {Object} 菜品
   */
  async createDishFromTemplate(template, ingredients, nutritionTarget) {
    try {
      const dishIngredients = [];
      let totalCalories = 0;

      for (let i = 0; i < template.categories.length; i++) {
        const category = template.categories[i];
        const ratio = template.ratios[i];
        const targetCalories = nutritionTarget.calories * ratio;

        // 从该类别中选择最佳食材
        const categoryIngredients = ingredients.filter(ing => ing.category === category);
        if (categoryIngredients.length === 0) continue;

        const selectedIngredient = categoryIngredients[0]; // 选择评分最高的
        const quantity = Math.round((targetCalories / selectedIngredient.nutrition.calories) * 100);

        if (quantity > 0 && quantity <= 500) { // 合理的数量范围
          dishIngredients.push({
            ingredient: selectedIngredient,
            quantity: quantity,
            calories: Math.round((selectedIngredient.nutrition.calories * quantity) / 100)
          });
          totalCalories += dishIngredients[dishIngredients.length - 1].calories;
        }
      }

      if (dishIngredients.length === 0) return null;

      return {
        name: template.name,
        ingredients: dishIngredients,
        nutrition: this.calculateDishNutrition(dishIngredients),
        preparationTime: this.estimatePreparationTime(dishIngredients),
        difficulty: this.estimateDifficulty(dishIngredients),
        instructions: this.generateInstructions(template.name, dishIngredients)
      };
    } catch (error) {
      console.error('从模板创建菜品失败:', error);
      return null;
    }
  } 
 /**
   * 生成最优菜品
   * @param {Array} ingredients - 可用食材
   * @param {Object} nutritionTarget - 营养目标
   * @param {Object} userPreferences - 用户偏好
   * @returns {Object} 菜品
   */
  generateOptimalDish(ingredients, nutritionTarget, userPreferences) {
    try {
      // 使用贪心算法选择食材组合
      const selectedIngredients = [];
      let remainingCalories = nutritionTarget.calories;
      const usedIngredients = new Set();

      // 按营养密度和偏好分数排序
      const sortedIngredients = ingredients
        .filter(ing => !usedIngredients.has(ing._id))
        .map(ing => ({
          ...ing,
          nutritionDensity: this.calculateNutritionDensity(ing),
          combinedScore: ing.preferenceScore * 0.6 + this.calculateNutritionDensity(ing) * 0.4
        }))
        .sort((a, b) => b.combinedScore - a.combinedScore);

      for (const ingredient of sortedIngredients.slice(0, 4)) { // 最多4种食材
        if (remainingCalories <= 0) break;

        const optimalQuantity = Math.min(
          Math.round((remainingCalories / ingredient.nutrition.calories) * 100),
          200 // 最大200g
        );

        if (optimalQuantity >= 10) { // 最少10g
          selectedIngredients.push({
            ingredient: ingredient,
            quantity: optimalQuantity,
            calories: Math.round((ingredient.nutrition.calories * optimalQuantity) / 100)
          });
          remainingCalories -= selectedIngredients[selectedIngredients.length - 1].calories;
          usedIngredients.add(ingredient._id);
        }
      }

      if (selectedIngredients.length === 0) return null;

      return {
        name: this.generateDishName(selectedIngredients),
        ingredients: selectedIngredients,
        nutrition: this.calculateDishNutrition(selectedIngredients),
        preparationTime: this.estimatePreparationTime(selectedIngredients),
        difficulty: this.estimateDifficulty(selectedIngredients),
        instructions: this.generateInstructions('自定义搭配', selectedIngredients)
      };
    } catch (error) {
      console.error('生成最优菜品失败:', error);
      return null;
    }
  }

  /**
   * 计算营养密度
   * @param {Object} ingredient - 食材
   * @returns {number} 营养密度分数
   */
  calculateNutritionDensity(ingredient) {
    const nutrition = ingredient.nutrition;
    if (!nutrition || !nutrition.calories || nutrition.calories === 0) return 0;

    // 计算每卡路里的营养价值
    const proteinScore = (nutrition.protein || 0) / nutrition.calories;
    const fiberScore = (nutrition.fiber || 0) / nutrition.calories;
    const vitaminScore = ((nutrition.vitamins?.vitaminC || 0) + (nutrition.vitamins?.vitaminA || 0)) / nutrition.calories;
    const mineralScore = ((nutrition.minerals?.calcium || 0) + (nutrition.minerals?.iron || 0)) / nutrition.calories;

    return (proteinScore * 4 + fiberScore * 2 + vitaminScore * 0.1 + mineralScore * 0.01) * 100;
  }

  /**
   * 生成菜品名称
   * @param {Array} ingredients - 食材列表
   * @returns {string} 菜品名称
   */
  generateDishName(ingredients) {
    if (ingredients.length === 1) {
      return ingredients[0].ingredient.name;
    }

    const mainIngredients = ingredients
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 2)
      .map(item => item.ingredient.name);

    return mainIngredients.join('') + '搭配';
  }

  /**
   * 计算菜品营养
   * @param {Array} ingredients - 食材列表
   * @returns {Object} 营养信息
   */
  calculateDishNutrition(ingredients) {
    const nutrition = {
      calories: 0,
      protein: 0,
      fat: 0,
      carbohydrates: 0,
      fiber: 0,
      vitamins: {},
      minerals: {}
    };

    ingredients.forEach(item => {
      const { ingredient, quantity } = item;
      const factor = quantity / 100; // 转换为每100g的倍数

      nutrition.calories += (ingredient.nutrition.calories || 0) * factor;
      nutrition.protein += (ingredient.nutrition.protein || 0) * factor;
      nutrition.fat += (ingredient.nutrition.fat || 0) * factor;
      nutrition.carbohydrates += (ingredient.nutrition.carbohydrates || 0) * factor;
      nutrition.fiber += (ingredient.nutrition.fiber || 0) * factor;

      // 维生素
      if (ingredient.nutrition.vitamins) {
        Object.keys(ingredient.nutrition.vitamins).forEach(vitamin => {
          nutrition.vitamins[vitamin] = (nutrition.vitamins[vitamin] || 0) + 
            (ingredient.nutrition.vitamins[vitamin] || 0) * factor;
        });
      }

      // 矿物质
      if (ingredient.nutrition.minerals) {
        Object.keys(ingredient.nutrition.minerals).forEach(mineral => {
          nutrition.minerals[mineral] = (nutrition.minerals[mineral] || 0) + 
            (ingredient.nutrition.minerals[mineral] || 0) * factor;
        });
      }
    });

    // 四舍五入
    Object.keys(nutrition).forEach(key => {
      if (typeof nutrition[key] === 'number') {
        nutrition[key] = Math.round(nutrition[key] * 10) / 10;
      }
    });

    return nutrition;
  }

  /**
   * 估算准备时间
   * @param {Array} ingredients - 食材列表
   * @returns {number} 准备时间（分钟）
   */
  estimatePreparationTime(ingredients) {
    const baseTime = 5; // 基础时间
    const timePerIngredient = 3; // 每种食材增加的时间
    
    // 根据食材类型调整时间
    let complexityTime = 0;
    ingredients.forEach(item => {
      const category = item.ingredient.category;
      if (['肉类', '豆类'].includes(category)) {
        complexityTime += 10; // 需要更多处理时间
      } else if (['蔬菜'].includes(category)) {
        complexityTime += 5; // 需要清洗切配
      }
    });

    return Math.min(baseTime + ingredients.length * timePerIngredient + complexityTime, 60);
  }

  /**
   * 估算难度
   * @param {Array} ingredients - 食材列表
   * @returns {string} 难度等级
   */
  estimateDifficulty(ingredients) {
    let difficultyScore = 0;

    ingredients.forEach(item => {
      const category = item.ingredient.category;
      if (['肉类', '豆类'].includes(category)) {
        difficultyScore += 2;
      } else if (['蔬菜', '谷物'].includes(category)) {
        difficultyScore += 1;
      }
    });

    if (difficultyScore <= 2) return '简单';
    if (difficultyScore <= 4) return '中等';
    return '困难';
  }

  /**
   * 生成制作说明
   * @param {string} dishName - 菜品名称
   * @param {Array} ingredients - 食材列表
   * @returns {string} 制作说明
   */
  generateInstructions(dishName, ingredients) {
    const steps = ['准备所需食材：'];
    
    ingredients.forEach(item => {
      steps.push(`${item.ingredient.name} ${item.quantity}g`);
    });

    steps.push('', '制作步骤：');
    steps.push('1. 将所有食材清洗干净');
    steps.push('2. 根据食材特性进行适当的切配处理');
    steps.push('3. 按照营养搭配原则进行烹饪');
    steps.push('4. 注意火候和调味，保持营养成分');

    return steps.join('\n');
  }

  /**
   * 计算菜品评分
   * @param {Object} dish - 菜品
   * @param {Object} nutritionTarget - 营养目标
   * @param {Object} userPreferences - 用户偏好
   * @returns {number} 评分 (0-100)
   */
  calculateDishScore(dish, nutritionTarget, userPreferences) {
    let score = 0;
    const weights = {
      nutrition: 0.5,      // 营养匹配度权重 - 增加权重
      preference: 0.3,     // 用户偏好权重
      balance: 0.15,       // 营养平衡权重
      variety: 0.05        // 食材多样性权重
    };

    // 1. 营养匹配度评分 (0-50分)
    const nutritionScore = this.calculateNutritionMatchScore(dish.nutrition, nutritionTarget);
    score += nutritionScore * weights.nutrition;

    // 2. 用户偏好评分 (0-30分)
    const preferenceScore = this.calculatePreferenceScore(dish, userPreferences);
    score += preferenceScore * weights.preference;

    // 3. 营养平衡评分 (0-15分)
    const balanceScore = this.calculateNutritionBalanceScore(dish.nutrition);
    score += balanceScore * weights.balance;

    // 4. 食材多样性评分 (0-5分)
    const varietyScore = this.calculateVarietyScore(dish.ingredients);
    score += varietyScore * weights.variety;

    return Math.round(score);
  }

  /**
   * 计算营养匹配度评分
   * @param {Object} dishNutrition - 菜品营养
   * @param {Object} target - 目标营养
   * @returns {number} 评分 (0-100)
   */
  calculateNutritionMatchScore(dishNutrition, target) {
    const nutrients = ['calories', 'protein', 'fat', 'carbohydrates'];
    let totalScore = 0;
    let validNutrients = 0;

    nutrients.forEach(nutrient => {
      if (target[nutrient] && target[nutrient] > 0) {
        const actual = dishNutrition[nutrient] || 0;
        const targetValue = target[nutrient];
        
        // 计算偏差百分比
        const deviation = Math.abs(actual - targetValue) / targetValue;
        
        // 偏差越小分数越高，最大偏差50%以内给分
        let nutrientScore = 0;
        if (deviation <= 0.1) {
          nutrientScore = 100; // 偏差10%以内满分
        } else if (deviation <= 0.2) {
          nutrientScore = 80;  // 偏差20%以内80分
        } else if (deviation <= 0.3) {
          nutrientScore = 60;  // 偏差30%以内60分
        } else if (deviation <= 0.5) {
          nutrientScore = 40;  // 偏差50%以内40分
        }
        
        totalScore += nutrientScore;
        validNutrients++;
      }
    });

    return validNutrients > 0 ? totalScore / validNutrients : 0;
  }

  /**
   * 计算用户偏好评分
   * @param {Object} dish - 菜品
   * @param {Object} userPreferences - 用户偏好
   * @returns {number} 评分 (0-100)
   */
  calculatePreferenceScore(dish, userPreferences) {
    let score = 50; // 基础分数

    dish.ingredients.forEach(item => {
      const ingredientName = item.ingredient.name;
      
      // 偏好食材加分
      if (userPreferences.preferredIngredients.includes(ingredientName)) {
        score += 15;
      }
      
      // 不喜欢的食材扣分
      if (userPreferences.dislikedIngredients.includes(ingredientName)) {
        score -= 30;
      }
      
      // 过敏食材严重扣分
      if (userPreferences.allergies.includes(ingredientName)) {
        score -= 80; // 增加扣分力度
      }
    });

    // 应季食材加分
    const currentMonth = new Date().getMonth() + 1;
    dish.ingredients.forEach(item => {
      if (item.ingredient.seasonality && 
          item.ingredient.seasonality.includes(currentMonth.toString())) {
        score += 5;
      }
    });

    return Math.max(0, Math.min(100, score));
  }

  /**
   * 计算营养平衡评分
   * @param {Object} nutrition - 营养信息
   * @returns {number} 评分 (0-100)
   */
  calculateNutritionBalanceScore(nutrition) {
    let score = 0;
    
    // 检查三大营养素比例
    const totalCalories = nutrition.calories || 0;
    if (totalCalories > 0) {
      const proteinCalories = (nutrition.protein || 0) * 4;
      const fatCalories = (nutrition.fat || 0) * 9;
      const carbCalories = (nutrition.carbohydrates || 0) * 4;
      
      const proteinRatio = proteinCalories / totalCalories;
      const fatRatio = fatCalories / totalCalories;
      const carbRatio = carbCalories / totalCalories;
      
      // 理想比例：蛋白质15-25%，脂肪20-35%，碳水化合物45-65%
      let balanceScore = 100;
      
      if (proteinRatio < 0.10 || proteinRatio > 0.30) balanceScore -= 20;
      if (fatRatio < 0.15 || fatRatio > 0.40) balanceScore -= 20;
      if (carbRatio < 0.40 || carbRatio > 0.70) balanceScore -= 20;
      
      score += Math.max(0, balanceScore) * 0.7;
    }
    
    // 微量营养素加分
    if (nutrition.fiber && nutrition.fiber > 2) score += 10;
    if (nutrition.vitamins && Object.keys(nutrition.vitamins).length > 2) score += 10;
    if (nutrition.minerals && Object.keys(nutrition.minerals).length > 2) score += 10;
    
    return Math.min(100, score);
  }

  /**
   * 计算食材多样性评分
   * @param {Array} ingredients - 食材列表
   * @returns {number} 评分 (0-100)
   */
  calculateVarietyScore(ingredients) {
    const categories = new Set();
    ingredients.forEach(item => {
      categories.add(item.ingredient.category);
    });
    
    // 食材种类越多分数越高
    const varietyScore = Math.min(categories.size * 25, 100);
    
    // 食材数量适中加分
    let quantityScore = 0;
    if (ingredients.length >= 2 && ingredients.length <= 4) {
      quantityScore = 20;
    } else if (ingredients.length === 1 || ingredients.length === 5) {
      quantityScore = 10;
    }
    
    return Math.min(100, varietyScore * 0.8 + quantityScore);
  }

  /**
   * 计算总营养
   * @param {Object} meals - 所有餐食
   * @returns {Object} 总营养
   */
  calculateTotalNutrition(meals) {
    const total = {
      calories: 0,
      protein: 0,
      fat: 0,
      carbohydrates: 0,
      fiber: 0,
      vitamins: {},
      minerals: {}
    };

    Object.values(meals).forEach(meal => {
      meal.recommendations.forEach(dish => {
        const nutrition = dish.nutrition;
        total.calories += nutrition.calories || 0;
        total.protein += nutrition.protein || 0;
        total.fat += nutrition.fat || 0;
        total.carbohydrates += nutrition.carbohydrates || 0;
        total.fiber += nutrition.fiber || 0;

        // 合并维生素
        if (nutrition.vitamins) {
          Object.keys(nutrition.vitamins).forEach(vitamin => {
            total.vitamins[vitamin] = (total.vitamins[vitamin] || 0) + nutrition.vitamins[vitamin];
          });
        }

        // 合并矿物质
        if (nutrition.minerals) {
          Object.keys(nutrition.minerals).forEach(mineral => {
            total.minerals[mineral] = (total.minerals[mineral] || 0) + nutrition.minerals[mineral];
          });
        }
      });
    });

    // 四舍五入
    Object.keys(total).forEach(key => {
      if (typeof total[key] === 'number') {
        total[key] = Math.round(total[key] * 10) / 10;
      }
    });

    return total;
  }

  /**
   * 计算推荐总评分
   * @param {Object} totalNutrition - 总营养
   * @param {Object} nutritionNeeds - 营养需求
   * @returns {number} 总评分 (0-100)
   */
  calculateRecommendationScore(totalNutrition, nutritionNeeds) {
    return this.calculateNutritionMatchScore(totalNutrition, nutritionNeeds);
  }
}

module.exports = RecommendationService;