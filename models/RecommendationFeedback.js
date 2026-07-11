// models/RecommendationFeedback.js
// 推荐反馈数据模型

/**
 * 推荐反馈数据模型
 * 用于收集和管理用户对推荐内容的反馈
 */
class RecommendationFeedback {
  constructor(data = {}) {
    // 基本信息
    this.id = data.id || null
    this.userId = data.userId || '' // 用户ID
    this.recommendationId = data.recommendationId || '' // 推荐ID
    this.recommendationType = data.recommendationType || 'dish' // 推荐类型: dish, meal, daily
    
    // 反馈类型
    this.feedbackType = data.feedbackType || 'like' // like, comment, share, rating, tried
    
    // 反馈内容
    this.liked = data.liked !== undefined ? data.liked : false // 是否点赞
    this.rating = data.rating || null // 评分 1-5
    this.comment = data.comment || '' // 评论内容
    this.shared = data.shared !== undefined ? data.shared : false // 是否分享
    this.tried = data.tried !== undefined ? data.tried : false // 是否尝试制作
    
    // 详细反馈
    this.tasteRating = data.tasteRating || null // 口味评分 1-5
    this.difficultyRating = data.difficultyRating || null // 难度评分 1-5
    this.nutritionRating = data.nutritionRating || null // 营养评分 1-5
    this.satisfactionRating = data.satisfactionRating || null // 满意度评分 1-5
    
    // 改进建议
    this.improvements = data.improvements || [] // 改进建议标签
    this.customSuggestion = data.customSuggestion || '' // 自定义建议
    
    // 使用情况
    this.actualIngredients = data.actualIngredients || [] // 实际使用的食材
    this.modifications = data.modifications || [] // 做出的修改
    this.cookingTime = data.cookingTime || null // 实际烹饪时间
    
    // 情感反馈
    this.mood = data.mood || null // 制作时的心情: happy, neutral, disappointed, frustrated
    this.willTryAgain = data.willTryAgain !== undefined ? data.willTryAgain : null // 是否会再次尝试
    this.wouldRecommend = data.wouldRecommend !== undefined ? data.wouldRecommend : null // 是否会推荐给他人
    
    // 系统字段
    this.deviceInfo = data.deviceInfo || {} // 设备信息
    this.location = data.location || null // 地理位置
    this.sessionId = data.sessionId || '' // 会话ID
    this.createdAt = data.createdAt || new Date()
    this.updatedAt = data.updatedAt || new Date()
    this.version = data.version || 1
  }

  /**
   * 转换为数据库存储格式
   */
  toDocument() {
    return {
      userId: this.userId,
      recommendationId: this.recommendationId,
      recommendationType: this.recommendationType,
      feedbackType: this.feedbackType,
      liked: this.liked,
      rating: this.rating,
      comment: this.comment,
      shared: this.shared,
      tried: this.tried,
      tasteRating: this.tasteRating,
      difficultyRating: this.difficultyRating,
      nutritionRating: this.nutritionRating,
      satisfactionRating: this.satisfactionRating,
      improvements: this.improvements,
      customSuggestion: this.customSuggestion,
      actualIngredients: this.actualIngredients,
      modifications: this.modifications,
      cookingTime: this.cookingTime,
      mood: this.mood,
      willTryAgain: this.willTryAgain,
      wouldRecommend: this.wouldRecommend,
      deviceInfo: this.deviceInfo,
      location: this.location,
      sessionId: this.sessionId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      version: this.version
    }
  }

  /**
   * 从数据库文档创建反馈实例
   */
  static fromDocument(doc) {
    return new RecommendationFeedback({
      id: doc._id,
      ...doc
    })
  }

  /**
   * 更新点赞状态
   * @param {boolean} liked 是否点赞
   */
  updateLike(liked) {
    this.liked = liked
    this.feedbackType = 'like'
    this.updatedAt = new Date()
    this.version += 1
  }

  /**
   * 添加评论
   * @param {string} comment 评论内容
   */
  addComment(comment) {
    if (!comment || comment.trim().length === 0) {
      throw new Error('评论内容不能为空')
    }
    
    this.comment = comment.trim()
    this.feedbackType = 'comment'
    this.updatedAt = new Date()
    this.version += 1
  }

  /**
   * 更新分享状态
   * @param {boolean} shared 是否分享
   */
  updateShare(shared) {
    this.shared = shared
    if (shared) {
      this.feedbackType = 'share'
    }
    this.updatedAt = new Date()
    this.version += 1
  }

  /**
   * 添加评分
   * @param {number} rating 总体评分 1-5
   * @param {Object} detailedRatings 详细评分
   */
  addRating(rating, detailedRatings = {}) {
    if (!rating || rating < 1 || rating > 5) {
      throw new Error('评分必须在1-5之间')
    }
    
    this.rating = rating
    this.feedbackType = 'rating'
    
    // 更新详细评分
    if (detailedRatings.taste) this.tasteRating = detailedRatings.taste
    if (detailedRatings.difficulty) this.difficultyRating = detailedRatings.difficulty
    if (detailedRatings.nutrition) this.nutritionRating = detailedRatings.nutrition
    if (detailedRatings.satisfaction) this.satisfactionRating = detailedRatings.satisfaction
    
    this.updatedAt = new Date()
    this.version += 1
  }

  /**
   * 记录尝试制作
   * @param {Object} triedData 尝试数据
   */
  recordTried(triedData = {}) {
    this.tried = true
    this.feedbackType = 'tried'
    
    if (triedData.actualIngredients) {
      this.actualIngredients = triedData.actualIngredients
    }
    
    if (triedData.modifications) {
      this.modifications = triedData.modifications
    }
    
    if (triedData.cookingTime) {
      this.cookingTime = triedData.cookingTime
    }
    
    if (triedData.mood) {
      this.mood = triedData.mood
    }
    
    this.updatedAt = new Date()
    this.version += 1
  }

  /**
   * 添加改进建议
   * @param {Array} improvements 改进建议标签
   * @param {string} customSuggestion 自定义建议
   */
  addImprovements(improvements = [], customSuggestion = '') {
    this.improvements = improvements
    this.customSuggestion = customSuggestion.trim()
    this.updatedAt = new Date()
    this.version += 1
  }

  /**
   * 获取反馈摘要
   */
  getSummary() {
    return {
      id: this.id,
      userId: this.userId,
      recommendationId: this.recommendationId,
      liked: this.liked,
      rating: this.rating,
      hasComment: this.comment.length > 0,
      shared: this.shared,
      tried: this.tried,
      overallSatisfaction: this.calculateOverallSatisfaction(),
      createdAt: this.createdAt
    }
  }

  /**
   * 计算总体满意度
   */
  calculateOverallSatisfaction() {
    const ratings = [
      this.rating,
      this.tasteRating,
      this.difficultyRating,
      this.nutritionRating,
      this.satisfactionRating
    ].filter(r => r !== null && r !== undefined)
    
    if (ratings.length === 0) return null
    
    const average = ratings.reduce((sum, r) => sum + r, 0) / ratings.length
    return Math.round(average * 10) / 10
  }

  /**
   * 获取反馈权重（用于算法优化）
   */
  getFeedbackWeight() {
    let weight = 1.0
    
    // 尝试制作的反馈权重更高
    if (this.tried) weight *= 2.0
    
    // 有详细评分的权重更高
    const detailedRatings = [
      this.tasteRating,
      this.difficultyRating,
      this.nutritionRating,
      this.satisfactionRating
    ].filter(r => r !== null).length
    
    if (detailedRatings > 0) {
      weight *= (1 + detailedRatings * 0.2)
    }
    
    // 有评论的权重更高
    if (this.comment.length > 0) {
      weight *= 1.3
    }
    
    // 根据用户活跃度调整权重（这里简化处理）
    if (this.shared) weight *= 1.2
    
    return Math.min(weight, 5.0) // 最大权重限制为5.0
  }

  /**
   * 获取情感倾向
   */
  getSentiment() {
    let sentiment = 'neutral'
    let confidence = 0.5
    
    // 基于评分判断情感
    if (this.rating) {
      if (this.rating >= 4) {
        sentiment = 'positive'
        confidence = 0.7 + (this.rating - 4) * 0.3
      } else if (this.rating <= 2) {
        sentiment = 'negative'
        confidence = 0.7 + (2 - this.rating) * 0.3
      }
    }
    
    // 基于点赞状态调整
    if (this.liked) {
      sentiment = sentiment === 'negative' ? 'neutral' : 'positive'
      confidence = Math.max(confidence, 0.6)
    }
    
    // 基于心情调整
    if (this.mood) {
      switch (this.mood) {
        case 'happy':
          sentiment = 'positive'
          confidence = Math.max(confidence, 0.8)
          break
        case 'disappointed':
        case 'frustrated':
          sentiment = 'negative'
          confidence = Math.max(confidence, 0.8)
          break
      }
    }
    
    return { sentiment, confidence }
  }

