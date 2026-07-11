// components/InteractionBar.js
// 互动操作栏组件

const FeedbackService = require('../services/feedbackService')
const InteractionUtils = require('../utils/interactionUtils')

/**
 * 互动操作栏组件
 * 提供点赞、评论、分享等互动功能
 */
Component({
  properties: {
    // 推荐ID
    recommendationId: {
      type: String,
      required: true
    },
    // 推荐类型
    recommendationType: {
      type: String,
      value: 'dish'
    },
    // 初始状态
    initialLiked: {
      type: Boolean,
      value: false
    },
    // 初始评分
    initialRating: {
      type: Number,
      value: 0
    },
    // 是否显示评论按钮
    showComment: {
      type: Boolean,
      value: true
    },
    // 是否显示分享按钮
    showShare: {
      type: Boolean,
      value: true
    },
    // 是否显示评分
    showRating: {
      type: Boolean,
      value: false
    }
  },

  data: {
    liked: false,
    rating: 0,
    showRatingModal: false,
    showCommentModal: false,
    comment: '',
    submitting: false,
    feedbackStats: {
      likes: 0,
      comments: 0,
      shares: 0,
      averageRating: 0
    }
  },

  lifetimes: {
    attached() {
      this.feedbackService = new FeedbackService()
      this.initializeData()
      this.loadFeedbackStats()
    }
  },

  methods: {
    /**
     * 初始化数据
     */
    initializeData() {
      this.setData({
        liked: this.properties.initialLiked,
        rating: this.properties.initialRating
      })
    },

    /**
     * 加载反馈统计
     */
    async loadFeedbackStats() {
      try {
        const result = await this.feedbackService.getRecommendationFeedbackStats(
          this.properties.recommendationId
        )
        
        if (result.success) {
          this.setData({
            feedbackStats: result.data
          })
        }
      } catch (error) {
        console.error('加载反馈统计失败:', error)
      }
    },

    /**
     * 切换点赞状态
     */
    async toggleLike() {
      if (this.data.submitting) return

      const newLiked = !this.data.liked
      
      // 触觉反馈
      InteractionUtils.hapticFeedback(newLiked ? 'medium' : 'light')
      
      // 乐观更新UI
      this.setData({ 
        liked: newLiked,
        submitting: true
      })

      try {
        // 提交反馈
        const result = await this.feedbackService.submitFeedback({
          userId: wx.getStorageSync('userId') || 'anonymous',
          recommendationId: this.properties.recommendationId,
          recommendationType: this.properties.recommendationType,
          feedbackType: 'like',
          liked: newLiked
        })

        if (result.success) {
          // 更新统计数据
          const stats = { ...this.data.feedbackStats }
          stats.likes += newLiked ? 1 : -1
          this.setData({ feedbackStats: stats })

          // 触发父组件事件
          this.triggerEvent('like', {
            liked: newLiked,
            recommendationId: this.properties.recommendationId
          })

          // 显示反馈
          InteractionUtils.showFeedback('success', newLiked ? '已点赞' : '已取消点赞', {
            duration: 1000
          })
        } else {
          // 回滚UI状态
          this.setData({ liked: !newLiked })
          InteractionUtils.showFeedback('error', '操作失败，请重试')
        }
      } catch (error) {
        console.error('点赞操作失败:', error)
        // 回滚UI状态
        this.setData({ liked: !newLiked })
        InteractionUtils.handleError(error, '点赞操作')
      } finally {
        this.setData({ submitting: false })
      }
    },

    /**
     * 显示评论弹窗
     */
    showCommentModal() {
      this.setData({
        showCommentModal: true,
        comment: ''
      })
    },

    /**
     * 隐藏评论弹窗
     */
    hideCommentModal() {
      this.setData({
        showCommentModal: false,
        comment: ''
      })
    },

    /**
     * 评论输入
     */
    onCommentInput(e) {
      this.setData({
        comment: e.detail.value
      })
    },

    /**
     * 提交评论
     */
    async submitComment() {
      const comment = this.data.comment.trim()
      
      if (!comment) {
        InteractionUtils.showFeedback('warning', '请输入评论内容')
        return
      }

      if (comment.length > 200) {
        InteractionUtils.showFeedback('warning', '评论内容不能超过200字')
        return
      }

      this.setData({ submitting: true })
      InteractionUtils.showLoading('提交中...')

      try {
        const result = await this.feedbackService.submitFeedback({
          userId: wx.getStorageSync('userId') || 'anonymous',
          recommendationId: this.properties.recommendationId,
          recommendationType: this.properties.recommendationType,
          feedbackType: 'comment',
          comment: comment
        })

        if (result.success) {
          // 更新统计数据
          const stats = { ...this.data.feedbackStats }
          stats.comments += 1
          this.setData({ feedbackStats: stats })

          // 触发父组件事件
          this.triggerEvent('comment', {
            comment: comment,
            recommendationId: this.properties.recommendationId
          })

          // 隐藏弹窗
          this.hideCommentModal()

          InteractionUtils.showFeedback('success', '评论提交成功')
          InteractionUtils.hapticFeedback('light')
        } else {
          InteractionUtils.showFeedback('error', result.message || '评论提交失败')
        }
      } catch (error) {
        console.error('提交评论失败:', error)
        InteractionUtils.handleError(error, '提交评论')
      } finally {
        InteractionUtils.hideLoading()
        this.setData({ submitting: false })
      }
    },

    /**
     * 分享功能
     */
    async onShare() {
      try {
        // 记录分享行为
        await this.feedbackService.submitFeedback({
          userId: wx.getStorageSync('userId') || 'anonymous',
          recommendationId: this.properties.recommendationId,
          recommendationType: this.properties.recommendationType,
          feedbackType: 'share',
          shared: true
        })

        // 更新统计数据
        const stats = { ...this.data.feedbackStats }
        stats.shares += 1
        this.setData({ feedbackStats: stats })

        // 触发父组件事件
        this.triggerEvent('share', {
          recommendationId: this.properties.recommendationId
        })

        wx.showToast({
          title: '分享成功',
          icon: 'success'
        })
      } catch (error) {
        console.error('分享失败:', error)
      }
    },

    /**
     * 显示评分弹窗
     */
    showRatingModal() {
      this.setData({
        showRatingModal: true
      })
    },

    /**
     * 隐藏评分弹窗
     */
    hideRatingModal() {
      this.setData({
        showRatingModal: false
      })
    },

    /**
     * 评分点击
     */
    onRatingTap(e) {
      const rating = parseInt(e.currentTarget.dataset.rating)
      this.setData({ rating })
    },

    /**
     * 提交评分
     */
    async submitRating() {
      if (this.data.rating === 0) {
        wx.showToast({
          title: '请选择评分',
          icon: 'none'
        })
        return
      }

      this.setData({ submitting: true })

      try {
        const result = await this.feedbackService.submitFeedback({
          userId: wx.getStorageSync('userId') || 'anonymous',
          recommendationId: this.properties.recommendationId,
          recommendationType: this.properties.recommendationType,
          feedbackType: 'rating',
          rating: this.data.rating
        })

        if (result.success) {
          // 重新加载统计数据
          await this.loadFeedbackStats()

          // 触发父组件事件
          this.triggerEvent('rating', {
            rating: this.data.rating,
            recommendationId: this.properties.recommendationId
          })

          // 隐藏弹窗
          this.hideRatingModal()

          wx.showToast({
            title: '评分提交成功',
            icon: 'success'
          })
        } else {
          wx.showToast({
            title: result.message || '评分提交失败',
            icon: 'none'
          })
        }
      } catch (error) {
        console.error('提交评分失败:', error)
        wx.showToast({
          title: '网络错误，请重试',
          icon: 'none'
        })
      } finally {
        this.setData({ submitting: false })
      }
    },

    /**
     * 格式化数字显示
     */
    formatNumber(num) {
      if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'k'
      }
      return num.toString()
    }
  }
})