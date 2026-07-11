/**
 * 健康饮食知识页面
 * Health Diet Knowledge Page
 */

const knowledgeService = require('../../services/knowledgeService');

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 分类数据
    categories: [],
    selectedCategory: null,
    
    // 文章数据
    articles: [],
    popularArticles: [],
    latestArticles: [],
    
    // 搜索相关
    searchKeyword: '',
    searchResults: [],
    isSearching: false,
    
    // 筛选相关
    selectedDifficulty: '',
    selectedTags: [],
    availableTags: [],
    
    // 分页相关
    currentPage: 0,
    pageSize: 10,
    hasMore: true,
    
    // 加载状态
    loading: false,
    refreshing: false,
    
    // UI状态
    showSearchBar: false,
    showFilterPanel: false,
    activeTab: 'category' // 'category' | 'popular' | 'latest'
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.initPage();
  },

  /**
   * 初始化页面
   */
  async initPage() {
    wx.showLoading({ title: '加载中...' });
    
    try {
      await Promise.all([
        this.loadCategories(),
        this.loadPopularArticles(),
        this.loadLatestArticles()
      ]);
    } catch (error) {
      console.error('页面初始化失败:', error);
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  /**
   * 加载分类列表
   */
  async loadCategories() {
    try {
      const result = await knowledgeService.getCategories(true);
      
      if (result.success) {
        this.setData({
          categories: result.categories
        });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('加载分类失败:', error);
      wx.showToast({
        title: '加载分类失败',
        icon: 'none'
      });
    }
  },

  /**
   * 加载热门文章
   */
  async loadPopularArticles() {
    try {
      // 模拟数据，后续替换为API调用
      const popularArticles = [
        {
          _id: '1',
          title: '营养学基础知识：三大营养素',
          category: '营养知识',
          difficulty: 'beginner',
          readingTime: 5,
          views: 1200,
          mediaUrls: ['/images/nutrition-basics.svg'],
          summary: '了解蛋白质、碳水化合物和脂肪的基本知识及其在健康饮食中的作用'
        },
        {
          _id: '2',
          title: '健康饮食的五大原则',
          category: '饮食指南',
          difficulty: 'beginner',
          readingTime: 7,
          views: 980,
          mediaUrls: ['/images/healthy-diet.svg'],
          summary: '遵循这五大原则，轻松改善饮食习惯，提升健康水平'
        }
      ];

      this.setData({
        popularArticles: popularArticles
      });
    } catch (error) {
      console.error('加载热门文章失败:', error);
    }
  },

  /**
   * 加载最新文章
   */
  async loadLatestArticles() {
    try {
      // 模拟数据，后续替换为API调用
      const latestArticles = [
        {
          _id: '3',
          title: '季节性水果的健康益处',
          category: '水果营养',
          difficulty: 'intermediate',
          readingTime: 6,
          views: 750,
          mediaUrls: ['/images/apple.svg'],
          summary: '了解不同季节水果的营养价值和选择技巧'
        },
        {
          _id: '4',
          title: '蔬菜沙拉的正确搭配方法',
          category: '健康食谱',
          difficulty: 'beginner',
          readingTime: 8,
          views: 620,
          mediaUrls: ['/images/salad.svg'],
          summary: '学习如何搭配营养均衡、口感丰富的蔬菜沙拉'
        }
      ];

      this.setData({
        latestArticles: latestArticles
      });
    } catch (error) {
      console.error('加载最新文章失败:', error);
    }
  },

  /**
   * 根据分类加载文章
   */
  async loadArticlesByCategory(category, reset = true) {
    if (this.data.loading) return;
    
    this.setData({ loading: true });
    
    try {
      const offset = reset ? 0 : this.data.articles.length;
      const result = await knowledgeService.getArticlesByCategory(category, {
        limit: this.data.pageSize,
        offset: offset,
        difficulty: this.data.selectedDifficulty || null,
        tags: this.data.selectedTags.length > 0 ? this.data.selectedTags : null
      });
      
      if (result.success) {
        const articles = reset ? result.articles : [...this.data.articles, ...result.articles];
        
        this.setData({
          articles: articles,
          selectedCategory: category,
          hasMore: result.articles.length === this.data.pageSize,
          currentPage: reset ? 1 : this.data.currentPage + 1
        });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('加载文章失败:', error);
      wx.showToast({
        title: '加载文章失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  /**
   * 搜索文章
   */
  async searchArticles(keyword, reset = true) {
    if (!keyword || keyword.trim().length === 0) {
      this.setData({
        searchResults: [],
        isSearching: false
      });
      return;
    }

    if (this.data.loading) return;
    
    this.setData({ 
      loading: true,
      isSearching: true
    });
    
    try {
      const offset = reset ? 0 : this.data.searchResults.length;
      const result = await knowledgeService.searchArticles(keyword.trim(), {
        category: this.data.selectedCategory,
        limit: this.data.pageSize,
        offset: offset
      });
      
      if (result.success) {
        const searchResults = reset ? result.articles : [...this.data.searchResults, ...result.articles];
        
        this.setData({
          searchResults: searchResults,
          hasMore: result.articles.length === this.data.pageSize
        });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('搜索失败:', error);
      wx.showToast({
        title: '搜索失败，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  // ========== 事件处理函数 ==========

  /**
   * 切换标签页
   */
  onTabChange(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      activeTab: tab,
      showSearchBar: false,
      showFilterPanel: false,
      isSearching: false,
      searchKeyword: '',
      searchResults: []
    });
  },

  /**
   * 选择分类
   */
  onCategorySelect(e) {
    const category = e.currentTarget.dataset.category;
    this.loadArticlesByCategory(category, true);
  },

  /**
   * 点击文章项
   */
  onArticleClick(e) {
    const articleId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/knowledge/detail?id=${articleId}`
    });
  },

  /**
   * 显示搜索栏
   */
  onShowSearch() {
    this.setData({
      showSearchBar: true
    });
  },

  /**
   * 隐藏搜索栏
   */
  onHideSearch() {
    this.setData({
      showSearchBar: false,
      isSearching: false,
      searchKeyword: '',
      searchResults: []
    });
  },

  /**
   * 搜索输入
   */
  onSearchInput(e) {
    const keyword = e.detail.value;
    this.setData({
      searchKeyword: keyword
    });
    
    // 防抖搜索
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.searchArticles(keyword, true);
    }, 500);
  },

  /**
   * 搜索确认
   */
  onSearchConfirm(e) {
    const keyword = e.detail.value;
    this.searchArticles(keyword, true);
  },

  /**
   * 清空搜索
   */
  onSearchClear() {
    this.setData({
      searchKeyword: '',
      searchResults: [],
      isSearching: false
    });
  },

  /**
   * 显示筛选面板
   */
  onShowFilter() {
    this.setData({
      showFilterPanel: true
    });
  },

  /**
   * 隐藏筛选面板
   */
  onHideFilter() {
    this.setData({
      showFilterPanel: false
    });
  },

  /**
   * 选择难度筛选
   */
  onDifficultySelect(e) {
    const difficulty = e.currentTarget.dataset.difficulty;
    const selectedDifficulty = this.data.selectedDifficulty === difficulty ? '' : difficulty;
    
    this.setData({
      selectedDifficulty: selectedDifficulty
    });
  },

  /**
   * 选择标签筛选
   */
  onTagSelect(e) {
    const tag = e.currentTarget.dataset.tag;
    const selectedTags = [...this.data.selectedTags];
    const index = selectedTags.indexOf(tag);
    
    if (index > -1) {
      selectedTags.splice(index, 1);
    } else {
      selectedTags.push(tag);
    }
    
    this.setData({
      selectedTags: selectedTags
    });
  },

  /**
   * 应用筛选
   */
  onApplyFilter() {
    this.setData({
      showFilterPanel: false
    });
    
    if (this.data.selectedCategory) {
      this.loadArticlesByCategory(this.data.selectedCategory, true);
    }
  },

  /**
   * 重置筛选
   */
  onResetFilter() {
    this.setData({
      selectedDifficulty: '',
      selectedTags: [],
      showFilterPanel: false
    });
    
    if (this.data.selectedCategory) {
      this.loadArticlesByCategory(this.data.selectedCategory, true);
    }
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
    // 页面显示时刷新数据
    if (this.data.categories.length === 0) {
      this.initPage();
    }
  },

  /**
   * 页面相关事件处理函数--监听用户下拉刷新
   */
  async onPullDownRefresh() {
    this.setData({ refreshing: true });
    
    try {
      await this.initPage();
    } finally {
      this.setData({ refreshing: false });
      wx.stopPullDownRefresh();
    }
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {
    if (!this.data.hasMore || this.data.loading) return;
    
    if (this.data.isSearching) {
      // 加载更多搜索结果
      this.searchArticles(this.data.searchKeyword, false);
    } else if (this.data.selectedCategory) {
      // 加载更多分类文章
      this.loadArticlesByCategory(this.data.selectedCategory, false);
    }
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '健康饮食知识 - 康禾健康助手',
      path: '/pages/knowledge/knowledge'
    };
  }
});