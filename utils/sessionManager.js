// utils/sessionManager.js
// 会话管理器

const AuthUtils = require('./auth')

/**
 * 会话管理器
 * 提供用户会话的创建、验证、更新和销毁功能
 */
class SessionManager {

  /**
   * 创建用户会话
   * @param {string} userId 用户ID
   * @param {object} sessionData 会话数据
   * @param {object} options 选项
   * @returns {object} 会话信息
   */
  static createSession(userId, sessionData = {}, options = {}) {
    const {
      expiresIn = '7d',
      deviceInfo = {},
      permissions = []
    } = options

    const sessionId = AuthUtils.generateSessionId()
    const now = Date.now()
    const expiresAt = now + AuthUtils.parseExpiresIn(expiresIn) * 1000

    const session = {
      sessionId,
      userId,
      createdAt: now,
      updatedAt: now,
      expiresAt,
      isActive: true,
      deviceInfo,
      permissions,
      ...sessionData
    }

    // 保存到本地存储
    this.saveSessionToStorage(sessionId, session)

    return {
      sessionId,
      session,
      expiresAt: new Date(expiresAt)
    }
  }

  /**
   * 获取会话信息
   * @param {string} sessionId 会话ID
   * @returns {object|null} 会话信息
   */
  static getSession(sessionId) {
    try {
      if (!sessionId) {
        return null
      }

      const sessionKey = this.getSessionStorageKey(sessionId)
      const session = wx.getStorageSync(sessionKey)

      if (!session) {
        return null
      }

      // 检查会话是否过期
      if (session.expiresAt && session.expiresAt < Date.now()) {
        this.destroySession(sessionId)
        return null
      }

      // 检查会话是否活跃
      if (!session.isActive) {
        return null
      }

      return session

    } catch (error) {
      console.error('获取会话失败:', error)
      return null
    }
  }

  /**
   * 更新会话信息
   * @param {string} sessionId 会话ID
   * @param {object} updateData 更新数据
   * @returns {boolean} 是否成功
   */
  static updateSession(sessionId, updateData) {
    try {
      const session = this.getSession(sessionId)
      
      if (!session) {
        return false
      }

      // 更新会话数据
      const updatedSession = {
        ...session,
        ...updateData,
        updatedAt: Date.now()
      }

      // 保存更新后的会话
      this.saveSessionToStorage(sessionId, updatedSession)

      return true

    } catch (error) {
      console.error('更新会话失败:', error)
      return false
    }
  }

  /**
   * 刷新会话过期时间
   * @param {string} sessionId 会话ID
   * @param {string} expiresIn 新的过期时间
   * @returns {boolean} 是否成功
   */
  static refreshSession(sessionId, expiresIn = '7d') {
    try {
      const session = this.getSession(sessionId)
      
      if (!session) {
        return false
      }

      const newExpiresAt = Date.now() + AuthUtils.parseExpiresIn(expiresIn) * 1000

      return this.updateSession(sessionId, {
        expiresAt: newExpiresAt
      })

    } catch (error) {
      console.error('刷新会话失败:', error)
      return false
    }
  }

  /**
   * 销毁会话
   * @param {string} sessionId 会话ID
   * @returns {boolean} 是否成功
   */
  static destroySession(sessionId) {
    try {
      if (!sessionId) {
        return false
      }

      const sessionKey = this.getSessionStorageKey(sessionId)
      wx.removeStorageSync(sessionKey)

      // 从会话列表中移除
      this.removeFromSessionList(sessionId)

      return true

    } catch (error) {
      console.error('销毁会话失败:', error)
      return false
    }
  }

  /**
   * 销毁用户的所有会话
   * @param {string} userId 用户ID
   * @returns {number} 销毁的会话数量
   */
  static destroyUserSessions(userId) {
    try {
      const sessionList = this.getSessionList()
      let destroyedCount = 0

      sessionList.forEach(sessionId => {
        const session = this.getSession(sessionId)
        if (session && session.userId === userId) {
          this.destroySession(sessionId)
          destroyedCount++
        }
      })

      return destroyedCount

    } catch (error) {
      console.error('销毁用户会话失败:', error)
      return 0
    }
  }

