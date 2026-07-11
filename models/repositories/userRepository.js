// models/repositories/userRepository.js
// 用户数据访问层 - CRUD操作接口

const User = require('../User')
const UserValidator = require('../validators/userValidator')

/**
 * 用户数据仓库
 * 提供用户数据的CRUD操作接口
 */
class UserRepository {
  
  constructor(database) {
    this.db = database
    this.collection = 'users'
  }

  /**
   * 创建新用户
   * @param {object} userData 用户数据
   * @returns {Promise<User>} 创建的用户实例
   */
  async create(userData) {
    try {
      // 数据验证
      const validation = UserValidator.validateUserData(userData)
      if (!validation.isValid) {
        throw new Error(`数据验证失败: ${validation.errors.join(', ')}`)
      }

      // 检查openid是否已存在
      const existingUser = await this.findByOpenid(userData.openid)
      if (existingUser) {
        throw new Error('用户已存在')
      }

      // 创建用户实例
      const user = new User(userData)
      user.calculateBMI()
      user.checkProfileCompleteness()

      // 保存到数据库
      const document = user.toDocument()
      const result = await this.db.collection(this.collection).add({
        data: document
      })

      // 返回带有ID的用户实例
      user.id = result._id
      return user

    } catch (error) {
      console.error('创建用户失败:', error)
      throw error
    }
  }

  /**
   * 根据ID查找用户
   * @param {string} userId 用户ID
   * @returns {Promise<User|null>} 用户实例或null
   */
  async findById(userId) {
    try {
      const result = await this.db.collection(this.collection).doc(userId).get()
      
      if (!result.data) {
        return null
      }

      return User.fromDocument({
        _id: userId,
        ...result.data
      })

    } catch (error) {
      console.error('查找用户失败:', error)
      throw error
    }
  }

  /**
   * 根据openid查找用户
   * @param {string} openid 微信openid
   * @returns {Promise<User|null>} 用户实例或null
   */
  async findByOpenid(openid) {
    try {
      const result = await this.db.collection(this.collection)
        .where({
          openid: openid
        })
        .limit(1)
        .get()

      if (result.data.length === 0) {
        return null
      }

      const userData = result.data[0]
      return User.fromDocument({
        _id: userData._id,
        ...userData
      })

    } catch (error) {
      console.error('根据openid查找用户失败:', error)
      throw error
    }
  }

  /**
   * 根据unionid查找用户
   * @param {string} unionid 微信unionid
   * @returns {Promise<User|null>} 用户实例或null
   */
  async findByUnionid(unionid) {
    try {
      if (!unionid) {
        return null
      }

      const result = await this.db.collection(this.collection)
        .where({
          unionid: unionid
        })
        .limit(1)
        .get()

      if (result.data.length === 0) {
        return null
      }

      const userData = result.data[0]
      return User.fromDocument({
        _id: userData._id,
        ...userData
      })

    } catch (error) {
      console.error('根据unionid查找用户失败:', error)
      throw error
    }
  }

  /**
   * 更新用户信息
   * @param {string} userId 用户ID
   * @param {object} updateData 更新数据
   * @returns {Promise<User>} 更新后的用户实例
   */
  async update(userId, updateData) {
    try {
      // 数据验证
      const validation = UserValidator.validateUpdateData(updateData)
      if (!validation.isValid) {
        throw new Error(`数据验证失败: ${validation.errors.join(', ')}`)
      }

      // 获取现有用户
      const existingUser = await this.findById(userId)
      if (!existingUser) {
        throw new Error('用户不存在')
      }

      // 更新用户数据
      existingUser.update(updateData)

      // 保存到数据库
      const document = existingUser.toDocument()
      await this.db.collection(this.collection).doc(userId).update({
        data: document
      })

      return existingUser

    } catch (error) {
      console.error('更新用户失败:', error)
      throw error
    }
  }

  /**
   * 更新用户最后登录时间
   * @param {string} userId 用户ID
   * @returns {Promise<void>}
   */
  async updateLastLogin(userId) {
    try {
      const now = new Date()
      await this.db.collection(this.collection).doc(userId).update({
        data: {
          lastLoginAt: now,
          updatedAt: now
        }
      })

    } catch (error) {
      console.error('更新最后登录时间失败:', error)
      throw error
    }
  }

