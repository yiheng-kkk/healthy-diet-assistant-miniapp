// services/feedbackOptimizationService.js
// 反馈优化服务 - 基于用户反馈优化推荐算法

const FeedbackService = require('./feedbackService')
const RecommendationService = require('./recommendationService')

/**
 * 反馈优化服务类
 * 分析用户反馈数据，优化推荐算法参数
 */
class FeedbackOptimizationService {
  constructor() {
    this.feedbackService = new FeedbackService()
    this.recommendationService = new RecommendationService()
    
    // 优化参数配置
    this.optimizationConfig = {
      // 学习率
      learningRate: 0.1,
      // 反馈权重衰减因子
      decayFactor: 0.95,
      // 最小反馈数量阈值
      minFeedbackThreshold: 5,
      // 优化频率（小时）
      optimizationInterval: 24
    }

    // 算法权重参数
    this.algorithmWeights = {
      // 营养匹配权重
      nutritionMatch: 0.4,
      // 用户偏好权重
      userPreference: 0.3,
      // 营养平衡权重
      nutritionBalance: 0.2,
      // 食材多样性权重
      varietyScore: 0.1,
      // 季节性权重
      seasonality: 0.05,
      // 难度偏好权重
      difficultyPreference: 0.05
    }

    // 用户偏好调整因子
    this.preferenceAdjustments = new Map()
  }

  /**
   * 执行反馈优化
   * @param {string} userId 用户ID（可选，为空则优化全局算法）
   * @returns {Object} 优化结果
   */
  async optimizeAlgorithm(userId = null) {
    try {
      console.log('开始执行反馈优化...')
      
      let optimizationResults = {}

      if (userId) {
        // 优化特定用户的推荐算法
        optimizationResults = await this.optimizeUserSpecificAlgorithm(userId)
      } else {
        // 优化全局推荐算法
        optimizationResults = await this.optimizeGlobalAlgorithm()
      }

      console.log('反馈优化完成:', optimizationResults)
      
      return {
        success: true,
        message: '算法优化完成',
        data: optimizationResults
      }
    } catch (error) {
      console.error('反馈优化失败:', error)
      return {
        success: false,
        message: '算法优化失败',
        error: error.message
      }
    }
  }

  /**
   * 优化用户特定算法
   * @param {string} userId 用户ID
   * @returns {Object} 优化结果
   */
  async optimizeUserSpecificAlgorithm(userId) {
    // 获取用户反馈历史
    const feedbackHistory = await this.feedbackService.getUserFeedbackHistory(userId, {
      limit: 100,
      dateRange: {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 最近30天
        end: new Date()
      }
    })

    if (!feedbackHistory.success || feedbackHistory.data.feedbacks.length < this.optimizationConfig.minFeedbackThreshold) {
      return {
        type: 'user_specific',
        userId: userId,
        message: '反馈数据不足，无法进行优化',
        feedbackCount: feedbackHistory.data?.feedbacks.length || 0
      }
    }

    const feedbacks = feedbackHistory.data.feedbacks

    // 分析用户偏好模式
    const preferenceAnalysis = await this.analyzeUserPreferencePatterns(feedbacks)
    
    // 计算权重调整
    const weightAdjustments = this.calculateWeightAdjustments(preferenceAnalysis)
    
    // 更新用户特定权重
    this.updateUserWeights(userId, weightAdjustments)
    
    // 生成优化报告
    const optimizationReport = this.generateOptimizationReport(userId, preferenceAnalysis, weightAdjustments)

    return {
      type: 'user_specific',
      userId: userId,
      feedbackCount: feedbacks.length,
      preferenceAnalysis: preferenceAnalysis,
      weightAdjustments: weightAdjustments,
      report: optimizationReport
    }
  }

  /**
   * 优化全局算法
   * @returns {Object} 优化结果
   */
  async optimizeGlobalAlgorithm() {
    // 获取全局反馈统计
    const globalStats = await this.getGlobalFeedbackStats()
    
    // 分析全局趋势
    const trendAnalysis = await this.analyzeGlobalTrends(globalStats)
    
    // 调整全局权重
    const globalAdjustments = this.calculateGlobalAdjustments(trendAnalysis)
    
    // 更新全局算法参数
    this.updateGlobalWeights(globalAdjustments)

    return {
      type: 'global',
      totalFeedbacks: globalStats.totalFeedbacks,
      trendAnalysis: trendAnalysis,
      globalAdjustments: globalAdjustments,
      updatedWeights: { ...this.algorithmWeights }
    }
  }

