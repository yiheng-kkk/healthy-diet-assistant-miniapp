// pages/recommendations/detail.js
const util = require('../../utils/util')

Page({
  data: {
    recommendationId: '',
    recommendation: null,
    loading: true,
    showNutritionChart: false,
    imageError: false,
    userFeedback: {
      liked: false,
      comment: ''
    }
  },

  onLoad(options) {
    const { id } = options
    if (id) {
      this.setData({ recommendationId: id })
      this.loadRecommendationDetail(id)
    } else {
      util.showError('推荐ID不存在')
      wx.navigateBack()
    }
  },

  // 加载推荐详情
  async loadRecommendationDetail(id) {
    try {
      wx.showLoading({ title: '加载中...' })
      
      // 模拟API调用，实际应该从服务器获取数据
      const mockData = {
        1: {
          id: 1,
          mealType: '早餐',
          time: '07:00-09:00',
          dishName: '燕麦粥配水果',
          description: '营养丰富的燕麦粥，搭配新鲜蓝莓和香蕉片，为一天提供充足的能量和营养',
          imageUrl: '/images/emanuel-ekstrom-KJOUnsGXq58-unsplash.jpg',
          calories: 320,
          protein: 12,
          fat: 8,
          carbohydrates: 45,
          fiber: 6,
          sugar: 15,
          sodium: 120,
          preparationTime: 15,
          difficulty: '简单',
          servings: 1,
          ingredients: [
            { name: '燕麦片', amount: '50g', calories: 190 },
            { name: '蓝莓', amount: '30g', calories: 17 },
            { name: '香蕉', amount: '1根(100g)', calories: 89 },
            { name: '牛奶', amount: '200ml', calories: 42 },
            { name: '蜂蜜', amount: '1茶匙', calories: 21 }
          ],
          instructions: [
            '将燕麦片倒入碗中，用热水冲泡5分钟至软化',
            '加入温热的牛奶，搅拌均匀至顺滑',
            '将香蕉切成薄片，均匀铺在燕麦粥表面',
            '撒上新鲜蓝莓，增加颜色和口感',
            '最后淋上少许蜂蜜调味即可享用'
          ],
          healthBenefits: [
            '富含膳食纤维，促进肠道健康',
            '提供优质蛋白质，维持肌肉健康',
            '含有丰富的维生素C和抗氧化物质',
            '低脂肪含量，适合减重人群',
            '提供持久饱腹感，控制食欲'
          ],
          nutritionDetails: {
            vitamins: {
              vitaminC: '12mg',
              vitaminB1: '0.3mg',
              vitaminB6: '0.4mg',
              folate: '25μg'
            },
            minerals: {
              calcium: '180mg',
              iron: '2.1mg',
              magnesium: '85mg',
              potassium: '420mg'
            }
          },
          tags: ['低脂', '高纤维', '营养均衡', '快手早餐'],
          tips: [
            '可以前一晚准备，早上加热即可',
            '根据个人喜好调整蜂蜜用量',
            '可以用其他浆果替代蓝莓'
          ]
        },
        2: {
          id: 2,
          mealType: '午餐',
          time: '12:00-13:00',
          dishName: '鸡胸肉沙拉',
          description: '低脂高蛋白的鸡胸肉配新鲜蔬菜沙拉，营养均衡，口感丰富',
          imageUrl: '/images/arturrro-GdTLaWamFHw-unsplash.jpg',
          calories: 450,
          protein: 35,
          fat: 15,
          carbohydrates: 25,
          fiber: 8,
          sugar: 12,
          sodium: 380,
          preparationTime: 20,
          difficulty: '简单',
          servings: 1,
          ingredients: [
            { name: '鸡胸肉', amount: '150g', calories: 248 },
            { name: '生菜', amount: '100g', calories: 15 },
            { name: '西红柿', amount: '1个(150g)', calories: 27 },
            { name: '黄瓜', amount: '1根(100g)', calories: 16 },
            { name: '胡萝卜', amount: '50g', calories: 20 },
            { name: '橄榄油', amount: '1大勺', calories: 119 },
            { name: '柠檬汁', amount: '1茶匙', calories: 1 }
          ],
          instructions: [
            '鸡胸肉用盐和黑胡椒腌制15分钟',
            '平底锅刷少量油，中火煎鸡胸肉至两面金黄',
            '生菜洗净撕成小块，其他蔬菜洗净切块',
            '将煎好的鸡肉晾凉后切成条状',
            '所有食材混合装盘，淋上橄榄油和柠檬汁调味'
          ],
          healthBenefits: [
            '高蛋白低脂肪，适合增肌减脂',
            '富含维生素C，增强免疫力',
            '膳食纤维丰富，促进消化',
            '低热量高饱腹感',
            '提供多种维生素和矿物质'
          ],
          nutritionDetails: {
            vitamins: {
              vitaminA: '835μg',
              vitaminC: '28mg',
              vitaminK: '126μg',
              niacin: '14mg'
            },
            minerals: {
              phosphorus: '220mg',
              selenium: '27μg',
              potassium: '580mg',
              magnesium: '32mg'
            }
          },
          tags: ['高蛋白', '低脂', '减脂餐', '健身餐'],
          tips: [
            '鸡肉不要煎过头，保持嫩滑',
            '可以加入坚果增加口感',
            '调料可根据个人喜好调整'
          ]
        },
        3: {
          id: 3,
          mealType: '晚餐',
          time: '18:00-19:00',
          dishName: '蒸蛋羹配青菜',
          description: '嫩滑的蒸蛋羹搭配清爽的时令青菜，清淡营养，易于消化',
          imageUrl: '/images/deniz-altindas-jVLahCBXaJs-unsplash.jpg',
          calories: 280,
          protein: 18,
          fat: 12,
          carbohydrates: 15,
          fiber: 4,
          sugar: 8,
          sodium: 420,
          preparationTime: 25,
          difficulty: '简单',
          servings: 1,
          ingredients: [
            { name: '鸡蛋', amount: '2个', calories: 140 },
            { name: '小白菜', amount: '150g', calories: 21 },
            { name: '香菇', amount: '3朵', calories: 22 },
            { name: '胡萝卜', amount: '30g', calories: 12 },
            { name: '香油', amount: '1茶匙', calories: 40 },
            { name: '生抽', amount: '1茶匙', calories: 3 }
          ],
          instructions: [
            '鸡蛋打散，加入1.5倍温水调匀',
            '过筛去除泡沫，倒入蒸碗中',
            '水开后蒸15分钟至凝固',
            '青菜洗净，香菇切片',
            '热锅下油，爆炒青菜至软身',
            '蒸蛋出锅后淋上香油和生抽即可'
          ],
          healthBenefits: [
            '易消化吸收，适合晚餐',
            '补充优质蛋白质',
            '清淡不油腻，不增加肠胃负担',
            '富含维生素和矿物质',
            '低热量，有助于体重控制'
          ],
          nutritionDetails: {
            vitamins: {
              vitaminA: '420μg',
              vitaminD: '2μg',
              vitaminE: '1.2mg',
              folate: '65μg'
            },
            minerals: {
              calcium: '85mg',
              iron: '2.8mg',
              zinc: '1.1mg',
              selenium: '15μg'
            }
          },
          tags: ['清淡', '易消化', '营养丰富', '晚餐首选'],
          tips: [
            '蒸蛋时可盖上保鲜膜防止水汽',
            '青菜不要炒过头，保持脆嫩',
            '可以根据喜好添加其他蔬菜'
          ]
        }
      }

      const recommendation = mockData[id]
      if (recommendation) {
        this.setData({ 
          recommendation,
          loading: false 
        })
      } else {
        util.showError('推荐详情不存在')
        wx.navigateBack()
      }
    } catch (error) {
      console.error('加载推荐详情失败:', error)
      util.showError('加载失败，请重试')
    } finally {
      wx.hideLoading()
    }
  },

  // 切换营养图表显示
  toggleNutritionChart() {
    this.setData({
      showNutritionChart: !this.data.showNutritionChart
    })
  },

  // 点赞功能
  toggleLike() {
    const liked = !this.data.userFeedback.liked
    this.setData({
      'userFeedback.liked': liked
    })
    
    // 这里应该调用API保存用户反馈
    util.showSuccess(liked ? '已点赞' : '已取消点赞')
  },

  // 处理互动栏事件
  onInteractionLike(e) {
    const { liked } = e.detail
    this.setData({
      'userFeedback.liked': liked
    })
  },

  onInteractionComment(e) {
    const { comment } = e.detail
    console.log('收到评论:', comment)
  },

  onInteractionShare(e) {
    // 分享逻辑已在组件内处理
    console.log('分享完成')
  },

  onInteractionRating(e) {
    const { rating } = e.detail
    console.log('收到评分:', rating)
  },

  // 分享功能
  onShareAppMessage() {
    const { recommendation } = this.data
    return {
      title: `推荐美食：${recommendation.dishName}`,
      path: `/pages/recommendations/detail?id=${recommendation.id}`,
      imageUrl: recommendation.imageUrl
    }
  },

  // 添加到饮食记录
  addToRecord() {
    const { recommendation } = this.data
    wx.navigateTo({
      url: `/pages/diet-record/diet-record?from=recommendation&data=${JSON.stringify(recommendation)}`
    })
  },

  // 预览图片
  previewImage() {
    const { recommendation } = this.data
    wx.previewImage({
      urls: [recommendation.imageUrl],
      current: recommendation.imageUrl
    })
  },

  // 处理图片加载错误
  onImageError() {
    this.setData({ imageError: true })
  },

  // 返回上一页
  goBack() {
    wx.navigateBack()
  }
})