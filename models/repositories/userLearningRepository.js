/**
 * 用户学习数据访问层
 * User Learning Repository
 */

const UserLearningProgress = require('../UserLearningProgress');
const UserCollection = require('../UserCollection');

class UserLearningRepository {
  constructor(db) {
    this.db = db;
    this.progressCollection = 'user_learning_progress';
    this.collectionsCollection = 'user_collections';
  }

  // ========== 学习进度管理 ==========

  /**
   * 创建或更新学习进度
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @param {number} progress 阅读进度
   * @param {number} readingTime 阅读时间
   * @returns {Promise<Object>} 操作结果
   */
  async updateProgress(userId, articleId, progress, readingTime = 0) {
    try {
      // 先查找是否已存在记录
      const existingResult = await this.db.collection(this.progressCollection)
        .where({
          userId: userId,
          articleId: articleId
        })
        .get();

      let progressRecord;

      if (existingResult.data.length > 0) {
        // 更新现有记录
        progressRecord = UserLearningProgress.fromDocument(existingResult.data[0]);
        progressRecord.updateProgress(progress, readingTime);

        await this.db.collection(this.progressCollection)
          .doc(existingResult.data[0]._id)
          .update({
            data: progressRecord.toDocument()
          });
      } else {
        // 创建新记录
        progressRecord = new UserLearningProgress({
          userId: userId,
          articleId: articleId,
          progress: progress,
          readingTime: readingTime
        });

        if (progress >= 100) {
          progressRecord.markAsCompleted();
        }

        const result = await this.db.collection(this.progressCollection).add({
          data: progressRecord.toDocument()
        });

        progressRecord._id = result._id;
      }

      return {
        success: true,
        progress: progressRecord
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 获取用户的学习进度
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 查询结果
   */
  async getProgress(userId, articleId) {
    try {
      const result = await this.db.collection(this.progressCollection)
        .where({
          userId: userId,
          articleId: articleId
        })
        .get();

      if (result.data.length > 0) {
        const progress = UserLearningProgress.fromDocument(result.data[0]);
        return {
          success: true,
          progress: progress
        };
      } else {
        return {
          success: true,
          progress: null
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 获取用户的所有学习进度
   * @param {string} userId 用户ID
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 查询结果
   */
  async getUserProgress(userId, options = {}) {
    try {
      const {
        status = null, // 'completed' | 'in_progress' | 'not_started'
        limit = 50,
        offset = 0,
        sortBy = 'lastReadAt',
        sortOrder = 'desc'
      } = options;

      let query = this.db.collection(this.progressCollection)
        .where('userId', '==', userId);

      // 根据状态筛选
      if (status === 'completed') {
        query = query.where('isCompleted', '==', true);
      } else if (status === 'in_progress') {
        query = query.where('progress', '>', 0).where('isCompleted', '==', false);
      } else if (status === 'not_started') {
        query = query.where('progress', '==', 0);
      }

      // 排序和分页
      query = query.orderBy(sortBy, sortOrder);
      if (offset > 0) {
        query = query.skip(offset);
      }
      query = query.limit(limit);

      const result = await query.get();
      const progressList = result.data.map(doc => UserLearningProgress.fromDocument(doc));

      return {
        success: true,
        progressList: progressList,
        total: result.data.length
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 获取学习统计信息
   * @param {string} userId 用户ID
   * @returns {Promise<Object>} 统计结果
   */
  async getLearningStats(userId) {
    try {
      const result = await this.db.collection(this.progressCollection)
        .where('userId', '==', userId)
        .get();

      const progressList = result.data.map(doc => UserLearningProgress.fromDocument(doc));

      const stats = {
        totalArticles: progressList.length,
        completedArticles: progressList.filter(p => p.isCompleted).length,
        inProgressArticles: progressList.filter(p => p.progress > 0 && !p.isCompleted).length,
        totalReadingTime: progressList.reduce((sum, p) => sum + p.readingTime, 0),
        averageProgress: progressList.length > 0 
          ? progressList.reduce((sum, p) => sum + p.progress, 0) / progressList.length 
          : 0
      };

      return {
        success: true,
        stats: stats
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // ========== 收藏管理 ==========

  /**
   * 收藏文章
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @param {Object} options 收藏选项
   * @returns {Promise<Object>} 操作结果
   */
  async collectArticle(userId, articleId, options = {}) {
    try {
      const {
        collectionName = 'default',
        tags = [],
        notes = '',
        isPublic = false
      } = options;

      // 检查是否已收藏
      const existingResult = await this.db.collection(this.collectionsCollection)
        .where({
          userId: userId,
          articleId: articleId
        })
        .get();

      if (existingResult.data.length > 0) {
        return {
          success: false,
          error: '文章已收藏'
        };
      }

      // 创建收藏记录
      const collection = new UserCollection({
        userId: userId,
        articleId: articleId,
        collectionName: collectionName,
        tags: tags,
        notes: notes,
        isPublic: isPublic
      });

      const result = await this.db.collection(this.collectionsCollection).add({
        data: collection.toDocument()
      });

      collection._id = result._id;

      return {
        success: true,
        collection: collection
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 取消收藏文章
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 操作结果
   */
  async uncollectArticle(userId, articleId) {
    try {
      const result = await this.db.collection(this.collectionsCollection)
        .where({
          userId: userId,
          articleId: articleId
        })
        .get();

      if (result.data.length === 0) {
        return {
          success: false,
          error: '收藏记录不存在'
        };
      }

      await this.db.collection(this.collectionsCollection)
        .doc(result.data[0]._id)
        .remove();

      return {
        success: true
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 检查文章是否已收藏
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 查询结果
   */
  async isArticleCollected(userId, articleId) {
    try {
      const result = await this.db.collection(this.collectionsCollection)
        .where({
          userId: userId,
          articleId: articleId
        })
        .get();

      return {
        success: true,
        isCollected: result.data.length > 0,
        collection: result.data.length > 0 ? UserCollection.fromDocument(result.data[0]) : null
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 获取用户收藏列表
   * @param {string} userId 用户ID
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 查询结果
   */
  async getUserCollections(userId, options = {}) {
    try {
      const {
        collectionName = null,
        tags = [],
        limit = 50,
        offset = 0,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = options;

      let query = this.db.collection(this.collectionsCollection)
        .where('userId', '==', userId);

      // 根据收藏夹筛选
      if (collectionName) {
        query = query.where('collectionName', '==', collectionName);
      }

      // 根据标签筛选
      if (tags.length > 0) {
        query = query.where('tags', 'array-contains-any', tags);
      }

      // 排序和分页
      query = query.orderBy(sortBy, sortOrder);
      if (offset > 0) {
        query = query.skip(offset);
      }
      query = query.limit(limit);

      const result = await query.get();
      const collections = result.data.map(doc => UserCollection.fromDocument(doc));

      return {
        success: true,
        collections: collections,
        total: result.data.length
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 获取用户的收藏夹列表
   * @param {string} userId 用户ID
   * @returns {Promise<Object>} 查询结果
   */
  async getUserCollectionNames(userId) {
    try {
      const result = await this.db.collection(this.collectionsCollection)
        .where('userId', '==', userId)
        .get();

      const collectionNames = [...new Set(result.data.map(doc => doc.collectionName))];
      const collectionStats = {};

      collectionNames.forEach(name => {
        collectionStats[name] = result.data.filter(doc => doc.collectionName === name).length;
      });

      return {
        success: true,
        collectionNames: collectionNames,
        collectionStats: collectionStats
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 更新收藏信息
   * @param {string} userId 用户ID
   * @param {string} articleId 文章ID
   * @param {Object} updateData 更新数据
   * @returns {Promise<Object>} 更新结果
   */
  async updateCollection(userId, articleId, updateData) {
    try {
      const existingResult = await this.db.collection(this.collectionsCollection)
        .where({
          userId: userId,
          articleId: articleId
        })
        .get();

      if (existingResult.data.length === 0) {
        return {
          success: false,
          error: '收藏记录不存在'
        };
      }

      const collection = UserCollection.fromDocument(existingResult.data[0]);
      
      // 更新数据
      if (updateData.collectionName !== undefined) {
        collection.setCollection(updateData.collectionName);
      }
      if (updateData.notes !== undefined) {
        collection.updateNotes(updateData.notes);
      }
      if (updateData.isPublic !== undefined) {
        collection.setPublic(updateData.isPublic);
      }
      if (updateData.tags !== undefined) {
        collection.tags = updateData.tags;
        collection.updatedAt = new Date();
      }

      await this.db.collection(this.collectionsCollection)
        .doc(existingResult.data[0]._id)
        .update({
          data: collection.toDocument()
        });

      return {
        success: true,
        collection: collection
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = UserLearningRepository;