  /**
   * 软删除用户（设置为非活跃状态）
   * @param {string} userId 用户ID
   * @returns {Promise<void>}
   */
  async softDelete(userId) {
    try {
      await this.db.collection(this.collection).doc(userId).update({
        data: {
          isActive: false,
          updatedAt: new Date()
        }
      })

    } catch (error) {
      console.error('软删除用户失败:', error)
      throw error
    }
  }

  /**
   * 硬删除用户（物理删除）
   * @param {string} userId 用户ID
   * @returns {Promise<void>}
   */
  async hardDelete(userId) {
    try {
      await this.db.collection(this.collection).doc(userId).remove()

    } catch (error) {
      console.error('硬删除用户失败:', error)
      throw error
    }
  }

  /**
   * 获取用户列表（分页）
   * @param {object} options 查询选项
   * @returns {Promise<object>} 用户列表和分页信息
   */
  async findAll(options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        isActive = true,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = options

      const skip = (page - 1) * limit

      // 构建查询条件
      let query = this.db.collection(this.collection)
      
      if (isActive !== undefined) {
        query = query.where({
          isActive: isActive
        })
      }

      // 排序
      query = query.orderBy(sortBy, sortOrder)

      // 分页
      query = query.skip(skip).limit(limit)

      const result = await query.get()

      // 转换为用户实例
      const users = result.data.map(userData => 
        User.fromDocument({
          _id: userData._id,
          ...userData
        })
      )

      // 获取总数
      const countResult = await this.db.collection(this.collection)
        .where({ isActive: isActive })
        .count()

      return {
        users,
        pagination: {
          page,
          limit,
          total: countResult.total,
          pages: Math.ceil(countResult.total / limit)
        }
      }

    } catch (error) {
      console.error('获取用户列表失败:', error)
      throw error
    }
  }

  /**
   * 搜索用户
   * @param {string} keyword 搜索关键词
   * @param {object} options 搜索选项
   * @returns {Promise<Array<User>>} 用户列表
   */
  async search(keyword, options = {}) {
    try {
      const { limit = 20, isActive = true } = options

      // 构建搜索条件（模糊匹配昵称）
      const result = await this.db.collection(this.collection)
        .where({
          isActive: isActive,
          nickname: new RegExp(keyword, 'i')
        })
        .limit(limit)
        .get()

      // 转换为用户实例
      const users = result.data.map(userData => 
        User.fromDocument({
          _id: userData._id,
          ...userData
        })
      )

      return users

    } catch (error) {
      console.error('搜索用户失败:', error)
      throw error
    }
  }

  /**
   * 统计用户数量
   * @param {object} conditions 统计条件
   * @returns {Promise<number>} 用户数量
   */
  async count(conditions = {}) {
    try {
      let query = this.db.collection(this.collection)

      // 添加查询条件
      if (Object.keys(conditions).length > 0) {
        query = query.where(conditions)
      }

      const result = await query.count()
      return result.total

    } catch (error) {
      console.error('统计用户数量失败:', error)
      throw error
    }
  }

  /**
   * 批量更新用户
   * @param {Array} updates 更新数据数组 [{userId, updateData}]
   * @returns {Promise<Array>} 更新结果数组
   */
  async batchUpdate(updates) {
    try {
      const results = []

      for (const { userId, updateData } of updates) {
        try {
          const user = await this.update(userId, updateData)
          results.push({ userId, success: true, user })
        } catch (error) {
          results.push({ userId, success: false, error: error.message })
        }
      }

      return results

    } catch (error) {
      console.error('批量更新用户失败:', error)
      throw error
    }
  }

  /**
   * 获取用户统计信息
   * @returns {Promise<object>} 统计信息
   */
  async getStatistics() {
    try {
      const totalUsers = await this.count({ isActive: true })
      const newUsersToday = await this.count({
        isActive: true,
        createdAt: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0))
        }
      })

      // 按性别统计
      const maleCount = await this.count({ isActive: true, gender: 1 })
      const femaleCount = await this.count({ isActive: true, gender: 2 })

      // 按健康目标统计
      const goalStats = {}
      const goals = ['lose_weight', 'gain_weight', 'maintain', 'muscle_gain']
      
      for (const goal of goals) {
        goalStats[goal] = await this.count({ isActive: true, healthGoal: goal })
      }

      return {
        totalUsers,
        newUsersToday,
        genderDistribution: {
          male: maleCount,
          female: femaleCount,
          unknown: totalUsers - maleCount - femaleCount
        },
        healthGoalDistribution: goalStats
      }

    } catch (error) {
      console.error('获取用户统计信息失败:', error)
      throw error
    }
  }
}

module.exports = UserRepository