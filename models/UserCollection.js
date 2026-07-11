/**
 * 用户收藏数据模型
 * User Collection Data Model
 */

class UserCollection {
  constructor(data = {}) {
    this._id = data._id || null;
    this.userId = data.userId || '';
    this.articleId = data.articleId || '';
    this.collectionName = data.collectionName !== undefined ? data.collectionName : 'default'; // 收藏夹名称
    this.tags = data.tags || []; // 用户自定义标签
    this.notes = data.notes || ''; // 用户笔记
    this.isPublic = data.isPublic || false; // 是否公开收藏
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  /**
   * 验证收藏数据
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

    if (!this.collectionName || typeof this.collectionName !== 'string' || this.collectionName.trim().length === 0) {
      errors.push('收藏夹名称不能为空');
    }

    if (this.collectionName && this.collectionName.length > 50) {
      errors.push('收藏夹名称不能超过50个字符');
    }

    if (this.notes && this.notes.length > 1000) {
      errors.push('笔记内容不能超过1000个字符');
    }

    if (!Array.isArray(this.tags)) {
      errors.push('标签必须是数组格式');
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
      collectionName: this.collectionName.trim(),
      tags: this.tags.filter(tag => tag && tag.trim().length > 0).map(tag => tag.trim()),
      notes: this.notes.trim(),
      isPublic: this.isPublic,
      createdAt: this.createdAt,
      updatedAt: new Date()
    };
  }

  /**
   * 从数据库文档创建实例
   * @param {Object} doc 数据库文档
   * @returns {UserCollection} 收藏实例
   */
  static fromDocument(doc) {
    return new UserCollection(doc);
  }

  /**
   * 更新笔记
   * @param {string} notes 新的笔记内容
   */
  updateNotes(notes) {
    this.notes = notes || '';
    this.updatedAt = new Date();
  }

  /**
   * 添加标签
   * @param {string} tag 标签名称
   */
  addTag(tag) {
    if (tag && tag.trim().length > 0) {
      const trimmedTag = tag.trim();
      if (!this.tags.includes(trimmedTag)) {
        this.tags.push(trimmedTag);
        this.updatedAt = new Date();
      }
    }
  }

  /**
   * 移除标签
   * @param {string} tag 标签名称
   */
  removeTag(tag) {
    const index = this.tags.indexOf(tag);
    if (index > -1) {
      this.tags.splice(index, 1);
      this.updatedAt = new Date();
    }
  }

  /**
   * 设置收藏夹
   * @param {string} collectionName 收藏夹名称
   */
  setCollection(collectionName) {
    if (collectionName && collectionName.trim().length > 0) {
      this.collectionName = collectionName.trim();
      this.updatedAt = new Date();
    }
  }

  /**
   * 设置公开状态
   * @param {boolean} isPublic 是否公开
   */
  setPublic(isPublic) {
    this.isPublic = Boolean(isPublic);
    this.updatedAt = new Date();
  }
}

module.exports = UserCollection;