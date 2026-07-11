/**
 * 知识管理云函数
 * Knowledge Management Cloud Function
 */

const cloud = require('wx-server-sdk');
const KnowledgeRepository = require('../../models/repositories/knowledgeRepository');
const UserLearningRepository = require('../../models/repositories/userLearningRepository');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const knowledgeRepo = new KnowledgeRepository(db);
const userLearningRepo = new UserLearningRepository(db);

/**
 * 云函数入口函数
 */
exports.main = async (event, context) => {
  const { action, data } = event;

  try {
    switch (action) {
      // ========== 文章管理 ==========
      case 'createArticle':
        return await createArticle(data);
      case 'getArticle':
        return await getArticle(data);
      case 'getArticles':
        return await getArticles(data);
      case 'searchArticles':
        return await searchArticles(data);
      case 'updateArticle':
        return await updateArticle(data);
      case 'deleteArticle':
        return await deleteArticle(data);
      case 'incrementViews':
        return await incrementViews(data);
      case 'publishArticle':
        return await publishArticle(data);
      case 'unpublishArticle':
        return await unpublishArticle(data);

      // ========== 分类管理 ==========
      case 'createCategory':
        return await createCategory(data);
      case 'getCategories':
        return await getCategories(data);
      case 'getCategory':
        return await getCategory(data);
      case 'updateCategory':
        return await updateCategory(data);

      // ========== 统计信息 ==========
      case 'getKnowledgeStats':
        return await getKnowledgeStats(data);

      // ========== 学习进度管理 ==========
      case 'updateProgress':
        return await updateProgress(data);
      case 'getProgress':
        return await getProgress(data);
      case 'getUserProgress':
        return await getUserProgress(data);
      case 'getLearningStats':
        return await getLearningStats(data);

      // ========== 收藏管理 ==========
      case 'collectArticle':
        return await collectArticle(data);
      case 'uncollectArticle':
        return await uncollectArticle(data);
      case 'isArticleCollected':
        return await isArticleCollected(data);
      case 'getUserCollections':
        return await getUserCollections(data);
      case 'getUserCollectionNames':
        return await getUserCollectionNames(data);
      case 'updateCollection':
        return await updateCollection(data);

      default:
        return {
          success: false,
          error: '不支持的操作类型'
        };
    }
  } catch (error) {
    console.error('Knowledge cloud function error:', error);
    return {
      success: false,
      error: error.message || '服务器内部错误'
    };
  }
};

// ========== 文章管理函数 ==========

/**
 * 创建知识文章
 */
async function createArticle(data) {
  const { article } = data;
  
  if (!article) {
    return {
      success: false,
      error: '文章数据不能为空'
    };
  }

  return await knowledgeRepo.createArticle(article);
}

/**
 * 获取单篇文章
 */
async function getArticle(data) {
  const { articleId } = data;
  
  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  const result = await knowledgeRepo.getArticleById(articleId);
  
  // 如果获取成功，增加浏览次数
  if (result.success) {
    await knowledgeRepo.incrementViews(articleId);
  }

  return result;
}

/**
 * 获取文章列表
 */
async function getArticles(data) {
  const options = {
    category: data.category || null,
    tags: data.tags || [],
    difficulty: data.difficulty || null,
    isPublished: data.isPublished !== undefined ? data.isPublished : true,
    limit: data.limit || 20,
    offset: data.offset || 0,
    sortBy: data.sortBy || 'createdAt',
    sortOrder: data.sortOrder || 'desc'
  };

  return await knowledgeRepo.getArticles(options);
}

/**
 * 搜索文章
 */
async function searchArticles(data) {
  const { keyword } = data;
  
  if (!keyword || keyword.trim().length === 0) {
    return {
      success: false,
      error: '搜索关键词不能为空'
    };
  }

  const options = {
    category: data.category || null,
    limit: data.limit || 20,
    offset: data.offset || 0
  };

  return await knowledgeRepo.searchArticles(keyword.trim(), options);
}

