/**
 * 知识文章详情页面
 * Knowledge Article Detail Page
 */

const knowledgeService = require('../../services/knowledgeService');

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 文章数据
    article: null,
    
    // 加载状态
    loading: true,
    
    // 用户交互状态
    isLiked: false,
    isCollected: false,
    
    // 学习进度
    learningProgress: null,
    
    // 相关文章
    relatedArticles: [],
    
    // 分享信息
    shareInfo: null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    const { id } = options;
    if (id) {
      this.loadArticle(id);
    } else {
      wx.showToast({
        title: '文章ID不存在',
        icon: 'none'
      });
      wx.navigateBack();
    }
  },

  /**
   * 加载文章详情
   */
  async loadArticle(articleId) {
    wx.showLoading({ title: '加载中...' });
    
    try {
      const userId = wx.getStorageSync('userId') || 'test-user'; // 获取当前用户ID
      
      // 并行加载文章详情、学习进度和收藏状态
      const [articleResult, progressResult, collectionResult] = await Promise.all([
        knowledgeService.getArticle(articleId),
        knowledgeService.getProgress(userId, articleId),
        knowledgeService.isArticleCollected(userId, articleId)
      ]);
      
      if (articleResult.success) {
        this.setData({
          article: articleResult.article,
          loading: false,
          isCollected: collectionResult.success ? collectionResult.isCollected : false
        });
        
        // 设置页面标题
        wx.setNavigationBarTitle({
          title: articleResult.article.title
        });
        
        // 设置分享信息
        this.setData({
          shareInfo: {
            title: articleResult.article.title,
            path: `/pages/knowledge/detail?id=${articleId}`,
            imageUrl: articleResult.article.mediaUrls.length > 0 ? articleResult.article.mediaUrls[0] : ''
          }
        });
        
        // 如果有学习进度，显示进度信息
        if (progressResult.success && progressResult.progress) {
          this.setData({
            learningProgress: progressResult.progress
          });
        }
        
        // 加载相关文章
        this.loadRelatedArticles(articleResult.article.category, articleId);
        
        // 开始跟踪阅读进度
        this.startProgressTracking(userId, articleId);
        
      } else {
        throw new Error(articleResult.error);
      }
    } catch (error) {
      console.error('加载文章失败:', error);
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
      this.setData({ loading: false });
    } finally {
      wx.hideLoading();
    }
  },

  /**
   * 加载相关文章
   */
  async loadRelatedArticles(category, currentArticleId) {
    try {
      const result = await knowledgeService.getArticlesByCategory(category, {
        limit: 5
      });
      
      if (result.success) {
        // 过滤掉当前文章
        const relatedArticles = result.articles.filter(
          article => article._id !== currentArticleId
        ).slice(0, 3);
        
        this.setData({
          relatedArticles: relatedArticles
        });
      }
    } catch (error) {
      console.error('加载相关文章失败:', error);
    }
  },

  /**
   * 点赞文章
   */
  async onLikeArticle() {
    if (!this.data.article) return;
    
    const isLiked = this.data.isLiked;
    
    // 乐观更新UI
    this.setData({
      isLiked: !isLiked,
      'article.likes': this.data.article.likes + (isLiked ? -1 : 1)
    });
    
    try {
      // 这里应该调用点赞API
      // const result = await knowledgeService.likeArticle(this.data.article._id, !isLiked);
      
      wx.showToast({
        title: isLiked ? '取消点赞' : '点赞成功',
        icon: 'success'
      });
    } catch (error) {
      // 如果失败，回滚UI状态
      this.setData({
        isLiked: isLiked,
        'article.likes': this.data.article.likes + (isLiked ? 1 : -1)
      });
      
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 收藏文章
   */
  async onCollectArticle() {
    if (!this.data.article) return;
    
    const isCollected = this.data.isCollected;
    const userId = wx.getStorageSync('userId') || 'test-user'; // 获取当前用户ID
    
    // 乐观更新UI
    this.setData({
      isCollected: !isCollected
    });
    
    try {
      const result = await knowledgeService.toggleCollection(userId, this.data.article._id, {
        collectionName: 'default',
        tags: this.data.article.tags || [],
        notes: '',
        isPublic: false
      });
      
      if (result.success) {
        wx.showToast({
          title: isCollected ? '取消收藏' : '收藏成功',
          icon: 'success'
        });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      // 如果失败，回滚UI状态
      this.setData({
        isCollected: isCollected
      });
      
      wx.showToast({
        title: error.message || '操作失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 查看相关文章
   */
  onRelatedArticleClick(e) {
    const articleId = e.currentTarget.dataset.id;
    wx.redirectTo({
      url: `/pages/knowledge/detail?id=${articleId}`
    });
  },

  /**
   * 返回文章列表
   */
  onBackToList() {
    wx.navigateBack();
  },

  /**
   * 预览图片
   */
  onImagePreview(e) {
    const { url, urls } = e.currentTarget.dataset;
    wx.previewImage({
      current: url,
      urls: urls || [url]
    });
  },

  /**
   * 复制文章链接
   */
  onCopyLink() {
    if (!this.data.article) return;
    
    const link = `pages/knowledge/detail?id=${this.data.article._id}`;
    wx.setClipboardData({
      data: link,
      success: () => {
        wx.showToast({
          title: '链接已复制',
          icon: 'success'
        });
      }
    });
  },

  /**
   * 开始跟踪阅读进度
   */
  startProgressTracking(userId, articleId) {
    this.readingStartTime = Date.now();
    this.progressUpdateTimer = null;
    
    // 每30秒更新一次进度
    this.progressUpdateTimer = setInterval(() => {
      this.updateReadingProgress(userId, articleId);
    }, 30000);
  },

  /**
   * 停止跟踪阅读进度
   */
  stopProgressTracking() {
    if (this.progressUpdateTimer) {
      clearInterval(this.progressUpdateTimer);
      this.progressUpdateTimer = null;
    }
  },

  /**
   * 更新阅读进度
   */
  async updateReadingProgress(userId, articleId, forceComplete = false) {
    if (!this.data.article) return;
    
    try {
      const currentTime = Date.now();
      const readingTime = Math.floor((currentTime - this.readingStartTime) / 1000);
      
      // 简单的进度计算：基于阅读时间和预计阅读时间
      const estimatedTime = this.data.article.readingTime * 60; // 转换为秒
      let progress = Math.min(100, Math.floor((readingTime / estimatedTime) * 100));
      
      if (forceComplete) {
        progress = 100;
      }
      
      const result = await knowledgeService.updateProgress(userId, articleId, progress, readingTime);
      
      if (result.success) {
        this.setData({
          learningProgress: result.progress
        });
      }
    } catch (error) {
      console.error('更新阅读进度失败:', error);
    }
  },

  /**
   * 标记文章为已完成
   */
  async markAsCompleted() {
    if (!this.data.article) return;
    
    const userId = wx.getStorageSync('userId') || 'test-user';
    await this.updateReadingProgress(userId, this.data.article._id, true);
    
    wx.showToast({
      title: '已标记为完成',
      icon: 'success'
    });
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {
    // 页面渲染完成
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 页面显示时恢复进度跟踪
    if (this.data.article && !this.progressUpdateTimer) {
      const userId = wx.getStorageSync('userId') || 'test-user';
      this.startProgressTracking(userId, this.data.article._id);
    }
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {
    // 页面隐藏时停止进度跟踪并更新进度
    if (this.data.article) {
      const userId = wx.getStorageSync('userId') || 'test-user';
      this.updateReadingProgress(userId, this.data.article._id);
      this.stopProgressTracking();
    }
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 页面卸载时停止进度跟踪并更新进度
    if (this.data.article) {
      const userId = wx.getStorageSync('userId') || 'test-user';
      this.updateReadingProgress(userId, this.data.article._id);
      this.stopProgressTracking();
    }
  },

  /**
   * 页面相关事件处理函数--监听用户下拉刷新
   */
  async onPullDownRefresh() {
    if (this.data.article) {
      await this.loadArticle(this.data.article._id);
    }
    wx.stopPullDownRefresh();
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    if (this.data.shareInfo) {
      return this.data.shareInfo;
    }
    
    return {
      title: '健康饮食知识 - 康禾健康助手',
      path: '/pages/knowledge/knowledge'
    };
  },

  /**
   * 用户点击右上角分享朋友圈
   */
  onShareTimeline() {
    if (this.data.shareInfo) {
      return {
        title: this.data.shareInfo.title,
        imageUrl: this.data.shareInfo.imageUrl
      };
    }
    
    return {
      title: '健康饮食知识 - 康禾健康助手'
    };
  }
});