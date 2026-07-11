/**
 * 知识分类数据模型
 * Knowledge Category Data Model
 */

class KnowledgeCategory {
  constructor(data = {}) {
    this._id = data._id || null;
    this.name = data.name || '';
    this.description = data.description || '';
    this.icon = data.icon || '';
    this.color = data.color || '#007AFF';
    this.order = data.order || 0;
    this.isActive = data.isActive !== undefined ? data.isActive : true;
    this.articleCount = data.articleCount || 0;
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  /**
   * 验证分类数据
   * @returns {Object} 验证结果
   */
  validate() {
    const errors = [];

    if (!this.name || this.name.trim().length === 0) {
      errors.push('分类名称不能为空');
    }

    if (this.name && this.name.length > 50) {
      errors.push('分类名称不能超过50个字符');
    }

    if (this.description && this.description.length > 200) {
      errors.push('分类描述不能超过200个字符');
    }

    if (this.order < 0) {
      errors.push('排序值不能为负数');
    }

    // 验证颜色格式 (十六进制)
    const colorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    if (this.color && !colorRegex.test(this.color)) {
      errors.push('颜色格式不正确，请使用十六进制格式如 #007AFF');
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
      name: this.name.trim(),
      description: this.description.trim(),
      icon: this.icon.trim(),
      color: this.color,
      order: this.order,
      isActive: this.isActive,
      articleCount: this.articleCount,
      createdAt: this.createdAt,
      updatedAt: new Date()
    };
  }

  /**
   * 从数据库文档创建实例
   * @param {Object} doc 数据库文档
   * @returns {KnowledgeCategory} 分类实例
   */
  static fromDocument(doc) {
    return new KnowledgeCategory(doc);
  }

  /**
   * 增加文章数量
   */
  incrementArticleCount() {
    this.articleCount += 1;
    this.updatedAt = new Date();
  }

  /**
   * 减少文章数量
   */
  decrementArticleCount() {
    if (this.articleCount > 0) {
      this.articleCount -= 1;
      this.updatedAt = new Date();
    }
  }

  /**
   * 激活分类
   */
  activate() {
    this.isActive = true;
    this.updatedAt = new Date();
  }

  /**
   * 停用分类
   */
  deactivate() {
    this.isActive = false;
    this.updatedAt = new Date();
  }
}

module.exports = KnowledgeCategory;