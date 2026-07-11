// services/feedbackService.js
// 用户反馈服务

const RecommendationFeedback = require('../models/RecommendationFeedback')

/**
 * 反馈服务类
 * 处理用户对推荐内容的反馈收集和分析
 */
class FeedbackService {
  constructor() {
    // 反馈类型权重配置
    this.feedbackWeights = {
      like: 1.0,
      comment: 1.5,
      share: 2.0,
      rating: 2.5,
      tried: 3.0
    }

    // 情感分析关键词
    this.sentimentKeywords = {
      positive: ['好吃', '美味', '喜欢', '满意', '推荐', '不错', '棒', '赞', '完美', '优秀'],
      negative: ['难吃', '不好', '失望', '糟糕', '差', '不满意', '难做', '复杂', '不推荐', '浪费']
    }
  }

  /**
   * 提交用户反馈
   * @param {Object} feedbackData 反馈数据
   * @returns {Object} 反馈结果
   */
  async submitFeedback(feedbackData) {
    try {
      // 创建反馈实例
      const feedback = new RecommendationFeedback(feedbackData)
      
      // 验证数据
      const validation = feedback.validate()
      if (!validation.isValid) {
        throw new Error(`反馈数据验证失败: ${validation.errors.join(', ')}`)
      }

      // 保存反馈（这里模拟数据库操作）
      const savedFeedback = await this.saveFeedback(feedback)
      
      // 异步处理反馈分析和算法优化
      this.processFeedbackAsync(savedFeedback)
      
      return {
        success: true,
        feedbackId: savedFeedback.id,
        message: '反馈提交成功',
        data: savedFeedback.getSummary()
      }
    } catch (error) {
      console.error('提交反馈失败:', error)
      return {
        success: false,
        message: error.message || '反馈提交失败',
        error: error
      }
    }
  }

  /**
   * 更新反馈状态
   * @param {string} feedbackId 反馈ID
   * @param {Object} updateData 更新数据
   * @returns {Object} 更新结果
   */
  async updateFeedback(feedbackId, updateData) {
    try {
      // 获取现有反馈
      const existingFeedback = await this.getFeedbackById(feedbackId)
      if (!existingFeedback) {
        throw new Error('反馈不存在')
      }

      // 更新反馈
      existingFeedback.update(updateData)
      
      // 验证更新后的数据
      const validation = existingFeedback.validate()
      if (!validation.isValid) {
        throw new Error(`反馈数据验证失败: ${validation.errors.join(', ')}`)
      }

      // 保存更新
      const updatedFeedback = await this.saveFeedback(existingFeedback)
      
      // 重新处理反馈分析
      this.processFeedbackAsync(updatedFeedback)
      
      return {
        success: true,
        message: '反馈更新成功',
        data: updatedFeedback.getSummary()
      }
    } catch (error) {
      console.error('更新反馈失败:', error)
      return {
        success: false,
        message: error.message || '反馈更新失败',
        error: error
      }
    }
  }

  /**
   * 获取用户反馈历史
   * @param {string} userId 用户ID
   * @param {Object} options 查询选项
   * @returns {Object} 反馈历史
   */
  async getUserFeedbackHistory(userId, options = {}) {
    try {
      const {
        limit = 20,
        offset = 0,
        feedbackType = null,
        dateRange = null
      } = options

      // 构建查询条件
      const query = { userId }
      if (feedbackType) query.feedbackType = feedbackType
      if (dateRange) {
        query.createdAt = {
          $gte: new Date(dateRange.start),
          $lte: new Date(dateRange.end)
        }
      }

      // 模拟数据库查询
      const feedbacks = await this.queryFeedbacks(query, { limit, offset })
      const total = await this.countFeedbacks(query)

      return {
        success: true,
        data: {
          feedbacks: feedbacks.map(f => f.getSummary()),
          pagination: {
            total,
            limit,
            offset,
            hasMore: offset + limit < total
          }
        }
      }
    } catch (error) {
      console.error('获取反馈历史失败:', error)
      return {
        success: false,
        message: '获取反馈历史失败',
        error: error
      }
    }
  }

