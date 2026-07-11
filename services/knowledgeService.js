/**
 * 知识管理服务
 * Knowledge Management Service
 */

class KnowledgeService {
  constructor() {
    this.cloudFunctionName = 'knowledge';
  }

  /**
   * 调用云函数
   * @param {string} action 操作类型
   * @param {Object} data 数据
   * @returns {Promise<Object>} 调用结果
   */
  async callCloudFunction(action, data = {}) {
    try {
      const result = await wx.cloud.callFunction({
        name: this.cloudFunctionName,
        data: {
          action: action,
          data: data
        }
      });

      return result.result;
    } catch (error) {
      console.error('Knowledge service error:', error);
      return {
        success: false,
        error: error.message || '网络请求失败'
      };
    }
  }

  // ========== 文章管理 ==========

  /**
   * 创建知识文章
   * @param {Object} articleData 文章数据
   * @returns {Promise<Object>} 创建结果
   */
  async createArticle(articleData) {
    return await this.callCloudFunction('createArticle', {
      article: articleData
    });
  }

  /**
   * 获取文章详情
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 文章详情
   */
  async getArticle(articleId) {
    return await this.callCloudFunction('getArticle', {
      articleId: articleId
    });
  }

  /**
   * 获取文章列表
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 文章列表
   */
  async getArticles(options = {}) {
    return await this.callCloudFunction('getArticles', options);
  }

  /**
   * 搜索文章
   * @param {string} keyword 搜索关键词
   * @param {Object} options 搜索选项
   * @returns {Promise<Object>} 搜索结果
   */
  async searchArticles(keyword, options = {}) {
    return await this.callCloudFunction('searchArticles', {
      keyword: keyword,
      ...options
    });
  }

  /**
   * 更新文章
   * @param {string} articleId 文章ID
   * @param {Object} updateData 更新数据
   * @returns {Promise<Object>} 更新结果
   */
  async updateArticle(articleId, updateData) {
    return await this.callCloudFunction('updateArticle', {
      articleId: articleId,
      updateData: updateData
    });
  }

  /**
   * 删除文章
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 删除结果
   */
  async deleteArticle(articleId) {
    return await this.callCloudFunction('deleteArticle', {
      articleId: articleId
    });
  }

  /**
   * 发布文章
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 发布结果
   */
  async publishArticle(articleId) {
    return await this.callCloudFunction('publishArticle', {
      articleId: articleId
    });
  }

  /**
   * 取消发布文章
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 取消发布结果
   */
  async unpublishArticle(articleId) {
    return await this.callCloudFunction('unpublishArticle', {
      articleId: articleId
    });
  }

  // ========== 分类管理 ==========

  /**
   * 创建分类
   * @param {Object} categoryData 分类数据
   * @returns {Promise<Object>} 创建结果
   */
  async createCategory(categoryData) {
    return await this.callCloudFunction('createCategory', {
      category: categoryData
    });
  }

  /**
   * 获取分类列表
   * @param {boolean} activeOnly 是否只获取活跃分类
   * @returns {Promise<Object>} 分类列表
   */
  async getCategories(activeOnly = true) {
    return await this.callCloudFunction('getCategories', {
      activeOnly: activeOnly
    });
  }

  /**
   * 获取分类详情
   * @param {string} categoryId 分类ID
   * @returns {Promise<Object>} 分类详情
   */
  async getCategory(categoryId) {
    return await this.callCloudFunction('getCategory', {
      categoryId: categoryId
    });
  }

  /**
   * 更新分类
   * @param {string} categoryId 分类ID
   * @param {Object} updateData 更新数据
   * @returns {Promise<Object>} 更新结果
   */
  async updateCategory(categoryId, updateData) {
    return await this.callCloudFunction('updateCategory', {
      categoryId: categoryId,
      updateData: updateData
    });
  }

  // ========== 统计和查询 ==========

  /**
   * 获取知识库统计信息
   * @returns {Promise<Object>} 统计信息
   */
  async getKnowledgeStats() {
    return await this.callCloudFunction('getKnowledgeStats');
  }

  /**
   * 获取热门文章
   * @param {number} limit 限制数量
   * @returns {Promise<Object>} 热门文章列表
   */
  async getPopularArticles(limit = 10) {
    return await this.callCloudFunction('getPopularArticles', {
      limit: limit
    });
  }

  /**
   * 获取最新文章
   * @param {number} limit 限制数量
   * @returns {Promise<Object>} 最新文章列表
   */
  async getLatestArticles(limit = 10) {
    return await this.callCloudFunction('getLatestArticles', {
      limit: limit
    });
  }

  /**
   * 根据分类获取文章
   * @param {string} category 分类
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 文章列表
   */
  async getArticlesByCategory(category, options = {}) {
    return await this.callCloudFunction('getArticlesByCategory', {
      category: category,
      ...options
    });
  }

  /**
   * 根据标签获取文章
   * @param {Array} tags 标签数组
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 文章列表
   */
  async getArticlesByTags(tags, options = {}) {
    return await this.callCloudFunction('getArticlesByTags', {
      tags: tags,
      ...options
    });
  }

  /**
   * 根据难度获取文章
   * @param {string} difficulty 难度级别
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 文章列表
   */
  async getArticlesByDifficulty(difficulty, options = {}) {
    return await this.callCloudFunction('getArticlesByDifficulty', {
      difficulty: difficulty,
      ...options
    });
  }

  // ========== 学习进度管理 ==========

  /**
   * 更新学习进度
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @param {number} progress 阅读进度(0-100)
   * @param {number} readingTime 阅读时间(秒)
   * @returns {Promise<Object>} 更新结果
   */
  async updateProgress(userId, articleId, progress, readingTime = 0) {
    return await this.callCloudFunction('updateProgress', {
      userId: userId,
      articleId: articleId,
      progress: progress,
      readingTime: readingTime
    });
  }

  /**
   * 获取学习进度
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 学习进度
   */
  async getProgress(userId, articleId) {
    return await this.callCloudFunction('getProgress', {
      userId: userId,
      articleId: articleId
    });
  }

  /**
   * 获取用户学习进度列表
   * @param {string} userId 用户ID
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 学习进度列表
   */
  async getUserProgress(userId, options = {}) {
    return await this.callCloudFunction('getUserProgress', {
      userId: userId,
      ...options
    });
  }

  /**
   * 获取学习统计信息
   * @param {string} userId 用户ID
   * @returns {Promise<Object>} 学习统计
   */
  async getLearningStats(userId) {
    return await this.callCloudFunction('getLearningStats', {
      userId: userId
    });
  }

  // ========== 收藏管理 ==========

  /**
   * 收藏文章
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @param {Object} options 收藏选项
   * @returns {Promise<Object>} 收藏结果
   */
  async collectArticle(userId, articleId, options = {}) {
    return await this.callCloudFunction('collectArticle', {
      userId: userId,
      articleId: articleId,
      ...options
    });
  }

  /**
   * 取消收藏文章
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 取消收藏结果
   */
  async uncollectArticle(userId, articleId) {
    return await this.callCloudFunction('uncollectArticle', {
      userId: userId,
      articleId: articleId
    });
  }

  /**
   * 检查文章是否已收藏
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 收藏状态
   */
  async isArticleCollected(userId, articleId) {
    return await this.callCloudFunction('isArticleCollected', {
      userId: userId,
      articleId: articleId
    });
  }

  /**
   * 获取用户收藏列表
   * @param {string} userId 用户ID
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 收藏列表
   */
  async getUserCollections(userId, options = {}) {
    return await this.callCloudFunction('getUserCollections', {
      userId: userId,
      ...options
    });
  }

  // ========== 推荐系统 ==========

  /**
   * 获取个性化推荐
   * @param {string} userId 用户ID
   * @param {Object} options 推荐选项
   * @returns {Promise<Object>} 推荐列表
   */
  async getPersonalizedRecommendations(userId, options = {}) {
    return await this.callCloudFunction('getPersonalizedRecommendations', {
      userId: userId,
      ...options
    });
  }

  /**
   * 获取相关文章
   * @param {string} articleId 文章ID
   * @param {number} limit 限制数量
   * @returns {Promise<Object>} 相关文章列表
   */
  async getRelatedArticles(articleId, limit = 5) {
    return await this.callCloudFunction('getRelatedArticles', {
      articleId: articleId,
      limit: limit
    });
  }

  /**
   * 记录文章阅读行为
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @param {Object} behavior 行为数据
   * @returns {Promise<Object>} 记录结果
   */
  async recordReadingBehavior(userId, articleId, behavior = {}) {
    return await this.callCloudFunction('recordReadingBehavior', {
      userId: userId,
      articleId: articleId,
      behavior: behavior
    });
  }
}

// 创建单例实例
const knowledgeService = new KnowledgeService();

module.exports = knowledgeService;