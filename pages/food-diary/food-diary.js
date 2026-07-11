// pages/food-diary/food-diary.js
const { createResponsivePage } = require('../../utils/responsiveMixin.simple.js');

const pageConfig = {
  data: {
    weekdays: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    dateList: [
      { date: 1, hasRecord: false, isToday: false },
      { date: 2, hasRecord: true, isToday: false },
      { date: 3, hasRecord: true, isToday: false },
      { date: 4, hasRecord: true, isToday: true },
      { date: 5, hasRecord: false, isToday: false },
      { date: 6, hasRecord: false, isToday: false },
      { date: 7, hasRecord: false, isToday: false }
    ],
    foodRecords: [
      {
        id: 1,
        image: '/images/emanuel-ekstrom-KJOUnsGXq58-unsplash.jpg'
      },
      {
        id: 2,
        image: '/images/ernest-porzi-Z-Y6I45f9kQ-unsplash.jpg'
      },
      {
        id: 3,
        image: '/images/jimmy-dean-Yn0l7uwBrpw-unsplash.jpg'
      },
      {
        id: 4,
        image: '/images/khloe-arledge-ND3edEmzcdQ-unsplash.jpg'
      },
      {
        id: 5,
        image: '/images/lauren-mancke-sil2Hx4iupI-unsplash.jpg'
      },
      {
        id: 6,
        image: '/images/lily-banse--YHSwy6uqvk-unsplash.jpg'
      },
      {
        id: 7,
        image: '/images/rachel-park-hrlvr2ZlUNk-unsplash.jpg'
      },
      {
        id: 8,
        image: '/images/anh-nguyen-kcA-c3f_3FE-unsplash.jpg'
      }
    ]
  },

  onLoad() {
    console.log('食物日记页面加载')
  },

  // 返回上一页
  goBack() {
    wx.navigateBack()
  },

  // 选择日期
  selectDate(e) {
    const { date } = e.currentTarget.dataset
    console.log('选择日期:', date)
    
    // 更新选中状态
    const dateList = this.data.dateList.map(item => ({
      ...item,
      isToday: item.date === date
    }))
    
    this.setData({ dateList })
  },

  // 查看食物详情
  viewFoodDetail(e) {
    const { id } = e.currentTarget.dataset
    console.log('查看食物详情:', id)
    
    wx.navigateTo({
      url: `/pages/food-detail/food-detail?id=${id}`
    })
  },

  // 添加食物
  addFood() {
    console.log('添加食物')
    
    wx.navigateTo({
      url: '/pages/add-food/add-food'
    })
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    console.log('下拉刷新')
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '我的健康饮食日记',
      path: '/pages/food-diary/food-diary',
      imageUrl: '/images/emanuel-ekstrom-KJOUnsGXq58-unsplash.jpg'
    }
  }
}

// 使用响应式页面创建器
Page(createResponsivePage(pageConfig));