/**
 * 知识文章数据访问层
 * Knowledge Article Repository
 */

const KnowledgeArticle = require('../KnowledgeArticle');
const KnowledgeCategory = require('../KnowledgeCategory');

class KnowledgeRepository {
  constructor(db) {
    this.db = db;
    this.articlesCollection = 'knowledge_articles';
    this.categoriesCollection = 'knowledge_categories';
  }

  // ========== 文章管理 ==========

  /**
   * 创建知识文章
   * @param {Object} articleData 文章数据
   * @returns {Promise<Object>} 创建结果
   */
  async createArticle(articleData) {
    try {
      const article = new KnowledgeArticle(articleData);
      const document = article.toDocument();
      
      const result = await this.db.collection(this.articlesCollection).add({
        data: document
      });

      return {
        success: true,
        articleId: result._id,
        article: article
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 根据ID获取文章
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 查询结果
   */
  async getArticleById(articleId) {
    try {
      const result = await this.db.collection(this.articlesCollection)
        .doc(articleId)
        .get();

      if (!result.data) {
        return {
          success: false,
          error: '文章不存在'
        };
      }

      const article = KnowledgeArticle.fromDocument(result.data);
      return {
        success: true,
        article: article
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 获取文章列表
   * @param {Object} options 查询选项
   * @returns {Promise<Object>} 查询结果
   */
  async getArticles(options = {}) {
    try {
      const {
        category = null,
        tags = [],
        difficulty = null,
        isPublished = true,
        limit = 20,
        offset = 0,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = options;

      let query = this.db.collection(this.articlesCollection);

      // 添加筛选条件
      if (category) {
        query = query.where('category', '==', category);
      }

      if (difficulty) {
        query = query.where('difficulty', '==', difficulty);
      }

      if (isPublished !== null) {
        query = query.where('isPublished', '==', isPublished);
      }

      if (tags.length > 0) {
        query = query.where('tags', 'in', tags);
      }

      // 添加排序
      query = query.orderBy(sortBy, sortOrder);

      // 添加分页
      if (offset > 0) {
        query = query.skip(offset);
      }
      query = query.limit(limit);

      const result = await query.get();
      const articles = result.data.map(doc => KnowledgeArticle.fromDocument(doc));

      return {
        success: true,
        articles: articles,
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
   * 搜索文章
   * @param {string} keyword 搜索关键词
   * @param {Object} options 搜索选项
   * @returns {Promise<Object>} 搜索结果
   */
  async searchArticles(keyword, options = {}) {
    try {
      const {
        category = null,
        limit = 20,
        offset = 0
      } = options;

      let query = this.db.collection(this.articlesCollection);

      // 基础筛选条件
      query = query.where('isPublished', '==', true);

      if (category) {
        query = query.where('category', '==', category);
      }

      const result = await query.get();
      
      // 在内存中进行关键词搜索
      const articles = result.data
        .map(doc => KnowledgeArticle.fromDocument(doc))
        .filter(article => {
          const searchText = `${article.title} ${article.content} ${article.tags.join(' ')}`.toLowerCase();
          return searchText.includes(keyword.toLowerCase());
        })
        .slice(offset, offset + limit);

      return {
        success: true,
        articles: articles,
        total: articles.length
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 更新文章
   * @param {string} articleId 文章ID
   * @param {Object} updateData 更新数据
   * @returns {Promise<Object>} 更新结果
   */
  async updateArticle(articleId, updateData) {
    try {
      const existingResult = await this.getArticleById(articleId);
      if (!existingResult.success) {
        return existingResult;
      }

      const article = existingResult.article;
      Object.assign(article, updateData);
      const document = article.toDocument();

      await this.db.collection(this.articlesCollection)
        .doc(articleId)
        .update({
          data: document
        });

      return {
        success: true,
        article: article
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 删除文章
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 删除结果
   */
  async deleteArticle(articleId) {
    try {
      await this.db.collection(this.articlesCollection)
        .doc(articleId)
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
   * 增加文章浏览次数
   * @param {string} articleId 文章ID
   * @returns {Promise<Object>} 更新结果
   */
  async incrementViews(articleId) {
    try {
      const result = await this.getArticleById(articleId);
      if (!result.success) {
        return result;
      }

      const article = result.article;
      article.incrementViews();

      await this.db.collection(this.articlesCollection)
        .doc(articleId)
        .update({
          data: {
            views: article.views,
            updatedAt: article.updatedAt
          }
        });

      return {
        success: true,
        views: article.views
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // ========== 分类管理 ==========

  /**
   * 创建知识分类
   * @param {Object} categoryData 分类数据
   * @returns {Promise<Object>} 创建结果
   */
  async createCategory(categoryData) {
    try {
      const category = new KnowledgeCategory(categoryData);
      const document = category.toDocument();
      
      const result = await this.db.collection(this.categoriesCollection).add({
        data: document
      });

      return {
        success: true,
        categoryId: result._id,
        category: category
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 获取所有分类
   * @param {boolean} activeOnly 是否只获取激活的分类
   * @returns {Promise<Object>} 查询结果
   */
  async getCategories(activeOnly = true) {
    try {
      let query = this.db.collection(this.categoriesCollection);

      if (activeOnly) {
        query = query.where('isActive', '==', true);
      }

      query = query.orderBy('order', 'asc');

      const result = await query.get();
      const categories = result.data.map(doc => KnowledgeCategory.fromDocument(doc));

      return {
        success: true,
        categories: categories
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 根据ID获取分类
   * @param {string} categoryId 分类ID
   * @returns {Promise<Object>} 查询结果
   */
  async getCategoryById(categoryId) {
    try {
      const result = await this.db.collection(this.categoriesCollection)
        .doc(categoryId)
        .get();

      if (!result.data) {
        return {
          success: false,
          error: '分类不存在'
        };
      }

      const category = KnowledgeCategory.fromDocument(result.data);
      return {
        success: true,
        category: category
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * 更新分类
   * @param {string} categoryId 分类ID
   * @param {Object} updateData 更新数据
   * @returns {Promise<Object>} 更新结果
   */
  async updateCategory(categoryId, updateData) {
    try {
      const existingResult = await this.getCategoryById(categoryId);
      if (!existingResult.success) {
        return existingResult;
      }

      const category = existingResult.category;
      Object.assign(category, updateData);
      const document = category.toDocument();

      await this.db.collection(this.categoriesCollection)
        .doc(categoryId)
        .update({
          data: document
        });

      return {
        success: true,
        category: category
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = KnowledgeRepository;