// pages/diet-history/diet-history.js
const util = require('../../utils/util')
const DietRecordRepository = require('../../models/repositories/dietRecordRepository')

Page({
  data: {
    // 筛选条件
    searchKeyword: '',
    selectedDateRange: {
      start: '',
      end: ''
    },
    selectedMealType: '',
    mealTypes: [
      { value: '', label: '全部餐次' },
      { value: 'breakfast', label: '早餐' },
      { value: 'lunch', label: '午餐' },
      { value: 'dinner', label: '晚餐' },
      { value: 'snack', label: '加餐' }
    ],
    
    // 记录数据
    dietRecords: [],
    groupedRecords: {},
    
    // 分页
    currentPage: 1,
    pageSize: 20,
    hasMore: true,
    loading: false,
    
    // 界面状态
    showDatePicker: false,
    datePickerType: 'start', // 'start' | 'end'
    showMealTypeSelector: false,
    
    // 统计信息
    totalRecords: 0,
    totalDays: 0,
    averageCalories: 0,
    
    // 选择模式
    selectionMode: false,
    selectedRecords: [],
    
    // 排序方式
    sortBy: 'date', // 'date' | 'calories' | 'mealType'
    sortOrder: 'desc', // 'asc' | 'desc'
    
    // 计算属性
    selectedMealTypeLabel: '全部',
    selectedMealTypeIndex: 0
  },

  onLoad(options) {
    this.initPage(options)
  },

  onShow() {
    // 页面显示时刷新数据
    this.loadDietRecords(true)
  },

  onPullDownRefresh() {
    this.loadDietRecords(true)
    wx.stopPullDownRefresh()
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadDietRecords(false)
    }
  },

  // 初始化页面
  initPage(options) {
    // 设置默认日期范围（最近30天）
    const endDate = util.getToday()
    const startDate = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000)
      .toISOString().split('T')[0]
    
    this.setData({
      selectedDateRange: {
        start: startDate,
        end: endDate
      }
    })

    // 如果从其他页面传入了筛选条件
    if (options.mealType) {
      this.setData({
        selectedMealType: options.mealType
      })
      // 更新选中餐次的标签
      this.updateSelectedMealTypeLabel()
    }

    if (options.date) {
      this.setData({
        selectedDateRange: {
          start: options.date,
          end: options.date
        }
      })
    }

    // 加载数据
    this.loadDietRecords(true)
  },

  // 加载饮食记录
  async loadDietRecords(refresh = false) {
    if (this.data.loading) return

    this.setData({ loading: true })

    try {
      const currentPage = refresh ? 1 : this.data.currentPage + 1
      const offset = (currentPage - 1) * this.data.pageSize

      // 构建查询条件
      const searchOptions = {
        mealType: this.data.selectedMealType || null,
        limit: this.data.pageSize,
        offset: offset
      }

      // 模拟数据库查询（实际应该调用API）
      const existingRecords = util.getStorage('dietRecords', [])
      let filteredRecords = this.filterRecords(existingRecords)
      
      // 排序
      filteredRecords = this.sortRecords(filteredRecords)
      
      // 分页
      const paginatedRecords = filteredRecords.slice(offset, offset + this.data.pageSize)
      const hasMore = filteredRecords.length > offset + this.data.pageSize

      // 更新数据
      const newRecords = refresh ? paginatedRecords : [...this.data.dietRecords, ...paginatedRecords]
      const groupedRecords = this.groupRecordsByDate(newRecords)

      this.setData({
        dietRecords: newRecords,
        groupedRecords,
        currentPage,
        hasMore,
        totalRecords: filteredRecords.length
      })

      // 计算统计信息
      this.calculateStatistics(filteredRecords)

    } catch (error) {
      console.error('加载饮食记录失败:', error)
      util.showError('加载失败，请重试')
    } finally {
      this.setData({ loading: false })
    }
  },

  // 筛选记录
  filterRecords(records) {
    let filtered = records

    // 日期范围筛选
    if (this.data.selectedDateRange.start && this.data.selectedDateRange.end) {
      filtered = filtered.filter(record => 
        record.date >= this.data.selectedDateRange.start && 
        record.date <= this.data.selectedDateRange.end
      )
    }

    // 餐次筛选
    if (this.data.selectedMealType) {
      filtered = filtered.filter(record => record.mealType === this.data.selectedMealType)
    }

    // 关键词搜索
    if (this.data.searchKeyword.trim()) {
      const keyword = this.data.searchKeyword.toLowerCase()
      filtered = filtered.filter(record => {
        const searchText = [
          record.mealTypeName || '',
          record.notes || '',
          ...(record.ingredients || []).map(ing => ing.ingredientName || '')
        ].join(' ').toLowerCase()
        
        return searchText.includes(keyword)
      })
    }

    return filtered
  },

  // 排序记录
  sortRecords(records) {
    return records.sort((a, b) => {
      let aValue, bValue

      switch (this.data.sortBy) {
        case 'date':
          aValue = new Date(a.date + ' ' + (a.mealTime || '00:00'))
          bValue = new Date(b.date + ' ' + (b.mealTime || '00:00'))
          break
        case 'calories':
          aValue = a.totalNutrition?.calories || 0
          bValue = b.totalNutrition?.calories || 0
          break
        case 'mealType':
          const mealOrder = { breakfast: 1, lunch: 2, dinner: 3, snack: 4 }
          aValue = mealOrder[a.mealType] || 5
          bValue = mealOrder[b.mealType] || 5
          break
        default:
          return 0
      }

      if (this.data.sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1
      } else {
        return aValue < bValue ? 1 : -1
      }
    })
  },

  // 按日期分组记录
  groupRecordsByDate(records) {
    const grouped = {}
    
    records.forEach(record => {
      const date = record.date
      if (!grouped[date]) {
        grouped[date] = {
          date,
          records: [],
          totalCalories: 0,
          mealCount: 0
        }
      }
      
      // 为记录添加食材文本
      if (record.ingredients && record.ingredients.length > 0) {
        record.ingredientsText = record.ingredients.map(ing => ing.ingredientName).join('、')
      } else {
        record.ingredientsText = '暂无食材信息'
      }
      
      grouped[date].records.push(record)
      grouped[date].totalCalories += record.totalNutrition?.calories || 0
      grouped[date].mealCount++
    })

    // 转换为数组并排序
    return Object.values(grouped).sort((a, b) => 
      this.data.sortOrder === 'desc' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)
    )
  },

  // 计算统计信息
  calculateStatistics(records) {
    if (records.length === 0) {
      this.setData({
        totalDays: 0,
        averageCalories: 0
      })
      return
    }

    const uniqueDates = [...new Set(records.map(record => record.date))]
    const totalCalories = records.reduce((sum, record) => 
      sum + (record.totalNutrition?.calories || 0), 0
    )

    this.setData({
      totalDays: uniqueDates.length,
      averageCalories: Math.round(totalCalories / uniqueDates.length)
    })
  },

  // 搜索输入
  onSearchInput(e) {
    const keyword = e.detail.value
    this.setData({ searchKeyword: keyword })
    
    // 防抖搜索
    clearTimeout(this.searchTimer)
    this.searchTimer = setTimeout(() => {
      this.loadDietRecords(true)
    }, 500)
  },

  // 清空搜索
  clearSearch() {
    this.setData({ searchKeyword: '' })
    this.loadDietRecords(true)
  },

  // 显示日期选择器
  showDatePicker(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      showDatePicker: true,
      datePickerType: type
    })
  },

  // 日期选择
  onDateChange(e) {
    const date = e.detail.value
    const type = this.data.datePickerType
    
    const selectedDateRange = { ...this.data.selectedDateRange }
    selectedDateRange[type] = date

    // 确保开始日期不晚于结束日期
    if (selectedDateRange.start && selectedDateRange.end) {
      if (selectedDateRange.start > selectedDateRange.end) {
        if (type === 'start') {
          selectedDateRange.end = selectedDateRange.start
        } else {
          selectedDateRange.start = selectedDateRange.end
        }
      }
    }

    this.setData({
      selectedDateRange,
      showDatePicker: false
    })

    this.loadDietRecords(true)
  },

  // 取消日期选择
  cancelDatePicker() {
    this.setData({ showDatePicker: false })
  },

  // 显示餐次选择器
  showMealTypeSelector() {
    this.setData({ showMealTypeSelector: true })
  },

  // 餐次选择
  onMealTypeChange(e) {
    const index = e.detail.value
    const selectedMealType = this.data.mealTypes[index].value
    
    this.setData({
      selectedMealType,
      selectedMealTypeIndex: index,
      showMealTypeSelector: false
    })

    // 更新选中餐次的标签
    this.updateSelectedMealTypeLabel()

    this.loadDietRecords(true)
  },

  // 更新选中餐次的标签和索引
  updateSelectedMealTypeLabel() {
    const { selectedMealType, mealTypes } = this.data
    let label = '全部'
    let index = 0
    
    if (selectedMealType) {
      const mealTypeIndex = mealTypes.findIndex(item => item.value === selectedMealType)
      if (mealTypeIndex !== -1) {
        label = mealTypes[mealTypeIndex].label
        index = mealTypeIndex
      }
    }
    
    this.setData({
      selectedMealTypeLabel: label,
      selectedMealTypeIndex: index
    })
  },

  // 取消餐次选择
  cancelMealTypeSelector() {
    this.setData({ showMealTypeSelector: false })
  },

  // 切换排序方式
  toggleSort(e) {
    const sortBy = e.currentTarget.dataset.sort
    let sortOrder = 'desc'

    if (this.data.sortBy === sortBy) {
      sortOrder = this.data.sortOrder === 'desc' ? 'asc' : 'desc'
    }

    this.setData({ sortBy, sortOrder })
    this.loadDietRecords(true)
  },

  // 查看记录详情
  viewRecordDetail(e) {
    const recordId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/diet-history/detail?id=${recordId}`
    })
  },

  // 编辑记录
  editRecord(e) {
    const recordId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/diet-record/diet-record?mode=edit&id=${recordId}`
    })
  },

  // 删除记录
  async deleteRecord(e) {
    const recordId = e.currentTarget.dataset.id
    const record = this.data.dietRecords.find(r => r.id === recordId)
    
    if (!record) return

    const confirmed = await util.showConfirm(
      `确定要删除${record.date} ${record.mealTypeName}的记录吗？`,
      '删除确认'
    )

    if (!confirmed) return

    try {
      wx.showLoading({ title: '删除中...' })

      // 从本地存储中删除（实际应该调用API）
      const existingRecords = util.getStorage('dietRecords', [])
      const updatedRecords = existingRecords.filter(r => r.id !== recordId)
      util.setStorage('dietRecords', updatedRecords)

      wx.hideLoading()
      util.showSuccess('删除成功')

      // 刷新列表
      this.loadDietRecords(true)

    } catch (error) {
      wx.hideLoading()
      console.error('删除记录失败:', error)
      util.showError('删除失败，请重试')
    }
  },

  // 切换选择模式
  toggleSelectionMode() {
    this.setData({
      selectionMode: !this.data.selectionMode,
      selectedRecords: []
    })
  },

  // 选择记录
  toggleRecordSelection(e) {
    const recordId = e.currentTarget.dataset.id
    const selectedRecords = [...this.data.selectedRecords]
    
    const index = selectedRecords.indexOf(recordId)
    if (index > -1) {
      selectedRecords.splice(index, 1)
    } else {
      selectedRecords.push(recordId)
    }

    this.setData({ selectedRecords })
  },

  // 全选/取消全选
  toggleSelectAll() {
    const allSelected = this.data.selectedRecords.length === this.data.dietRecords.length
    const selectedRecords = allSelected ? [] : this.data.dietRecords.map(record => record.id)
    
    this.setData({ selectedRecords })
  },

  // 批量删除
  async batchDelete() {
    if (this.data.selectedRecords.length === 0) {
      util.showError('请选择要删除的记录')
      return
    }

    const confirmed = await util.showConfirm(
      `确定要删除选中的${this.data.selectedRecords.length}条记录吗？`,
      '批量删除确认'
    )

    if (!confirmed) return

    try {
      wx.showLoading({ title: '删除中...' })

      // 从本地存储中批量删除（实际应该调用API）
      const existingRecords = util.getStorage('dietRecords', [])
      const updatedRecords = existingRecords.filter(r => 
        !this.data.selectedRecords.includes(r.id)
      )
      util.setStorage('dietRecords', updatedRecords)

      wx.hideLoading()
      util.showSuccess(`成功删除${this.data.selectedRecords.length}条记录`)

      // 退出选择模式并刷新列表
      this.setData({
        selectionMode: false,
        selectedRecords: []
      })
      this.loadDietRecords(true)

    } catch (error) {
      wx.hideLoading()
      console.error('批量删除失败:', error)
      util.showError('删除失败，请重试')
    }
  },

  // 快速筛选
  quickFilter(e) {
    const filter = e.currentTarget.dataset.filter
    const today = util.getToday()
    let startDate, endDate

    switch (filter) {
      case 'today':
        startDate = endDate = today
        break
      case 'week':
        const weekRange = util.getThisWeek()
        startDate = weekRange.start
        endDate = weekRange.end
        break
      case 'month':
        startDate = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000)
          .toISOString().split('T')[0]
        endDate = today
        break
      default:
        return
    }

    this.setData({
      selectedDateRange: { start: startDate, end: endDate }
    })

    this.loadDietRecords(true)
  },

  // 导出数据
  async exportData() {
    try {
      wx.showLoading({ title: '导出中...' })

      const records = this.filterRecords(util.getStorage('dietRecords', []))
      
      if (records.length === 0) {
        wx.hideLoading()
        util.showError('没有可导出的数据')
        return
      }

      // 生成CSV格式数据
      const csvData = this.generateCSVData(records)
      
      // 保存到临时文件
      const fs = wx.getFileSystemManager()
      const fileName = `diet_records_${util.formatTime(new Date(), 'YYYY-MM-DD')}.csv`
      const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`
      
      fs.writeFileSync(filePath, csvData, 'utf8')

      wx.hideLoading()

      // 分享文件
      wx.shareFileMessage({
        filePath: filePath,
        fileName: fileName,
        success: () => {
          util.showSuccess('导出成功')
        },
        fail: (error) => {
          console.error('分享文件失败:', error)
          util.showError('导出失败')
        }
      })

    } catch (error) {
      wx.hideLoading()
      console.error('导出数据失败:', error)
      util.showError('导出失败，请重试')
    }
  },

  // 生成CSV数据
  generateCSVData(records) {
    const headers = ['日期', '餐次', '时间', '食材', '重量(g)', '热量(kcal)', '蛋白质(g)', '脂肪(g)', '碳水(g)', '备注']
    const rows = [headers.join(',')]

    records.forEach(record => {
      record.ingredients.forEach(ingredient => {
        const row = [
          record.date,
          record.mealTypeName || record.mealType,
          record.mealTime || '',
          ingredient.ingredientName || '',
          ingredient.weight || 0,
          Math.round(ingredient.nutrition?.calories || 0),
          Math.round((ingredient.nutrition?.protein || 0) * 10) / 10,
          Math.round((ingredient.nutrition?.fat || 0) * 10) / 10,
          Math.round((ingredient.nutrition?.carbohydrates || 0) * 10) / 10,
          record.notes || ''
        ]
        rows.push(row.join(','))
      })
    })

    return rows.join('\n')
  },

  // 复制记录
  copyRecord(e) {
    const recordId = e.currentTarget.dataset.id
    const record = this.data.dietRecords.find(r => r.id === recordId)
    
    if (!record) return

    // 跳转到记录页面并传入复制数据
    const copyData = {
      ingredients: record.ingredients,
      mealType: record.mealType,
      notes: record.notes
    }

    wx.navigateTo({
      url: `/pages/diet-record/diet-record?mode=copy&data=${encodeURIComponent(JSON.stringify(copyData))}`
    })
  },

  // 查看营养分析
  viewNutritionAnalysis() {
    const records = this.filterRecords(util.getStorage('dietRecords', []))
    
    if (records.length === 0) {
      util.showError('没有可分析的数据')
      return
    }

    wx.navigateTo({
      url: `/pages/reports/reports?startDate=${this.data.selectedDateRange.start}&endDate=${this.data.selectedDateRange.end}`
    })
  }
})