  /**
   * 验证会话
   * @param {string} sessionId 会话ID
   * @param {object} options 验证选项
   * @returns {object} 验证结果
   */
  static validateSession(sessionId, options = {}) {
    const {
      requirePermissions = [],
      checkDevice = false,
      deviceInfo = {}
    } = options

    try {
      if (!sessionId) {
        return {
          isValid: false,
          error: '会话ID不能为空',
          code: 'MISSING_SESSION_ID'
        }
      }

      const session = this.getSession(sessionId)
      
      if (!session) {
        return {
          isValid: false,
          error: '会话不存在或已过期',
          code: 'SESSION_NOT_FOUND'
        }
      }

      // 检查权限
      if (requirePermissions.length > 0) {
        const hasPermission = AuthUtils.checkPermission(
          session.permissions || [],
          requirePermissions
        )
        
        if (!hasPermission) {
          return {
            isValid: false,
            error: '权限不足',
            code: 'INSUFFICIENT_PERMISSIONS'
          }
        }
      }

      // 检查设备信息
      if (checkDevice && deviceInfo) {
        const deviceMatch = this.validateDeviceInfo(session.deviceInfo, deviceInfo)
        
        if (!deviceMatch) {
          return {
            isValid: false,
            error: '设备信息不匹配',
            code: 'DEVICE_MISMATCH'
          }
        }
      }

      // 更新最后活跃时间
      this.updateSession(sessionId, {
        lastActiveAt: Date.now()
      })

      return {
        isValid: true,
        session: session
      }

    } catch (error) {
      console.error('验证会话失败:', error)
      return {
        isValid: false,
        error: '会话验证失败',
        code: 'VALIDATION_ERROR'
      }
    }
  }

  /**
   * 获取当前活跃会话
   * @returns {object|null} 当前会话
   */
  static getCurrentSession() {
    try {
      const currentSessionId = wx.getStorageSync('currentSessionId')
      
      if (!currentSessionId) {
        return null
      }

      return this.getSession(currentSessionId)

    } catch (error) {
      console.error('获取当前会话失败:', error)
      return null
    }
  }

  /**
   * 设置当前会话
   * @param {string} sessionId 会话ID
   * @returns {boolean} 是否成功
   */
  static setCurrentSession(sessionId) {
    try {
      if (!sessionId) {
        wx.removeStorageSync('currentSessionId')
        return true
      }

      const session = this.getSession(sessionId)
      
      if (!session) {
        return false
      }

      wx.setStorageSync('currentSessionId', sessionId)
      return true

    } catch (error) {
      console.error('设置当前会话失败:', error)
      return false
    }
  }

  /**
   * 清理过期会话
   * @returns {number} 清理的会话数量
   */
  static cleanupExpiredSessions() {
    try {
      const sessionList = this.getSessionList()
      let cleanedCount = 0
      const now = Date.now()

      sessionList.forEach(sessionId => {
        const session = this.getSession(sessionId)
        
        if (!session || (session.expiresAt && session.expiresAt < now)) {
          this.destroySession(sessionId)
          cleanedCount++
        }
      })

      return cleanedCount

    } catch (error) {
      console.error('清理过期会话失败:', error)
      return 0
    }
  }

  /**
   * 获取会话统计信息
   * @param {string} userId 用户ID（可选）
   * @returns {object} 统计信息
   */
  static getSessionStatistics(userId = null) {
    try {
      const sessionList = this.getSessionList()
      const now = Date.now()
      
      let totalSessions = 0
      let activeSessions = 0
      let expiredSessions = 0
      let userSessions = 0

      sessionList.forEach(sessionId => {
        const session = this.getSession(sessionId)
        
        if (session) {
          totalSessions++
          
          if (session.expiresAt && session.expiresAt < now) {
            expiredSessions++
          } else if (session.isActive) {
            activeSessions++
          }
          
          if (userId && session.userId === userId) {
            userSessions++
          }
        }
      })

      const statistics = {
        totalSessions,
        activeSessions,
        expiredSessions,
        inactiveSessions: totalSessions - activeSessions - expiredSessions
      }

      if (userId) {
        statistics.userSessions = userSessions
      }

      return statistics

    } catch (error) {
      console.error('获取会话统计失败:', error)
      return {
        totalSessions: 0,
        activeSessions: 0,
        expiredSessions: 0,
        inactiveSessions: 0
      }
    }
  }