/**
 * 更新文章
 */
async function updateArticle(data) {
  const { articleId, updateData } = data;
  
  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  if (!updateData) {
    return {
      success: false,
      error: '更新数据不能为空'
    };
  }

  return await knowledgeRepo.updateArticle(articleId, updateData);
}

/**
 * 删除文章
 */
async function deleteArticle(data) {
  const { articleId } = data;
  
  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  return await knowledgeRepo.deleteArticle(articleId);
}

/**
 * 增加浏览次数
 */
async function incrementViews(data) {
  const { articleId } = data;
  
  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  return await knowledgeRepo.incrementViews(articleId);
}

/**
 * 发布文章
 */
async function publishArticle(data) {
  const { articleId } = data;
  
  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  return await knowledgeRepo.updateArticle(articleId, { isPublished: true });
}

/**
 * 取消发布文章
 */
async function unpublishArticle(data) {
  const { articleId } = data;
  
  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  return await knowledgeRepo.updateArticle(articleId, { isPublished: false });
}

// ========== 分类管理函数 ==========

/**
 * 创建知识分类
 */
async function createCategory(data) {
  const { category } = data;
  
  if (!category) {
    return {
      success: false,
      error: '分类数据不能为空'
    };
  }

  return await knowledgeRepo.createCategory(category);
}

/**
 * 获取分类列表
 */
async function getCategories(data) {
  const activeOnly = data.activeOnly !== undefined ? data.activeOnly : true;
  return await knowledgeRepo.getCategories(activeOnly);
}

/**
 * 获取单个分类
 */
async function getCategory(data) {
  const { categoryId } = data;
  
  if (!categoryId) {
    return {
      success: false,
      error: '分类ID不能为空'
    };
  }

  return await knowledgeRepo.getCategoryById(categoryId);
}

/**
 * 更新分类
 */
async function updateCategory(data) {
  const { categoryId, updateData } = data;
  
  if (!categoryId) {
    return {
      success: false,
      error: '分类ID不能为空'
    };
  }

  if (!updateData) {
    return {
      success: false,
      error: '更新数据不能为空'
    };
  }

  return await knowledgeRepo.updateCategory(categoryId, updateData);
}

// ========== 统计信息函数 ==========

/**
 * 获取知识库统计信息
 */