  /**
   * 获取推荐的反馈统计
   * @param {string} recommendationId 推荐ID
   * @returns {Object} 反馈统计
   */
  async getRecommendationFeedbackStats(recommendationId) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'feedback',
        data: {
          action: 'getFeedbackStats',
          data: { recommendationId }
        }
      })

      if (result.result.success) {
        const stats = result.result.data
        // 计算参与度评分
        stats.engagementScore = this.calculateEngagementScore(stats)
        
        return {
          success: true,
          data: stats
        }
      } else {
        throw new Error(result.result.message || '获取统计失败')
      }
    } catch (error) {
      console.error('获取反馈统计失败:', error)
      return {
        success: false,
        message: '获取反馈统计失败',
        error: error
      }
    }
  }

  /**
   * 分析用户反馈趋势
   * @param {string} userId 用户ID
   * @param {number} days 分析天数
   * @returns {Object} 趋势分析
   */
  async analyzeFeedbackTrends(userId, days = 30) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'feedback',
        data: {
          action: 'analyzeFeedbackTrends',
          data: {
            userId,
            days
          }
        }
      })

      if (result.result.success) {
        return {
          success: true,
          data: result.result.data
        }
      } else {
        throw new Error(result.result.message || '分析趋势失败')
      }
    } catch (error) {
      console.error('分析反馈趋势失败:', error)
      return {
        success: false,
        message: '分析反馈趋势失败',
        error: error
      }
    }
  }

  /**
   * 提取偏好洞察
   * @param {Array} feedbacks 反馈列表
   * @returns {Object} 偏好洞察
   */
  extractPreferenceInsights(feedbacks) {
    const insights = {
      favoriteCategories: {},
      dislikedCategories: {},
      commonComplaints: [],
      commonPraises: [],
      difficultyPreference: null,
      tastePreference: null
    }

    feedbacks.forEach(feedback => {
      // 分析评论中的关键词
      const keywords = feedback.extractKeywords()
      
      keywords.forEach(keyword => {
        // 检查是否为正面或负面关键词
        if (this.sentimentKeywords.positive.includes(keyword)) {
          insights.commonPraises.push(keyword)
        } else if (this.sentimentKeywords.negative.includes(keyword)) {
          insights.commonComplaints.push(keyword)
        }
      })

      // 分析难度偏好
      if (feedback.difficultyRating) {
        if (!insights.difficultyPreference) {
          insights.difficultyPreference = { total: 0, sum: 0 }
        }
        insights.difficultyPreference.total++
        insights.difficultyPreference.sum += feedback.difficultyRating
      }

      // 分析口味偏好
      if (feedback.tasteRating) {
        if (!insights.tastePreference) {
          insights.tastePreference = { total: 0, sum: 0 }
        }
        insights.tastePreference.total++
        insights.tastePreference.sum += feedback.tasteRating
      }
    })

    // 计算平均偏好
    if (insights.difficultyPreference) {
      insights.difficultyPreference.average = 
        insights.difficultyPreference.sum / insights.difficultyPreference.total
    }

    if (insights.tastePreference) {
      insights.tastePreference.average = 
        insights.tastePreference.sum / insights.tastePreference.total
    }

    // 统计频次并排序
    insights.commonPraises = this.getTopKeywords(insights.commonPraises, 5)
    insights.commonComplaints = this.getTopKeywords(insights.commonComplaints, 5)

    return insights
  }

  /**
   * 获取高频关键词
   * @param {Array} keywords 关键词列表
   * @param {number} limit 返回数量限制
   * @returns {Array} 高频关键词
   */
  getTopKeywords(keywords, limit = 10) {
    const frequency = {}
    keywords.forEach(keyword => {
      frequency[keyword] = (frequency[keyword] || 0) + 1
    })

    return Object.entries(frequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([keyword, count]) => ({ keyword, count }))
  }

  /**
   * 计算参与度评分
   * @param {Object} stats 统计数据
   * @returns {number} 参与度评分
   */
  calculateEngagementScore(stats) {
    if (stats.total === 0) return 0

    const likeRate = stats.likes / stats.total
    const shareRate = stats.shares / stats.total
    const commentRate = stats.comments / stats.total
    const triedRate = stats.tried / stats.total

    // 加权计算参与度
    const engagementScore = (
      likeRate * 0.2 +
      shareRate * 0.3 +
      commentRate * 0.3 +
      triedRate * 0.2
    ) * 100

    return Math.round(engagementScore * 10) / 10
  }

  /**
   * 异步处理反馈分析
   * @param {RecommendationFeedback} feedback 反馈对象
   */
  async processFeedbackAsync(feedback) {
    try {
      // 更新推荐算法权重
      await this.updateAlgorithmWeights(feedback)
      
      // 更新用户偏好模型
      await this.updateUserPreferences(feedback)
      
      // 触发相关推荐重新计算
      await this.triggerRecommendationUpdate(feedback.userId, feedback.recommendationId)
      
      console.log(`反馈处理完成: ${feedback.id}`)
    } catch (error) {
      console.error('异步处理反馈失败:', error)
    }
  }

  /**
   * 更新算法权重
   * @param {RecommendationFeedback} feedback 反馈对象
   */
  async updateAlgorithmWeights(feedback) {
    // 根据反馈调整推荐算法的权重
    const weight = feedback.getFeedbackWeight()
    const sentiment = feedback.getSentiment()
    
    // 这里应该更新推荐算法的权重配置
    // 例如：如果用户对某类食材反馈很好，增加该类食材的推荐权重
    console.log(`更新算法权重: 反馈ID=${feedback.id}, 权重=${weight}, 情感=${sentiment.sentiment}`)
  }

  /**
   * 更新用户偏好
   * @param {RecommendationFeedback} feedback 反馈对象
   */
  async updateUserPreferences(feedback) {
    // 根据反馈更新用户偏好模型
    const keywords = feedback.extractKeywords()
    const sentiment = feedback.getSentiment()
    
    // 这里应该更新用户偏好数据
    console.log(`更新用户偏好: 用户ID=${feedback.userId}, 关键词=${keywords.join(',')}, 情感=${sentiment.sentiment}`)
  }

  /**
   * 触发推荐更新
   * @param {string} userId 用户ID
   * @param {string} recommendationId 推荐ID
   */
  async triggerRecommendationUpdate(userId, recommendationId) {
    // 触发相关推荐的重新计算
    console.log(`触发推荐更新: 用户ID=${userId}, 推荐ID=${recommendationId}`)
  }

  /**
   * 保存反馈到云数据库
   * @param {RecommendationFeedback} feedback 反馈对象
   * @returns {RecommendationFeedback} 保存后的反馈对象
   */
  async saveFeedback(feedback) {
    try {
      // 调用云函数保存反馈
      const result = await wx.cloud.callFunction({
        name: 'feedback',
        data: {
          action: 'submitFeedback',
          data: feedback.toDocument()
        }
      })

      if (result.result.success) {
        feedback.id = result.result.data.feedbackId
        console.log('反馈保存成功:', feedback.id)
        return feedback
      } else {
        throw new Error(result.result.message || '保存失败')
      }
    } catch (error) {
      console.error('保存反馈失败:', error)
      throw error
    }
  }

  /**
   * 模拟数据库操作 - 根据ID获取反馈
   * @param {string} feedbackId 反馈ID
   * @returns {RecommendationFeedback} 反馈对象
   */
  async getFeedbackById(feedbackId) {
    // 模拟数据库查询操作
    console.log('从数据库获取反馈:', feedbackId)
    
    // 这里应该是实际的数据库查询操作
    // 暂时返回null表示未找到
    return null
  }

  /**
   * 查询反馈数据
   * @param {Object} query 查询条件
   * @param {Object} options 查询选项
   * @returns {Array} 反馈列表
   */
  async queryFeedbacks(query, options = {}) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'feedback',
        data: {
          action: 'getFeedbackHistory',
          data: {
            userId: query.userId,
            feedbackType: query.feedbackType,
            dateRange: query.createdAt ? {
              start: query.createdAt.$gte,
              end: query.createdAt.$lte
            } : null,
            limit: options.limit || 20,
            skip: options.offset || 0
          }
        }
      })

      if (result.result.success) {
        return result.result.data.feedbacks.map(f => RecommendationFeedback.fromDocument(f))
      } else {
        console.error('查询反馈失败:', result.result.message)
        return []
      }
    } catch (error) {
      console.error('查询反馈失败:', error)
      return []
    }
  }

  /**
   * 统计反馈数量
   * @param {Object} query 查询条件
   * @returns {number} 反馈数量
   */
  async countFeedbacks(query) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'feedback',
        data: {
          action: 'getFeedbackHistory',
          data: {
            userId: query.userId,
            feedbackType: query.feedbackType,
            dateRange: query.createdAt ? {
              start: query.createdAt.$gte,
              end: query.createdAt.$lte
            } : null,
            limit: 1000 // 获取大量数据来统计
          }
        }
      })

      if (result.result.success) {
        return result.result.data.total
      } else {
        console.error('统计反馈失败:', result.result.message)
        return 0
      }
    } catch (error) {
      console.error('统计反馈失败:', error)
      return 0
    }
  }
}

module.exports = FeedbackService