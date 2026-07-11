// pages/nutrition-query/nutrition-query.js
const util = require('../../utils/util')
const IngredientService = require('../../services/ingredientService')

Page({
  data: {
    searchKeyword: '',
    searchHistory: [],
    popularIngredients: [],
    searchResults: [],
    searchSuggestions: [],
    categories: [],
    selectedCategory: '',
    isLoading: false,
    isSearching: false,
    showSuggestions: false,
    hasMore: false,
    currentOffset: 0
  },

  onLoad() {
    this.initPage()
  },

  onShow() {
    // 页面显示时刷新搜索历史
    this.loadSearchHistory()
  },

  // 初始化页面
  async initPage() {
    await Promise.all([
      this.loadSearchHistory(),
      this.loadPopularIngredients(),
      this.loadCategories()
    ])
  },

  // 加载搜索历史
  async loadSearchHistory() {
    try {
      const searchHistory = await IngredientService.getSearchHistory()
      this.setData({ searchHistory })
    } catch (error) {
      console.error('加载搜索历史失败:', error)
      // 使用本地缓存作为备选
      const localHistory = util.getStorage('searchHistory', [])
      this.setData({ searchHistory: localHistory })
    }
  },

  // 加载热门食材
  async loadPopularIngredients() {
    try {
      // 先尝试从缓存获取
      const cachedIngredients = IngredientService.getCachedPopularIngredients()
      if (cachedIngredients.length > 0) {
        this.setData({ 
          popularIngredients: cachedIngredients.map(ingredient => ({
            ...ingredient,
            icon: IngredientService.getCategoryIcon(ingredient.category)
          }))
        })
      }

      // 从服务器获取最新数据
      const result = await IngredientService.getPopularIngredients(12)
      if (result.success && result.data.length > 0) {
        const popularIngredients = result.data.map(ingredient => ({
          ...ingredient,
          icon: IngredientService.getCategoryIcon(ingredient.category)
        }))
        
        this.setData({ popularIngredients })
        
        // 缓存到本地
        IngredientService.cachePopularIngredients(result.data)
      }
    } catch (error) {
      console.error('加载热门食材失败:', error)
      // 使用默认数据
      this.setDefaultPopularIngredients()
    }
  },

  // 设置默认热门食材
  setDefaultPopularIngredients() {
    const defaultIngredients = [
      { id: 'apple', name: '苹果', category: 'fruits', icon: '🍎' },
      { id: 'banana', name: '香蕉', category: 'fruits', icon: '🍌' },
      { id: 'egg', name: '鸡蛋', category: 'eggs', icon: '🥚' },
      { id: 'milk', name: '牛奶', category: 'dairy', icon: '🥛' },
      { id: 'tomato', name: '西红柿', category: 'vegetables', icon: '🍅' },
      { id: 'carrot', name: '胡萝卜', category: 'vegetables', icon: '🥕' },
      { id: 'chicken', name: '鸡胸肉', category: 'meat', icon: '🍗' },
      { id: 'rice', name: '大米', category: 'grains', icon: '🍚' }
    ]
    
    this.setData({ popularIngredients: defaultIngredients })
  },

  // 加载分类
  async loadCategories() {
    try {
      const result = await IngredientService.getCategories()
      if (result.success) {
        this.setData({ categories: result.data })
      }
    } catch (error) {
      console.error('加载分类失败:', error)
      // 使用默认分类
      const defaultCategories = IngredientService.getDefaultCategories()
      this.setData({ categories: defaultCategories })
    }
  },

  // 搜索输入
  onSearchInput(e) {
    const searchKeyword = e.detail.value
    this.setData({ searchKeyword })
    
    // 清除之前的定时器
    if (this.searchTimer) {
      clearTimeout(this.searchTimer)
    }
    
    if (this.suggestionTimer) {
      clearTimeout(this.suggestionTimer)
    }
    
    if (searchKeyword.trim()) {
      // 显示搜索建议（更快响应）
      this.suggestionTimer = setTimeout(() => {
        this.loadEnhancedSearchSuggestions(searchKeyword.trim())
      }, 150)
      
      // 实时搜索（防抖）
      this.searchTimer = setTimeout(() => {
        this.performOptimizedSearch(searchKeyword.trim())
      }, 600)
    } else {
      this.setData({ 
        searchResults: [],
        searchSuggestions: [],
        showSuggestions: false
      })
      
      // 显示热门搜索作为建议
      this.loadPopularSearchSuggestions()
    }
  },

  // 加载搜索建议
  async loadSearchSuggestions(keyword) {
    try {
      const suggestions = await IngredientService.getSearchSuggestions(keyword)
      this.setData({ 
        searchSuggestions: suggestions,
        showSuggestions: suggestions.length > 0
      })
    } catch (error) {
      console.error('加载搜索建议失败:', error)
    }
  },

  // 加载增强搜索建议
  async loadEnhancedSearchSuggestions(keyword) {
    try {
      const suggestions = await IngredientService.getEnhancedSearchSuggestions(keyword, {
        limit: 8
      })
      this.setData({ 
        searchSuggestions: suggestions,
        showSuggestions: suggestions.length > 0
      })
    } catch (error) {
      console.error('加载增强搜索建议失败:', error)
      // 降级到普通建议
      this.loadSearchSuggestions(keyword)
    }
  },

  // 加载热门搜索建议
  async loadPopularSearchSuggestions() {
    try {
      const popularSearches = await IngredientService.getPopularSearches(5)
      const suggestions = popularSearches.map(item => ({
        keyword: item.keyword,
        type: 'popular',
        category: 'hot',
        count: item.count
      }))
      
      this.setData({ 
        searchSuggestions: suggestions,
        showSuggestions: suggestions.length > 0
      })
    } catch (error) {
      console.error('加载热门搜索建议失败:', error)
    }
  },

  // 选择搜索建议
  selectSuggestion(e) {
    const { keyword } = e.currentTarget.dataset
    this.setData({ 
      searchKeyword: keyword,
      showSuggestions: false
    })
    this.performSearch(keyword)
  },

  // 隐藏搜索建议
  hideSuggestions() {
    this.setData({ showSuggestions: false })
  },

  // 执行搜索
  onSearch() {
    const keyword = this.data.searchKeyword.trim()
    if (keyword) {
      this.setData({ showSuggestions: false })
      this.performSearch(keyword)
    }
  },

  // 执行搜索逻辑
  async performSearch(keyword, isLoadMore = false) {
    // 验证搜索关键词
    const validation = IngredientService.validateSearchKeyword(keyword)
    if (!validation.isValid) {
      util.showError(validation.errors[0])
      return
    }

    const offset = isLoadMore ? this.data.currentOffset : 0
    
    this.setData({ 
      isLoading: !isLoadMore,
      isSearching: true
    })
    
    try {
      const result = await IngredientService.searchIngredients(keyword, {
        category: this.data.selectedCategory,
        limit: 20,
        offset,
        showLoading: false
      })

      if (result.success) {
        const newResults = result.data.ingredients
        const searchResults = isLoadMore 
          ? [...this.data.searchResults, ...newResults]
          : newResults

        this.setData({ 
          searchResults,
          hasMore: result.data.hasMore,
          currentOffset: offset + newResults.length,
          isLoading: false,
          isSearching: false
        })
      }
      
    } catch (error) {
      console.error('搜索失败:', error)
      this.setData({ 
        isLoading: false,
        isSearching: false
      })
      
      if (error.message !== 'EMPTY_KEYWORD') {
        util.showError('搜索失败，请重试')
      }
    }
  },

  // 执行优化搜索
  async performOptimizedSearch(keyword, isLoadMore = false) {
    // 验证搜索关键词
    const validation = IngredientService.validateSearchKeyword(keyword)
    if (!validation.isValid) {
      util.showError(validation.errors[0])
      return
    }

    const offset = isLoadMore ? this.data.currentOffset : 0
    
    this.setData({ 
      isLoading: !isLoadMore,
      isSearching: true
    })
    
    try {
      const result = await IngredientService.optimizedSearch(keyword, {
        category: this.data.selectedCategory,
        limit: 20,
        offset,
        showLoading: false
      })

      if (result.success) {
        const newResults = result.data.ingredients
        const searchResults = isLoadMore 
          ? [...this.data.searchResults, ...newResults]
          : newResults

        this.setData({ 
          searchResults,
          hasMore: result.data.hasMore,
          currentOffset: offset + newResults.length,
          isLoading: false,
          isSearching: false,
          searchFromCache: result.fromCache || false
        })

        // 显示缓存提示
        if (result.fromCache && !isLoadMore) {
          console.log('搜索结果来自缓存')
        }
      }
      
    } catch (error) {
      console.error('优化搜索失败:', error)
      this.setData({ 
        isLoading: false,
        isSearching: false
      })
      
      if (error.message !== 'EMPTY_KEYWORD') {
        util.showError('搜索失败，请重试')
      }
    }
  },

  // 加载更多搜索结果
  loadMoreResults() {
    if (this.data.hasMore && !this.data.isSearching) {
      const keyword = this.data.searchKeyword.trim()
      if (keyword) {
        this.performSearch(keyword, true)
      }
    }
  },

  // 选择分类筛选
  selectCategory(e) {
    const { category } = e.currentTarget.dataset
    const selectedCategory = category === this.data.selectedCategory ? '' : category
    
    this.setData({ selectedCategory })
    
    // 如果有搜索关键词，重新搜索
    const keyword = this.data.searchKeyword.trim()
    if (keyword) {
      this.performSearch(keyword)
    }
  },

  // 选择历史记录
  selectHistory(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({ 
      searchKeyword: keyword,
      showSuggestions: false
    })
    this.performSearch(keyword)
  },

  // 清除搜索历史
  async clearHistory() {
    try {
      const confirmed = await util.showConfirm('确定要清除搜索历史吗？')
      if (confirmed) {
        const success = await IngredientService.clearSearchHistory()
        if (success) {
          this.setData({ searchHistory: [] })
          // 同时清除本地缓存
          util.removeStorage('searchHistory')
        }
      }
    } catch (error) {
      console.error('清除搜索历史失败:', error)
    }
  },

  // 选择热门食材
  selectIngredient(e) {
    const { id, name } = e.currentTarget.dataset
    
    // 将选择的食材作为搜索关键词
    this.setData({ 
      searchKeyword: name,
      showSuggestions: false
    })
    this.performSearch(name)
  },

  // 查看食材详情
  viewIngredientDetail(e) {
    const { id } = e.currentTarget.dataset
    if (id) {
      wx.navigateTo({
        url: `/pages/nutrition-query/detail?id=${id}`
      })
    } else {
      util.showError('食材信息不完整')
    }
  },

  // 清除搜索
  clearSearch() {
    this.setData({
      searchKeyword: '',
      searchResults: [],
      searchSuggestions: [],
      showSuggestions: false,
      selectedCategory: '',
      hasMore: false,
      currentOffset: 0
    })
  },

  // 获取营养等级样式
  getGradeStyle(grade) {
    return `background-color: ${IngredientService.getGradeColor(grade)}; color: white;`
  },

  // 格式化营养信息
  formatNutrition(nutrition) {
    return IngredientService.formatNutritionDisplay(nutrition)
  },

  // 页面滚动到底部
  onReachBottom() {
    this.loadMoreResults()
  },

  // 下拉刷新
  async onPullDownRefresh() {
    try {
      await Promise.all([
        this.loadPopularIngredients(),
        this.loadSearchHistory()
      ])
      
      // 如果有搜索关键词，重新搜索
      const keyword = this.data.searchKeyword.trim()
      if (keyword) {
        await this.performSearch(keyword)
      }
      
      wx.stopPullDownRefresh()
      util.showSuccess('刷新成功')
    } catch (error) {
      wx.stopPullDownRefresh()
      console.error('刷新失败:', error)
    }
  }
})