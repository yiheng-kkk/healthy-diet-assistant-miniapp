// cloudfunctions/feedback/index.js
// 反馈处理云函数

const cloud = require('wx-server-sdk')
const FeedbackService = require('../../services/feedbackService')
const FeedbackOptimizationService = require('../../services/feedbackOptimizationService')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const feedbackService = new FeedbackService()
const optimizationService = new FeedbackOptimizationService()

/**
 * 云函数入口函数
 */
exports.main = async (event, context) => {
  const { action, data } = event
  
  try {
    switch (action) {
      case 'submitFeedback':
        return await submitFeedback(data)
      
      case 'updateFeedback':
        return await updateFeedback(data)
      
      case 'getFeedbackHistory':
        return await getFeedbackHistory(data)
      
      case 'getFeedbackStats':
        return await getFeedbackStats(data)
      
      case 'analyzeFeedbackTrends':
        return await analyzeFeedbackTrends(data)
      
      case 'optimizeAlgorithm':
        return await optimizeAlgorithm(data)
      
      default:
        return {
          success: false,
          message: '未知的操作类型',
          code: 'UNKNOWN_ACTION'
        }
    }
  } catch (error) {
    console.error('云函数执行失败:', error)
    return {
      success: false,
      message: '服务器内部错误',
      error: error.message,
      code: 'INTERNAL_ERROR'
    }
  }
}

/**
 * 提交用户反馈
 * @param {Object} data 反馈数据
 */
async function submitFeedback(data) {
  try {
    const { userId, recommendationId, feedbackType, ...feedbackData } = data
    
    // 验证必要参数
    if (!userId || !recommendationId || !feedbackType) {
      return {
        success: false,
        message: '缺少必要参数',
        code: 'MISSING_PARAMS'
      }
    }

    // 检查是否已存在反馈
    const existingFeedback = await db.collection('recommendation_feedbacks')
      .where({
        userId: userId,
        recommendationId: recommendationId,
        feedbackType: feedbackType
      })
      .get()

    let result
    if (existingFeedback.data.length > 0) {
      // 更新现有反馈
      const feedbackId = existingFeedback.data[0]._id
      result = await db.collection('recommendation_feedbacks')
        .doc(feedbackId)
        .update({
          data: {
            ...feedbackData,
            updatedAt: new Date()
          }
        })
      
      result.feedbackId = feedbackId
    } else {
      // 创建新反馈
      result = await db.collection('recommendation_feedbacks')
        .add({
          data: {
            userId,
            recommendationId,
            feedbackType,
            ...feedbackData,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        })
      
      result.feedbackId = result._id
    }

    // 异步触发算法优化
    setTimeout(() => {
      optimizeAlgorithm({ userId }).catch(console.error)
    }, 1000)

    return {
      success: true,
      message: '反馈提交成功',
      data: {
        feedbackId: result.feedbackId,
        isUpdate: existingFeedback.data.length > 0
      }
    }
  } catch (error) {
    console.error('提交反馈失败:', error)
    return {
      success: false,
      message: '提交反馈失败',
      error: error.message,
      code: 'SUBMIT_FAILED'
    }
  }
}

/**
 * 更新反馈
 * @param {Object} data 更新数据
 */
async function updateFeedback(data) {
  try {
    const { feedbackId, ...updateData } = data
    
    if (!feedbackId) {
      return {
        success: false,
        message: '缺少反馈ID',
        code: 'MISSING_FEEDBACK_ID'
      }
    }

    const result = await db.collection('recommendation_feedbacks')
      .doc(feedbackId)
      .update({
        data: {
          ...updateData,
          updatedAt: new Date()
        }
      })

    return {
      success: true,
      message: '反馈更新成功',
      data: result
    }
  } catch (error) {
    console.error('更新反馈失败:', error)
    return {
      success: false,
      message: '更新反馈失败',
      error: error.message,
      code: 'UPDATE_FAILED'
    }
  }
}

/**
 * 获取反馈历史
 * @param {Object} data 查询参数
 */
async function getFeedbackHistory(data) {
  try {
    const { userId, limit = 20, skip = 0, feedbackType, dateRange } = data
    
    if (!userId) {
      return {
        success: false,
        message: '缺少用户ID',
        code: 'MISSING_USER_ID'
      }
    }

    // 构建查询条件
    let query = db.collection('recommendation_feedbacks').where({
      userId: userId
    })

    if (feedbackType) {
      query = query.where({
        feedbackType: feedbackType
      })
    }

    if (dateRange) {
      query = query.where({
        createdAt: db.command.gte(new Date(dateRange.start))
          .and(db.command.lte(new Date(dateRange.end)))
      })
    }

    // 执行查询
    const result = await query
      .orderBy('createdAt', 'desc')
      .skip(skip)
      .limit(limit)
      .get()

    // 获取总数
    const countResult = await query.count()

    return {
      success: true,
      data: {
        feedbacks: result.data,
        total: countResult.total,
        hasMore: skip + limit < countResult.total
      }
    }
  } catch (error) {
    console.error('获取反馈历史失败:', error)
    return {
      success: false,
      message: '获取反馈历史失败',
      error: error.message,
      code: 'GET_HISTORY_FAILED'
    }
  }
}

/**
 * 获取反馈统计
 * @param {Object} data 查询参数
 */
async function getFeedbackStats(data) {
  try {
    const { recommendationId } = data
    
    if (!recommendationId) {
      return {
        success: false,
        message: '缺少推荐ID',
        code: 'MISSING_RECOMMENDATION_ID'
      }
    }

    // 获取该推荐的所有反馈
    const feedbacks = await db.collection('recommendation_feedbacks')
      .where({
        recommendationId: recommendationId
      })
      .get()

    // 统计数据
    const stats = {
      total: feedbacks.data.length,
      likes: 0,
      shares: 0,
      comments: 0,
      ratings: [],
      tried: 0,
      averageRating: 0,
      sentimentDistribution: {
        positive: 0,
        neutral: 0,
        negative: 0
      }
    }

    feedbacks.data.forEach(feedback => {
      if (feedback.liked) stats.likes++
      if (feedback.shared) stats.shares++
      if (feedback.comment && feedback.comment.trim().length > 0) stats.comments++
      if (feedback.tried) stats.tried++
      if (feedback.rating) stats.ratings.push(feedback.rating)

      // 简单的情感分析
      let sentiment = 'neutral'
      if (feedback.rating) {
        if (feedback.rating >= 4) sentiment = 'positive'
        else if (feedback.rating <= 2) sentiment = 'negative'
      } else if (feedback.liked) {
        sentiment = 'positive'
      }
      
      stats.sentimentDistribution[sentiment]++
    })

    // 计算平均评分
    if (stats.ratings.length > 0) {
      stats.averageRating = stats.ratings.reduce((sum, r) => sum + r, 0) / stats.ratings.length
      stats.averageRating = Math.round(stats.averageRating * 10) / 10
    }

    return {
      success: true,
      data: stats
    }
  } catch (error) {
    console.error('获取反馈统计失败:', error)
    return {
      success: false,
      message: '获取反馈统计失败',
      error: error.message,
      code: 'GET_STATS_FAILED'
    }
  }
}

/**
 * 分析反馈趋势
 * @param {Object} data 分析参数
 */
async function analyzeFeedbackTrends(data) {
  try {
    const { userId, days = 30 } = data
    
    if (!userId) {
      return {
        success: false,
        message: '缺少用户ID',
        code: 'MISSING_USER_ID'
      }
    }

    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000)

    // 获取时间范围内的反馈
    const feedbacks = await db.collection('recommendation_feedbacks')
      .where({
        userId: userId,
        createdAt: db.command.gte(startDate).and(db.command.lte(endDate))
      })
      .orderBy('createdAt', 'asc')
      .get()

    // 分析趋势
    const trends = analyzeTrendData(feedbacks.data, days)

    return {
      success: true,
      data: trends
    }
  } catch (error) {
    console.error('分析反馈趋势失败:', error)
    return {
      success: false,
      message: '分析反馈趋势失败',
      error: error.message,
      code: 'ANALYZE_TRENDS_FAILED'
    }
  }
}