  /**
   * 分析用户偏好模式
   * @param {Array} feedbacks 反馈数据
   * @returns {Object} 偏好分析结果
   */
  async analyzeUserPreferencePatterns(feedbacks) {
    const analysis = {
      // 评分分布
      ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      // 平均评分
      averageRating: 0,
      // 点赞率
      likeRate: 0,
      // 尝试率
      tryRate: 0,
      // 分享率
      shareRate: 0,
      // 情感倾向
      sentimentDistribution: { positive: 0, neutral: 0, negative: 0 },
      // 难度偏好
      difficultyPreference: null,
      // 口味偏好
      tastePreference: null,
      // 营养关注度
      nutritionConcern: 0,
      // 反馈活跃度
      engagementLevel: 0
    }

    let totalRatings = 0
    let ratingSum = 0
    let likes = 0
    let tries = 0
    let shares = 0
    let difficultyRatings = []
    let tasteRatings = []
    let nutritionRatings = []

    feedbacks.forEach(feedback => {
      // 统计评分
      if (feedback.rating) {
        analysis.ratingDistribution[feedback.rating]++
        totalRatings++
        ratingSum += feedback.rating
      }

      // 统计互动行为
      if (feedback.liked) likes++
      if (feedback.tried) tries++
      if (feedback.shared) shares++

      // 收集详细评分
      if (feedback.difficultyRating) difficultyRatings.push(feedback.difficultyRating)
      if (feedback.tasteRating) tasteRatings.push(feedback.tasteRating)
      if (feedback.nutritionRating) nutritionRatings.push(feedback.nutritionRating)

      // 统计情感倾向
      const sentiment = this.analyzeFeedbackSentiment(feedback)
      analysis.sentimentDistribution[sentiment]++
    })

    // 计算平均值和比率
    if (totalRatings > 0) {
      analysis.averageRating = ratingSum / totalRatings
    }

    analysis.likeRate = likes / feedbacks.length
    analysis.tryRate = tries / feedbacks.length
    analysis.shareRate = shares / feedbacks.length

    // 计算偏好
    if (difficultyRatings.length > 0) {
      analysis.difficultyPreference = difficultyRatings.reduce((sum, r) => sum + r, 0) / difficultyRatings.length
    }

    if (tasteRatings.length > 0) {
      analysis.tastePreference = tasteRatings.reduce((sum, r) => sum + r, 0) / tasteRatings.length
    }

    if (nutritionRatings.length > 0) {
      analysis.nutritionConcern = nutritionRatings.reduce((sum, r) => sum + r, 0) / nutritionRatings.length
    }

    // 计算参与度
    analysis.engagementLevel = (analysis.likeRate + analysis.tryRate + analysis.shareRate) / 3

    return analysis
  }

  /**
   * 分析反馈情感倾向
   * @param {Object} feedback 反馈对象
   * @returns {string} 情感倾向
   */
  analyzeFeedbackSentiment(feedback) {
    // 基于评分判断
    if (feedback.rating) {
      if (feedback.rating >= 4) return 'positive'
      if (feedback.rating <= 2) return 'negative'
    }

    // 基于点赞状态
    if (feedback.liked) return 'positive'

    // 基于评论内容（简化处理）
    if (feedback.comment) {
      const positiveKeywords = ['好', '棒', '喜欢', '满意', '推荐', '美味']
      const negativeKeywords = ['差', '不好', '失望', '难吃', '不推荐']
      
      const comment = feedback.comment.toLowerCase()
      const positiveCount = positiveKeywords.filter(word => comment.includes(word)).length
      const negativeCount = negativeKeywords.filter(word => comment.includes(word)).length
      
      if (positiveCount > negativeCount) return 'positive'
      if (negativeCount > positiveCount) return 'negative'
    }

    return 'neutral'
  }