  /**
   * 保存会话到存储
   * @param {string} sessionId 会话ID
   * @param {object} session 会话对象
   */
  static saveSessionToStorage(sessionId, session) {
    try {
      const sessionKey = this.getSessionStorageKey(sessionId)
      wx.setStorageSync(sessionKey, session)

      // 添加到会话列表
      this.addToSessionList(sessionId)

    } catch (error) {
      console.error('保存会话到存储失败:', error)
    }
  }

  /**
   * 获取会话存储键名
   * @param {string} sessionId 会话ID
   * @returns {string} 存储键名
   */
  static getSessionStorageKey(sessionId) {
    return `session_${sessionId}`
  }

  /**
   * 获取会话列表
   * @returns {Array} 会话ID列表
   */
  static getSessionList() {
    try {
      return wx.getStorageSync('sessionList') || []
    } catch (error) {
      console.error('获取会话列表失败:', error)
      return []
    }
  }

  /**
   * 添加到会话列表
   * @param {string} sessionId 会话ID
   */
  static addToSessionList(sessionId) {
    try {
      const sessionList = this.getSessionList()
      
      if (!sessionList.includes(sessionId)) {
        sessionList.push(sessionId)
        wx.setStorageSync('sessionList', sessionList)
      }

    } catch (error) {
      console.error('添加到会话列表失败:', error)
    }
  }

  /**
   * 从会话列表中移除
   * @param {string} sessionId 会话ID
   */
  static removeFromSessionList(sessionId) {
    try {
      const sessionList = this.getSessionList()
      const index = sessionList.indexOf(sessionId)
      
      if (index > -1) {
        sessionList.splice(index, 1)
        wx.setStorageSync('sessionList', sessionList)
      }

    } catch (error) {
      console.error('从会话列表移除失败:', error)
    }
  }

  /**
   * 验证设备信息
   * @param {object} sessionDevice 会话中的设备信息
   * @param {object} currentDevice 当前设备信息
   * @returns {boolean} 是否匹配
   */
  static validateDeviceInfo(sessionDevice, currentDevice) {
    if (!sessionDevice || !currentDevice) {
      return true // 如果没有设备信息，跳过验证
    }

    // 检查关键设备标识
    const keyFields = ['platform', 'system', 'model']
    
    return keyFields.every(field => {
      return !sessionDevice[field] || 
             !currentDevice[field] || 
             sessionDevice[field] === currentDevice[field]
    })
  }

  /**
   * 创建会话快照
   * @param {string} sessionId 会话ID
   * @returns {object|null} 会话快照
   */
  static createSessionSnapshot(sessionId) {
    try {
      const session = this.getSession(sessionId)
      
      if (!session) {
        return null
      }

      return {
        sessionId: session.sessionId,
        userId: session.userId,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        lastActiveAt: session.lastActiveAt,
        expiresAt: session.expiresAt,
        isActive: session.isActive,
        permissions: session.permissions || [],
        deviceInfo: {
          platform: session.deviceInfo?.platform,
          system: session.deviceInfo?.system,
          model: session.deviceInfo?.model
        }
      }

    } catch (error) {
      console.error('创建会话快照失败:', error)
      return null
    }
  }

  /**
   * 批量操作会话
   * @param {Array} sessionIds 会话ID数组
   * @param {string} operation 操作类型 (destroy, refresh, deactivate)
   * @param {object} options 操作选项
   * @returns {object} 操作结果
   */
  static batchOperateSessions(sessionIds, operation, options = {}) {
    const results = {
      successful: 0,
      failed: 0,
      errors: []
    }

    try {
      sessionIds.forEach(sessionId => {
        try {
          let success = false

          switch (operation) {
            case 'destroy':
              success = this.destroySession(sessionId)
              break
            case 'refresh':
              success = this.refreshSession(sessionId, options.expiresIn)
              break
            case 'deactivate':
              success = this.updateSession(sessionId, { isActive: false })
              break
            default:
              throw new Error(`未知的操作类型: ${operation}`)
          }

          if (success) {
            results.successful++
          } else {
            results.failed++
            results.errors.push({
              sessionId,
              error: '操作失败'
            })
          }

        } catch (error) {
          results.failed++
          results.errors.push({
            sessionId,
            error: error.message
          })
        }
      })

      return results

    } catch (error) {
      console.error('批量操作会话失败:', error)
      return {
        successful: 0,
        failed: sessionIds.length,
        errors: [{ error: error.message }]
      }
    }
  }
}

module.exports = SessionManager