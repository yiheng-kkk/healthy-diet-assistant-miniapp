// services/userService.js
// 用户服务层 - 前端API接口

const util = require('../utils/util')

/**
 * 用户服务类
 * 提供用户相关的API调用接口
 */
class UserService {
  
  /**
   * 用户登录
   * @returns {Promise<object>} 登录结果
   */
  static async login() {
    try {
      wx.showLoading({ title: '登录中...' })
      
      const result = await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'login'
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        const { user, isNewUser } = result.result.data
        
        // 保存用户信息到本地
        util.setStorage('userInfo', user)
        util.setStorage('isLoggedIn', true)
        
        // 更新全局数据
        const app = getApp()
        app.globalData.userInfo = user
        app.globalData.isLoggedIn = true

        return {
          success: true,
          user,
          isNewUser,
          message: result.result.message
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      wx.hideLoading()
      console.error('登录失败:', error)
      util.showError('登录失败，请重试')
      throw error
    }
  }

  /**
   * 创建用户
   * @param {object} userData 用户数据
   * @returns {Promise<object>} 创建结果
   */
  static async createUser(userData) {
    try {
      wx.showLoading({ title: '创建用户中...' })
      
      const result = await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'create',
          data: userData
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        const user = result.result.data
        
        // 保存用户信息到本地
        util.setStorage('userInfo', user)
        
        // 更新全局数据
        const app = getApp()
        app.globalData.userInfo = user

        return {
          success: true,
          user,
          message: result.result.message
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      wx.hideLoading()
      console.error('创建用户失败:', error)
      util.showError('创建用户失败，请重试')
      throw error
    }
  }

  /**
   * 获取用户信息
   * @param {string} userId 用户ID（可选，不传则获取当前用户）
   * @returns {Promise<object>} 用户信息
   */
  static async getUser(userId = null) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'get',
          data: { userId }
        }
      })

      if (result.result.success) {
        return {
          success: true,
          user: result.result.data
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      console.error('获取用户信息失败:', error)
      throw error
    }
  }

  /**
   * 更新用户信息
   * @param {object} updateData 更新数据
   * @param {string} userId 用户ID（可选）
   * @returns {Promise<object>} 更新结果
   */
  static async updateUser(updateData, userId = null) {
    try {
      wx.showLoading({ title: '更新中...' })
      
      const result = await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'update',
          data: {
            userId,
            updateData
          }
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        const user = result.result.data
        
        // 更新本地存储的用户信息
        util.setStorage('userInfo', user)
        
        // 更新全局数据
        const app = getApp()
        app.globalData.userInfo = user

        util.showSuccess('更新成功')
        
        return {
          success: true,
          user,
          message: result.result.message
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      wx.hideLoading()
      console.error('更新用户信息失败:', error)
      util.showError('更新失败，请重试')
      throw error
    }
  }

  /**
   * 删除用户
   * @param {string} userId 用户ID（可选）
   * @returns {Promise<object>} 删除结果
   */
  static async deleteUser(userId = null) {
    try {
      const confirmed = await util.showConfirm('确定要删除账户吗？此操作不可恢复。')
      if (!confirmed) {
        return { success: false, message: '用户取消操作' }
      }

      wx.showLoading({ title: '删除中...' })
      
      const result = await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'delete',
          data: { userId }
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        // 清除本地数据
        util.removeStorage('userInfo')
        util.removeStorage('isLoggedIn')
        
        // 清除全局数据
        const app = getApp()
        app.globalData.userInfo = null
        app.globalData.isLoggedIn = false

        util.showSuccess('账户删除成功')
        
        return {
          success: true,
          message: result.result.message
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      wx.hideLoading()
      console.error('删除用户失败:', error)
      util.showError('删除失败，请重试')
      throw error
    }
  }

  /**
   * 获取用户资料
   * @returns {Promise<object>} 用户资料
   */
  static async getUserProfile() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'getProfile'
        }
      })

      if (result.result.success) {
        return {
          success: true,
          profile: result.result.data.profile,
          completeness: result.result.data.completeness
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      console.error('获取用户资料失败:', error)
      throw error
    }
  }

  /**
   * 更新用户资料
   * @param {object} profileData 资料数据
   * @returns {Promise<object>} 更新结果
   */
  static async updateUserProfile(profileData) {
    try {
      wx.showLoading({ title: '保存中...' })
      
      const result = await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'updateProfile',
          data: profileData
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        const { profile, completeness } = result.result.data
        
        // 更新本地存储
        util.setStorage('userInfo', profile)
        
        // 更新全局数据
        const app = getApp()
        app.globalData.userInfo = profile

        util.showSuccess('资料保存成功')
        
        return {
          success: true,
          profile,
          completeness,
          message: result.result.message
        }
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      wx.hideLoading()
      console.error('更新用户资料失败:', error)
      util.showError('保存失败，请重试')
      throw error
    }
  }

  /**
   * 检查用户登录状态
   * @returns {boolean} 是否已登录
   */
  static isLoggedIn() {
    const app = getApp()
    return app.globalData.isLoggedIn || util.getStorage('isLoggedIn', false)
  }

  /**
   * 获取当前用户信息
   * @returns {object|null} 用户信息
   */
  static getCurrentUser() {
    const app = getApp()
    return app.globalData.userInfo || util.getStorage('userInfo', null)
  }

  /**
   * 登出
   */
  static logout() {
    // 清除本地数据
    util.removeStorage('userInfo')
    util.removeStorage('isLoggedIn')
    
    // 清除全局数据
    const app = getApp()
    app.globalData.userInfo = null
    app.globalData.isLoggedIn = false

    util.showSuccess('已退出登录')
  }

  /**
   * 计算BMI
   * @param {number} weight 体重(kg)
   * @param {number} height 身高(cm)
   * @returns {number|null} BMI值
   */
  static calculateBMI(weight, height) {
    return util.calculateBMI(weight, height)
  }

  /**
   * 获取BMI状态
   * @param {number} bmi BMI值
   * @returns {object} BMI状态信息
   */
  static getBMIStatus(bmi) {
    return util.getBMIStatus(bmi)
  }

  /**
   * 验证用户数据
   * @param {object} userData 用户数据
   * @returns {object} 验证结果
   */
  static validateUserData(userData) {
    const errors = []

    // 昵称验证
    if (userData.nickname && userData.nickname.length > 20) {
      errors.push('昵称不能超过20个字符')
    }

    // 年龄验证
    if (userData.age && (userData.age < 1 || userData.age > 120)) {
      errors.push('年龄应在1-120岁之间')
    }

    // 身高验证
    if (userData.height && (userData.height < 50 || userData.height > 250)) {
      errors.push('身高应在50-250cm之间')
    }

    // 体重验证
    if (userData.weight && (userData.weight < 20 || userData.weight > 300)) {
      errors.push('体重应在20-300kg之间')
    }

    // 手机号验证
    if (userData.phone && !util.validatePhone(userData.phone)) {
      errors.push('手机号格式不正确')
    }

    // 邮箱验证
    if (userData.email && !util.validateEmail(userData.email)) {
      errors.push('邮箱格式不正确')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 格式化用户显示信息
   * @param {object} user 用户对象
   * @returns {object} 格式化后的显示信息
   */
  static formatUserDisplay(user) {
    if (!user) return null

    return {
      nickname: user.nickname || '未设置',
      avatar: user.avatar || '/images/default-avatar.png',
      age: user.age ? `${user.age}岁` : '未设置',
      gender: this.formatGender(user.gender),
      bmi: user.bmi ? user.bmi.toFixed(1) : '未计算',
      bmiStatus: user.bmi ? this.getBMIStatus(user.bmi) : null,
      healthGoal: this.formatHealthGoal(user.healthGoal),
      activityLevel: this.formatActivityLevel(user.activityLevel),
      profileCompleteness: user.profileCompleted ? '已完善' : '待完善'
    }
  }

  /**
   * 格式化性别显示
   * @param {number} gender 性别值
   * @returns {string} 性别文本
   */
  static formatGender(gender) {
    const genderMap = {
      0: '未设置',
      1: '男',
      2: '女'
    }
    return genderMap[gender] || '未设置'
  }

  /**
   * 格式化健康目标显示
   * @param {string} healthGoal 健康目标
   * @returns {string} 健康目标文本
   */
  static formatHealthGoal(healthGoal) {
    const goalMap = {
      lose_weight: '减重',
      gain_weight: '增重',
      maintain: '维持',
      muscle_gain: '增肌'
    }
    return goalMap[healthGoal] || '未设置'
  }

  /**
   * 格式化活动水平显示
   * @param {string} activityLevel 活动水平
   * @returns {string} 活动水平文本
   */
  static formatActivityLevel(activityLevel) {
    const levelMap = {
      sedentary: '久坐',
      light: '轻度活动',
      moderate: '中度活动',
      active: '高度活动',
      very_active: '极高活动'
    }
    return levelMap[activityLevel] || '未设置'
  }
}

module.exports = UserService