/**
 * 知识文章数据模型
 * Knowledge Article Data Model
 */

class KnowledgeArticle {
  constructor(data = {}) {
    this._id = data._id || null;
    this.title = data.title || '';
    this.category = data.category || '';
    this.content = data.content || '';
    this.contentType = data.contentType || 'text'; // 'text' | 'video' | 'mixed'
    this.tags = data.tags || [];
    this.author = data.author || '';
    this.difficulty = data.difficulty || 'beginner'; // 'beginner' | 'intermediate' | 'advanced'
    this.readingTime = data.readingTime || 0; // 预计阅读时间(分钟)
    this.mediaUrls = data.mediaUrls || []; // 图片/视频URL
    this.likes = data.likes || 0;
    this.views = data.views || 0;
    this.isPublished = data.isPublished !== undefined ? data.isPublished : false;
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  /**
   * 验证文章数据
   * @returns {Object} 验证结果
   */
  validate() {
    const errors = [];

    if (!this.title || this.title.trim().length === 0) {
      errors.push('文章标题不能为空');
    }

    if (this.title && this.title.length > 100) {
      errors.push('文章标题不能超过100个字符');
    }

    if (!this.category || this.category.trim().length === 0) {
      errors.push('文章分类不能为空');
    }

    if (!this.content || this.content.trim().length === 0) {
      errors.push('文章内容不能为空');
    }

    if (this.content && this.content.length > 50000) {
      errors.push('文章内容不能超过50000个字符');
    }

    const validContentTypes = ['text', 'video', 'mixed'];
    if (!validContentTypes.includes(this.contentType)) {
      errors.push('内容类型必须是 text、video 或 mixed');
    }

    const validDifficulties = ['beginner', 'intermediate', 'advanced'];
    if (!validDifficulties.includes(this.difficulty)) {
      errors.push('难度级别必须是 beginner、intermediate 或 advanced');
    }

    if (this.readingTime < 0 || this.readingTime > 300) {
      errors.push('阅读时间必须在0-300分钟之间');
    }

    if (!Array.isArray(this.tags)) {
      errors.push('标签必须是数组格式');
    }

    if (!Array.isArray(this.mediaUrls)) {
      errors.push('媒体URL必须是数组格式');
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
      title: this.title.trim(),
      category: this.category.trim(),
      content: this.content.trim(),
      contentType: this.contentType,
      tags: this.tags.filter(tag => tag && tag.trim().length > 0).map(tag => tag.trim()),
      author: this.author.trim(),
      difficulty: this.difficulty,
      readingTime: this.readingTime,
      mediaUrls: this.mediaUrls.filter(url => url && url.trim().length > 0).map(url => url.trim()),
      likes: this.likes,
      views: this.views,
      isPublished: this.isPublished,
      createdAt: this.createdAt,
      updatedAt: new Date()
    };
  }

  /**
   * 从数据库文档创建实例
   * @param {Object} doc 数据库文档
   * @returns {KnowledgeArticle} 文章实例
   */
  static fromDocument(doc) {
    return new KnowledgeArticle(doc);
  }

  /**
   * 增加浏览次数
   */
  incrementViews() {
    this.views += 1;
    this.updatedAt = new Date();
  }

  /**
   * 增加点赞数
   */
  incrementLikes() {
    this.likes += 1;
    this.updatedAt = new Date();
  }

  /**
   * 减少点赞数
   */
  decrementLikes() {
    if (this.likes > 0) {
      this.likes -= 1;
      this.updatedAt = new Date();
    }
  }

  /**
   * 发布文章
   */
  publish() {
    this.isPublished = true;
    this.updatedAt = new Date();
  }

  /**
   * 取消发布
   */
  unpublish() {
    this.isPublished = false;
    this.updatedAt = new Date();
  }
}

module.exports = KnowledgeArticle;