  /**
   * 提取关键词（用于文本分析）
   */
  extractKeywords() {
    const keywords = []
    
    // 从评论中提取关键词
    if (this.comment) {
      // 简单的中文分词，按常见词汇分割
      const commonWords = ['很', '非常', '特别', '比较', '还是', '就是', '这个', '那个', '可以', '应该', '需要', '觉得', '感觉']
      const commentText = this.comment
        .replace(/[，。！？；：""''（）【】]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 1 && !commonWords.includes(word))
      
      // 尝试提取有意义的词组
      const meaningfulPhrases = []
      for (let i = 0; i < commentText.length - 1; i++) {
        const phrase = commentText[i] + commentText[i + 1]
        if (phrase.length >= 2) {
          meaningfulPhrases.push(phrase)
        }
      }
      
      keywords.push(...commentText)
      keywords.push(...meaningfulPhrases)
    }
    
    // 从改进建议中提取
    keywords.push(...this.improvements)
    
    // 从自定义建议中提取
    if (this.customSuggestion) {
      const suggestionWords = this.customSuggestion
        .replace(/[，。！？；：""''（）【】]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 1)
      
      keywords.push(...suggestionWords)
    }
    
    // 去重并返回
    return [...new Set(keywords)]
  }

  /**
   * 验证反馈数据
   */
  validate() {
    const errors = []
    
    // 必填字段验证
    if (!this.userId || this.userId.trim().length === 0) {
      errors.push('用户ID不能为空')
    }
    
    if (!this.recommendationId || this.recommendationId.trim().length === 0) {
      errors.push('推荐ID不能为空')
    }
    
    // 评分验证
    if (this.rating !== null && (this.rating < 1 || this.rating > 5)) {
      errors.push('评分必须在1-5之间')
    }
    
    const detailedRatings = [
      { name: '口味评分', value: this.tasteRating },
      { name: '难度评分', value: this.difficultyRating },
      { name: '营养评分', value: this.nutritionRating },
      { name: '满意度评分', value: this.satisfactionRating }
    ]
    
    detailedRatings.forEach(({ name, value }) => {
      if (value !== null && (value < 1 || value > 5)) {
        errors.push(`${name}必须在1-5之间`)
      }
    })
    
    // 评论长度验证
    if (this.comment && this.comment.length > 500) {
      errors.push('评论内容不能超过500字符')
    }
    
    // 自定义建议长度验证
    if (this.customSuggestion && this.customSuggestion.length > 200) {
      errors.push('自定义建议不能超过200字符')
    }
    
    // 烹饪时间验证
    if (this.cookingTime !== null && (this.cookingTime < 0 || this.cookingTime > 300)) {
      errors.push('烹饪时间应在0-300分钟之间')
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 更新反馈信息
   * @param {Object} updateData 更新数据
   */
  update(updateData) {
    const allowedFields = [
      'liked', 'rating', 'comment', 'shared', 'tried',
      'tasteRating', 'difficultyRating', 'nutritionRating', 'satisfactionRating',
      'improvements', 'customSuggestion', 'actualIngredients', 'modifications',
      'cookingTime', 'mood', 'willTryAgain', 'wouldRecommend'
    ]
    
    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        this[field] = updateData[field]
      }
    })
    
    this.updatedAt = new Date()
    this.version += 1
  }

  /**
   * 导出为JSON格式
   */
  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      recommendationId: this.recommendationId,
      feedbackType: this.feedbackType,
      liked: this.liked,
      rating: this.rating,
      comment: this.comment,
      shared: this.shared,
      tried: this.tried,
      overallSatisfaction: this.calculateOverallSatisfaction(),
      sentiment: this.getSentiment(),
      weight: this.getFeedbackWeight(),
      keywords: this.extractKeywords(),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    }
  }

  /**
   * 生成反馈报告
   */
  generateReport() {
    const summary = this.getSummary()
    const sentiment = this.getSentiment()
    
    return {
      basic: summary,
      detailed: {
        ratings: {
          overall: this.rating,
          taste: this.tasteRating,
          difficulty: this.difficultyRating,
          nutrition: this.nutritionRating,
          satisfaction: this.satisfactionRating
        },
        engagement: {
          liked: this.liked,
          commented: this.comment.length > 0,
          shared: this.shared,
          tried: this.tried
        },
        sentiment: sentiment,
        improvements: this.improvements,
        weight: this.getFeedbackWeight()
      },
      metadata: {
        createdAt: this.createdAt,
        updatedAt: this.updatedAt,
        version: this.version
      }
    }
  }
}

module.exports = RecommendationFeedback