  /**
   * 计算权重调整
   * @param {Object} analysis 偏好分析结果
   * @returns {Object} 权重调整
   */
  calculateWeightAdjustments(analysis) {
    const adjustments = {}

    // 基于平均评分调整整体权重
    const ratingFactor = analysis.averageRating / 3.0 // 标准化到以3为基准

    // 基于营养关注度调整营养权重
    if (analysis.nutritionConcern > 0) {
      const nutritionFactor = analysis.nutritionConcern / 3.0
      adjustments.nutritionMatch = this.algorithmWeights.nutritionMatch * (1 + (nutritionFactor - 1) * this.optimizationConfig.learningRate)
      adjustments.nutritionBalance = this.algorithmWeights.nutritionBalance * (1 + (nutritionFactor - 1) * this.optimizationConfig.learningRate)
    }

    // 基于参与度调整用户偏好权重
    if (analysis.engagementLevel > 0.5) {
      adjustments.userPreference = this.algorithmWeights.userPreference * (1 + analysis.engagementLevel * this.optimizationConfig.learningRate)
    }

    // 基于难度偏好调整
    if (analysis.difficultyPreference) {
      const difficultyFactor = analysis.difficultyPreference / 3.0
      adjustments.difficultyPreference = this.algorithmWeights.difficultyPreference * (1 + (difficultyFactor - 1) * this.optimizationConfig.learningRate)
    }

    // 基于情感倾向调整
    const positiveRatio = analysis.sentimentDistribution.positive / (analysis.sentimentDistribution.positive + analysis.sentimentDistribution.neutral + analysis.sentimentDistribution.negative)
    if (positiveRatio > 0.6) {
      // 用户满意度高，增加多样性权重
      adjustments.varietyScore = this.algorithmWeights.varietyScore * (1 + this.optimizationConfig.learningRate)
    } else if (positiveRatio < 0.4) {
      // 用户满意度低，增加偏好权重
      adjustments.userPreference = (adjustments.userPreference || this.algorithmWeights.userPreference) * (1 + this.optimizationConfig.learningRate)
    }

    return adjustments
  }

  /**
   * 更新用户权重
   * @param {string} userId 用户ID
   * @param {Object} adjustments 权重调整
   */
  updateUserWeights(userId, adjustments) {
    if (!this.preferenceAdjustments.has(userId)) {
      this.preferenceAdjustments.set(userId, { ...this.algorithmWeights })
    }

    const userWeights = this.preferenceAdjustments.get(userId)
    
    Object.keys(adjustments).forEach(key => {
      if (userWeights[key] !== undefined) {
        userWeights[key] = adjustments[key]
      }
    })

    this.preferenceAdjustments.set(userId, userWeights)
    
    console.log(`更新用户 ${userId} 的权重:`, adjustments)
  }

  /**
   * 获取用户特定权重
   * @param {string} userId 用户ID
   * @returns {Object} 用户权重
   */
  getUserWeights(userId) {
    return this.preferenceAdjustments.get(userId) || { ...this.algorithmWeights }
  }

  /**
   * 获取全局反馈统计
   * @returns {Object} 全局统计
   */
  async getGlobalFeedbackStats() {
    // 模拟全局统计数据
    return {
      totalFeedbacks: 1000,
      averageRating: 3.8,
      likeRate: 0.65,
      tryRate: 0.35,
      shareRate: 0.15,
      topCategories: ['蔬菜', '肉类', '谷物'],
      commonComplaints: ['太复杂', '时间长', '食材难找'],
      commonPraises: ['营养丰富', '口感好', '简单易做']
    }
  }

  /**
   * 分析全局趋势
   * @param {Object} stats 全局统计
   * @returns {Object} 趋势分析
   */
  async analyzeGlobalTrends(stats) {
    return {
      overallSatisfaction: stats.averageRating >= 3.5 ? 'high' : stats.averageRating >= 2.5 ? 'medium' : 'low',
      engagementTrend: stats.likeRate >= 0.6 ? 'increasing' : 'stable',
      complexityPreference: stats.commonComplaints.includes('太复杂') ? 'simple' : 'balanced',
      nutritionFocus: stats.commonPraises.includes('营养丰富') ? 'high' : 'medium'
    }
  }