async function getKnowledgeStats(data) {
  try {
    // 获取文章统计
    const articlesResult = await knowledgeRepo.getArticles({
      isPublished: null,
      limit: 1000
    });

    if (!articlesResult.success) {
      return articlesResult;
    }

    const articles = articlesResult.articles;
    const publishedCount = articles.filter(a => a.isPublished).length;
    const draftCount = articles.filter(a => !a.isPublished).length;
    const totalViews = articles.reduce((sum, a) => sum + a.views, 0);
    const totalLikes = articles.reduce((sum, a) => sum + a.likes, 0);

    // 按分类统计
    const categoryStats = {};
    articles.forEach(article => {
      if (!categoryStats[article.category]) {
        categoryStats[article.category] = {
          count: 0,
          views: 0,
          likes: 0
        };
      }
      categoryStats[article.category].count++;
      categoryStats[article.category].views += article.views;
      categoryStats[article.category].likes += article.likes;
    });

    // 获取分类信息
    const categoriesResult = await knowledgeRepo.getCategories(false);
    const categories = categoriesResult.success ? categoriesResult.categories : [];

    return {
      success: true,
      stats: {
        articles: {
          total: articles.length,
          published: publishedCount,
          draft: draftCount,
          totalViews: totalViews,
          totalLikes: totalLikes
        },
        categories: {
          total: categories.length,
          active: categories.filter(c => c.isActive).length,
          stats: categoryStats
        }
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}
// ===== 学习进度管理函数 ==========

/**
 * 更新学习进度
 */
async function updateProgress(data) {
  const { userId, articleId, progress, readingTime } = data;
  
  if (!userId) {
    return {
      success: false,
      error: '用户ID不能为空'
    };
  }

  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  if (progress === undefined || progress < 0 || progress > 100) {
    return {
      success: false,
      error: '进度值必须在0-100之间'
    };
  }

  return await userLearningRepo.updateProgress(userId, articleId, progress, readingTime || 0);
}

/**
 * 获取学习进度
 */
async function getProgress(data) {
  const { userId, articleId } = data;
  
  if (!userId) {
    return {
      success: false,
      error: '用户ID不能为空'
    };
  }

  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  return await userLearningRepo.getProgress(userId, articleId);
}

/**
 * 获取用户学习进度列表
 */
async function getUserProgress(data) {
  const { userId } = data;
  
  if (!userId) {
    return {
      success: false,
      error: '用户ID不能为空'
    };
  }

  const options = {
    status: data.status || null,
    limit: data.limit || 50,
    offset: data.offset || 0,
    sortBy: data.sortBy || 'lastReadAt',
    sortOrder: data.sortOrder || 'desc'
  };

  return await userLearningRepo.getUserProgress(userId, options);
}

/**
 * 获取学习统计信息
 */
async function getLearningStats(data) {
  const { userId } = data;
  
  if (!userId) {
    return {
      success: false,
      error: '用户ID不能为空'
    };
  }

  return await userLearningRepo.getLearningStats(userId);
}

// ========== 收藏管理函数 ==========

/**
 * 收藏文章
 */
async function collectArticle(data) {
  const { userId, articleId } = data;
  
  if (!userId) {
    return {
      success: false,
      error: '用户ID不能为空'
    };
  }

  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  const options = {
    collectionName: data.collectionName || 'default',
    tags: data.tags || [],
    notes: data.notes || '',
    isPublic: data.isPublic || false
  };

  return await userLearningRepo.collectArticle(userId, articleId, options);
}

/**
 * 取消收藏文章
 */
async function uncollectArticle(data) {
  const { userId, articleId } = data;
  
  if (!userId) {
    return {
      success: false,
      error: '用户ID不能为空'
    };
  }

  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  return await userLearningRepo.uncollectArticle(userId, articleId);
}

/**
 * 检查文章是否已收藏
 */
async function isArticleCollected(data) {
  const { userId, articleId } = data;
  
  if (!userId) {
    return {
      success: false,
      error: '用户ID不能为空'
    };
  }

  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  return await userLearningRepo.isArticleCollected(userId, articleId);
}

/**
 * 获取用户收藏列表
 */
async function getUserCollections(data) {
  const { userId } = data;
  
  if (!userId) {
    return {
      success: false,
      error: '用户ID不能为空'
    };
  }

  const options = {
    collectionName: data.collectionName || null,
    tags: data.tags || [],
    limit: data.limit || 50,
    offset: data.offset || 0,
    sortBy: data.sortBy || 'createdAt',
    sortOrder: data.sortOrder || 'desc'
  };

  return await userLearningRepo.getUserCollections(userId, options);
}

/**
 * 获取用户收藏夹列表
 */
async function getUserCollectionNames(data) {
  const { userId } = data;
  
  if (!userId) {
    return {
      success: false,
      error: '用户ID不能为空'
    };
  }

  return await userLearningRepo.getUserCollectionNames(userId);
}

/**
 * 更新收藏信息
 */
async function updateCollection(data) {
  const { userId, articleId, updateData } = data;
  
  if (!userId) {
    return {
      success: false,
      error: '用户ID不能为空'
    };
  }

  if (!articleId) {
    return {
      success: false,
      error: '文章ID不能为空'
    };
  }

  if (!updateData) {
    return {
      success: false,
      error: '更新数据不能为空'
    };
  }

  return await userLearningRepo.updateCollection(userId, articleId, updateData);
}