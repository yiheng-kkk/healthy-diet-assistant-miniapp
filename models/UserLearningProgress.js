/**
 * 用户学习进度数据模型
 * User Learning Progress Data Model
 */

class UserLearningProgress {
  constructor(data = {}) {
    this._id = data._id || null;
    this.userId = data.userId || '';
    this.articleId = data.articleId || '';
    this.progress = data.progress || 0; // 阅读进度百分比 (0-100)
    this.readingTime = data.readingTime || 0; // 实际阅读时间(秒)
    this.isCompleted = data.isCompleted || false;
    this.completedAt = data.completedAt || null;
    this.lastReadAt = data.lastReadAt || new Date();
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  /**
   * 验证学习进度数据
   * @returns {Object} 验证结果
   */
  validate() {
    const errors = [];

    if (!this.userId || this.userId.trim().length === 0) {
      errors.push('用户ID不能为空');
    }

    if (!this.articleId || this.articleId.trim().length === 0) {
      errors.push('文章ID不能为空');
    }

    if (this.progress < 0 || this.progress > 100) {
      errors.push('阅读进度必须在0-100之间');
    }

    if (this.readingTime < 0) {
      errors.push('阅读时间不能为负数');
    }

    return {
      isValid: errors.length === 0,
      errors: errors
    };
  }

  /**
   * 转换为数据库存储格式
   * @returns {Object} 数据库文档
   */
  toDocument() {
    const validation = this.validate();
    if (!validation.isValid) {
      throw new Error(`数据验证失败: ${validation.errors.join(', ')}`);
    }

    return {
      _id: this._id,
      userId: this.userId.trim(),
      articleId: this.articleId.trim(),
      progress: this.progress,
      readingTime: this.readingTime,
      isCompleted: this.isCompleted,
      completedAt: this.completedAt,
      lastReadAt: this.lastReadAt,
      createdAt: this.createdAt,
      updatedAt: new Date()
    };
  }

  /**
   * 从数据库文档创建实例
   * @param {Object} doc 数据库文档
   * @returns {UserLearningProgress} 学习进度实例
   */
  static fromDocument(doc) {
    return new UserLearningProgress(doc);
  }

  /**
   * 更新阅读进度
   * @param {number} progress 新的进度百分比
   * @param {number} readingTime 增加的阅读时间
   */
  updateProgress(progress, readingTime = 0) {
    this.progress = Math.max(0, Math.min(100, progress));
    this.readingTime += readingTime;
    this.lastReadAt = new Date();
    this.updatedAt = new Date();

    // 如果进度达到100%，标记为完成
    if (this.progress >= 100 && !this.isCompleted) {
      this.markAsCompleted();
    }
  }

  /**
   * 标记为已完成
   */
  markAsCompleted() {
    this.isCompleted = true;
    this.progress = 100;
    this.completedAt = new Date();
    this.updatedAt = new Date();
  }

  /**
   * 重置学习进度
   */
  reset() {
    this.progress = 0;
    this.readingTime = 0;
    this.isCompleted = false;
    this.completedAt = null;
    this.lastReadAt = new Date();
    this.updatedAt = new Date();
  }

  /**
   * 获取学习状态
   * @returns {string} 学习状态
   */
  getStatus() {
    if (this.isCompleted) {
      return 'completed';
    } else if (this.progress > 0) {
      return 'in_progress';
    } else {
      return 'not_started';
    }
  }

  /**
   * 计算预计剩余阅读时间
   * @param {number} estimatedTotalTime 文章预计总阅读时间(分钟)
   * @returns {number} 预计剩余时间(分钟)
   */
  getEstimatedRemainingTime(estimatedTotalTime) {
    if (this.isCompleted) {
      return 0;
    }

    const remainingProgress = 100 - this.progress;
    return Math.ceil((estimatedTotalTime * remainingProgress) / 100);
  }
}

module.exports = UserLearningProgress;