/**
 * 优化推荐算法
 * @param {Object} data 优化参数
 */
async function optimizeAlgorithm(data) {
  try {
    const { userId } = data
    
    // 执行算法优化
    const result = await optimizationService.optimizeAlgorithm(userId)
    
    return result
  } catch (error) {
    console.error('算法优化失败:', error)
    return {
      success: false,
      message: '算法优化失败',
      error: error.message,
      code: 'OPTIMIZE_FAILED'
    }
  }
}

/**
 * 分析趋势数据
 * @param {Array} feedbacks 反馈数据
 * @param {number} days 天数
 * @returns {Object} 趋势分析结果
 */
function analyzeTrendData(feedbacks, days) {
  const trends = {
    totalFeedbacks: feedbacks.length,
    dailyActivity: {},
    ratingTrend: [],
    sentimentTrend: [],
    engagementTrend: []
  }

  // 按日期分组
  feedbacks.forEach(feedback => {
    const date = feedback.createdAt.toISOString().split('T')[0]
    
    if (!trends.dailyActivity[date]) {
      trends.dailyActivity[date] = {
        count: 0,
        likes: 0,
        ratings: [],
        sentiment: { positive: 0, neutral: 0, negative: 0 }
      }
    }

    const dayData = trends.dailyActivity[date]
    dayData.count++
    if (feedback.liked) dayData.likes++
    if (feedback.rating) dayData.ratings.push(feedback.rating)
    
    // 情感分析
    let sentiment = 'neutral'
    if (feedback.rating) {
      if (feedback.rating >= 4) sentiment = 'positive'
      else if (feedback.rating <= 2) sentiment = 'negative'
    } else if (feedback.liked) {
      sentiment = 'positive'
    }
    
    dayData.sentiment[sentiment]++
  })

  // 生成趋势数据
  Object.keys(trends.dailyActivity).sort().forEach(date => {
    const dayData = trends.dailyActivity[date]
    
    // 评分趋势
    if (dayData.ratings.length > 0) {
      const avgRating = dayData.ratings.reduce((sum, r) => sum + r, 0) / dayData.ratings.length
      trends.ratingTrend.push({ date, rating: avgRating })
    }

    // 情感趋势
    const totalSentiment = dayData.sentiment.positive + dayData.sentiment.neutral + dayData.sentiment.negative
    if (totalSentiment > 0) {
      trends.sentimentTrend.push({
        date,
        positive: dayData.sentiment.positive / totalSentiment,
        neutral: dayData.sentiment.neutral / totalSentiment,
        negative: dayData.sentiment.negative / totalSentiment
      })
    }

    // 参与度趋势
    trends.engagementTrend.push({
      date,
      engagement: dayData.likes / Math.max(dayData.count, 1)
    })
  })

  return trends
}