  /**
   * 计算全局调整
   * @param {Object} trends 趋势分析
   * @returns {Object} 全局调整
   */
  calculateGlobalAdjustments(trends) {
    const adjustments = {}

    // 基于整体满意度调整
    if (trends.overallSatisfaction === 'low') {
      adjustments.userPreference = this.algorithmWeights.userPreference * 1.2
      adjustments.nutritionMatch = this.algorithmWeights.nutritionMatch * 0.9
    }

    // 基于复杂度偏好调整
    if (trends.complexityPreference === 'simple') {
      adjustments.difficultyPreference = this.algorithmWeights.difficultyPreference * 1.3
    }

    // 基于营养关注度调整
    if (trends.nutritionFocus === 'high') {
      adjustments.nutritionMatch = this.algorithmWeights.nutritionMatch * 1.1
      adjustments.nutritionBalance = this.algorithmWeights.nutritionBalance * 1.1
    }

    return adjustments
  }

  /**
   * 更新全局权重
   * @param {Object} adjustments 全局调整
   */
  updateGlobalWeights(adjustments) {
    Object.keys(adjustments).forEach(key => {
      if (this.algorithmWeights[key] !== undefined) {
        this.algorithmWeights[key] = adjustments[key]
      }
    })

    console.log('更新全局权重:', adjustments)
  }

  /**
   * 生成优化报告
   * @param {string} userId 用户ID
   * @param {Object} analysis 偏好分析
   * @param {Object} adjustments 权重调整
   * @returns {Object} 优化报告
   */
  generateOptimizationReport(userId, analysis, adjustments) {
    return {
      userId: userId,
      optimizationDate: new Date(),
      summary: {
        averageRating: Math.round(analysis.averageRating * 10) / 10,
        engagementLevel: Math.round(analysis.engagementLevel * 100),
        primarySentiment: this.getPrimarySentiment(analysis.sentimentDistribution),
        adjustmentCount: Object.keys(adjustments).length
      },
      insights: [
        analysis.averageRating >= 4 ? '用户对推荐满意度较高' : '推荐质量有待提升',
        analysis.engagementLevel >= 0.5 ? '用户参与度良好' : '需要提高推荐吸引力',
        analysis.nutritionConcern >= 3.5 ? '用户注重营养搭配' : '用户对营养关注度一般'
      ],
      recommendations: this.generateOptimizationRecommendations(analysis)
    }
  }

  /**
   * 获取主要情感倾向
   * @param {Object} distribution 情感分布
   * @returns {string} 主要情感
   */
  getPrimarySentiment(distribution) {
    const sentiments = Object.keys(distribution)
    return sentiments.reduce((a, b) => distribution[a] > distribution[b] ? a : b)
  }

  /**
   * 生成优化建议
   * @param {Object} analysis 偏好分析
   * @returns {Array} 优化建议
   */
  generateOptimizationRecommendations(analysis) {
    const recommendations = []

    if (analysis.averageRating < 3.0) {
      recommendations.push('建议增加用户偏好权重，提供更符合个人口味的推荐')
    }

    if (analysis.tryRate < 0.3) {
      recommendations.push('建议降低推荐难度，提供更简单易做的菜品')
    }

    if (analysis.nutritionConcern >= 4.0) {
      recommendations.push('用户注重营养，建议增加营养信息的展示和权重')
    }

    if (analysis.engagementLevel < 0.4) {
      recommendations.push('建议增加推荐多样性，提供更有趣的菜品组合')
    }

    return recommendations
  }

  /**
   * 定期执行优化任务
   */
  async scheduleOptimization() {
    const interval = this.optimizationConfig.optimizationInterval * 60 * 60 * 1000 // 转换为毫秒

    setInterval(async () => {
      try {
        console.log('执行定期算法优化...')
        await this.optimizeAlgorithm()
      } catch (error) {
        console.error('定期优化失败:', error)
      }
    }, interval)

    console.log(`算法优化任务已启动，每 ${this.optimizationConfig.optimizationInterval} 小时执行一次`)
  }

  /**
   * 获取优化统计信息
   * @returns {Object} 优化统计
   */
  getOptimizationStats() {
    return {
      globalWeights: { ...this.algorithmWeights },
      userSpecificWeights: this.preferenceAdjustments.size,
      optimizationConfig: { ...this.optimizationConfig },
      lastOptimization: new Date()
    }
  }
}

module.exports = FeedbackOptimizationService