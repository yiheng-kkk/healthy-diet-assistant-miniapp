// services/wechatAuthService.js
// 微信认证服务

const AuthUtils = require('../utils/auth')
const UserService = require('./userService')

/**
 * 微信认证服务类
 * 提供微信小程序登录和认证功能
 */
class WeChatAuthService {

  /**
   * 微信小程序登录
   * @param {string} code 微信登录凭证
   * @param {object} userInfo 用户信息（可选）
   * @returns {Promise<object>} 登录结果
   */
  static async login(code, userInfo = null) {
    try {
      if (!code) {
        return AuthUtils.createAuthResponse(false, null, '登录凭证不能为空', 'INVALID_CODE')
      }

      wx.showLoading({ title: '登录中...' })

      // 调用微信登录API
      const loginResult = await this.callWeChatLogin(code)
      
      if (!loginResult.success) {
        wx.hideLoading()
        return AuthUtils.createAuthResponse(false, null, loginResult.error, 'WECHAT_LOGIN_FAILED')
      }

      const { openid, unionid, session_key } = loginResult.data

      // 查找或创建用户
      const userResult = await this.findOrCreateUser(openid, unionid, userInfo)
      
      if (!userResult.success) {
        wx.hideLoading()
        return AuthUtils.createAuthResponse(false, null, userResult.error, 'USER_CREATE_FAILED')
      }

      const user = userResult.user

      // 生成JWT token
      const tokenResult = this.generateUserToken(user, session_key)

      // 保存登录状态
      await this.saveLoginState(user.id, tokenResult, session_key)

      // 更新用户最后登录时间
      await this.updateUserLastLogin(user.id)

      wx.hideLoading()

      return AuthUtils.createAuthResponse(true, {
        user: user.getPublicInfo(),
        token: tokenResult.token,
        refreshToken: tokenResult.refreshToken,
        expiresIn: tokenResult.expiresIn,
        isNewUser: userResult.isNewUser,
        sessionId: tokenResult.sessionId
      }, '登录成功')

    } catch (error) {
      wx.hideLoading()
      console.error('微信登录失败:', error)
      return AuthUtils.createAuthResponse(false, null, '登录失败，请重试', 'LOGIN_ERROR')
    }
  }

  /**
   * 调用微信登录API
   * @param {string} code 登录凭证
   * @returns {Promise<object>} 微信登录结果
   */
  static async callWeChatLogin(code) {
    try {
      // 调用云函数获取openid和session_key
      const result = await wx.cloud.callFunction({
        name: 'auth',
        data: {
          action: 'login',
          code: code
        }
      })

      if (result.result && result.result.success) {
        return {
          success: true,
          data: result.result.data
        }
      } else {
        return {
          success: false,
          error: result.result?.error || '微信登录失败'
        }
      }

    } catch (error) {
      console.error('调用微信登录API失败:', error)
      return {
        success: false,
        error: '网络请求失败'
      }
    }
  }

  /**
   * 查找或创建用户
   * @param {string} openid 微信openid
   * @param {string} unionid 微信unionid
   * @param {object} userInfo 用户信息
   * @returns {Promise<object>} 用户结果
   */
  static async findOrCreateUser(openid, unionid, userInfo) {
    try {
      // 先尝试根据openid查找用户
      let userResult = await UserService.getUser()
      
      if (userResult.success && userResult.user) {
        // 用户已存在，更新unionid（如果有）
        if (unionid && userResult.user.unionid !== unionid) {
          await UserService.updateUser({ unionid })
        }
        
        return {
          success: true,
          user: userResult.user,
          isNewUser: false
        }
      }

      // 用户不存在，创建新用户
      const newUserData = {
        openid,
        unionid: unionid || '',
        nickname: userInfo?.nickName || '新用户',
        avatar: userInfo?.avatarUrl || '',
        gender: userInfo?.gender || 0
      }

      const createResult = await UserService.createUser(newUserData)
      
      if (createResult.success) {
        return {
          success: true,
          user: createResult.user,
          isNewUser: true
        }
      } else {
        return {
          success: false,
          error: createResult.error || '创建用户失败'
        }
      }

    } catch (error) {
      console.error('查找或创建用户失败:', error)
      return {
        success: false,
        error: '用户处理失败'
      }
    }
  }

  /**
   * 生成用户token
   * @param {object} user 用户对象
   * @param {string} sessionKey 微信会话密钥
   * @returns {object} token信息
   */
  static generateUserToken(user, sessionKey) {
    const secret = this.getJWTSecret()
    
    const payload = {
      userId: user.id,
      openid: user.openid,
      unionid: user.unionid || '',
      sessionKey: sessionKey // 用于微信数据解密
    }

    const token = AuthUtils.generateJWT(payload, secret, { expiresIn: '7d' })
    const refreshToken = AuthUtils.generateJWT(
      { userId: user.id, type: 'refresh' },
      secret,
      { expiresIn: '30d' }
    )

    const sessionId = AuthUtils.generateSessionId()

    return {
      token,
      refreshToken,
      expiresIn: 7 * 24 * 60 * 60, // 7天（秒）
      sessionId
    }
  }

  /**
   * 保存登录状态
   * @param {string} userId 用户ID
   * @param {object} tokenResult token信息
   * @param {string} sessionKey 微信会话密钥
   * @returns {Promise<void>}
   */
  static async saveLoginState(userId, tokenResult, sessionKey) {
    try {
      const loginState = {
        userId,
        token: tokenResult.token,
        refreshToken: tokenResult.refreshToken,
        sessionKey,
        sessionId: tokenResult.sessionId,
        loginTime: Date.now(),
        expiresAt: Date.now() + tokenResult.expiresIn * 1000,
        deviceInfo: this.getDeviceInfo()
      }

      // 保存到本地存储
      wx.setStorageSync('loginState', loginState)
      wx.setStorageSync('token', tokenResult.token)
      wx.setStorageSync('refreshToken', tokenResult.refreshToken)
      wx.setStorageSync('sessionId', tokenResult.sessionId)

      // 更新全局状态
      const app = getApp()
      app.globalData.isLoggedIn = true
      app.globalData.token = tokenResult.token
      app.globalData.sessionId = tokenResult.sessionId

    } catch (error) {
      console.error('保存登录状态失败:', error)
    }
  }

  /**
   * 更新用户最后登录时间
   * @param {string} userId 用户ID
   * @returns {Promise<void>}
   */
  static async updateUserLastLogin(userId) {
    try {
      await wx.cloud.callFunction({
        name: 'user',
        data: {
          action: 'updateLastLogin',
          userId
        }
      })
    } catch (error) {
      console.error('更新最后登录时间失败:', error)
    }
  }

  /**
   * 刷新token
   * @param {string} refreshToken 刷新token
   * @returns {Promise<object>} 刷新结果
   */
  static async refreshToken(refreshToken) {
    try {
      if (!refreshToken) {
        return AuthUtils.createAuthResponse(false, null, '刷新token不能为空', 'INVALID_REFRESH_TOKEN')
      }

      const secret = this.getJWTSecret()
      const refreshResult = AuthUtils.refreshJWT(refreshToken, secret)

      if (!refreshResult.success) {
        return AuthUtils.createAuthResponse(false, null, refreshResult.error, 'REFRESH_FAILED')
      }

      // 更新本地存储
      wx.setStorageSync('token', refreshResult.token)

      // 更新全局状态
      const app = getApp()
      app.globalData.token = refreshResult.token

      return AuthUtils.createAuthResponse(true, {
        token: refreshResult.token,
        expiresAt: refreshResult.expiresAt
      }, 'Token刷新成功')

    } catch (error) {
      console.error('刷新token失败:', error)
      return AuthUtils.createAuthResponse(false, null, '刷新失败', 'REFRESH_ERROR')
    }
  }

  /**
   * 验证token
   * @param {string} token JWT token
   * @returns {object} 验证结果
   */
  static validateToken(token) {
    try {
      if (!token) {
        return AuthUtils.createAuthResponse(false, null, 'Token不能为空', 'MISSING_TOKEN')
      }

      const secret = this.getJWTSecret()
      const verification = AuthUtils.verifyJWT(token, secret)

      if (!verification.isValid) {
        return AuthUtils.createAuthResponse(false, null, verification.error, 'INVALID_TOKEN')
      }

      return AuthUtils.createAuthResponse(true, {
        payload: verification.payload,
        userId: verification.payload.userId,
        openid: verification.payload.openid
      }, 'Token有效')

    } catch (error) {
      console.error('验证token失败:', error)
      return AuthUtils.createAuthResponse(false, null, '验证失败', 'VALIDATION_ERROR')
    }
  }

  /**
   * 登出
   * @returns {Promise<object>} 登出结果
   */
  static async logout() {
    try {
      // 清除本地存储
      wx.removeStorageSync('loginState')
      wx.removeStorageSync('token')
      wx.removeStorageSync('refreshToken')
      wx.removeStorageSync('sessionId')
      wx.removeStorageSync('userInfo')

      // 清除全局状态
      const app = getApp()
      app.globalData.isLoggedIn = false
      app.globalData.token = null
      app.globalData.userInfo = null
      app.globalData.sessionId = null

      return AuthUtils.createAuthResponse(true, null, '登出成功')

    } catch (error) {
      console.error('登出失败:', error)
      return AuthUtils.createAuthResponse(false, null, '登出失败', 'LOGOUT_ERROR')
    }
  }

  /**
   * 检查登录状态
   * @returns {object} 登录状态
   */
  static checkLoginStatus() {
    try {
      const loginState = wx.getStorageSync('loginState')
      
      if (!loginState) {
        return AuthUtils.createAuthResponse(false, null, '未登录', 'NOT_LOGGED_IN')
      }

      // 检查是否过期
      if (loginState.expiresAt && loginState.expiresAt < Date.now()) {
        // 尝试使用刷新token
        const refreshToken = wx.getStorageSync('refreshToken')
        if (refreshToken) {
          return AuthUtils.createAuthResponse(false, { needRefresh: true }, '需要刷新token', 'TOKEN_EXPIRED')
        } else {
          return AuthUtils.createAuthResponse(false, null, '登录已过期', 'LOGIN_EXPIRED')
        }
      }

      // 验证token
      const tokenValidation = this.validateToken(loginState.token)
      if (!tokenValidation.success) {
        return tokenValidation
      }

      return AuthUtils.createAuthResponse(true, {
        userId: loginState.userId,
        sessionId: loginState.sessionId,
        loginTime: loginState.loginTime,
        expiresAt: loginState.expiresAt
      }, '已登录')

    } catch (error) {
      console.error('检查登录状态失败:', error)
      return AuthUtils.createAuthResponse(false, null, '状态检查失败', 'STATUS_CHECK_ERROR')
    }
  }

  /**
   * 获取用户信息（需要用户授权）
   * @param {object} encryptedData 加密数据
   * @param {string} iv 初始向量
   * @param {string} signature 签名
   * @returns {Promise<object>} 用户信息
   */
  static async getUserInfo(encryptedData, iv, signature) {
    try {
      const loginState = wx.getStorageSync('loginState')
      if (!loginState || !loginState.sessionKey) {
        return AuthUtils.createAuthResponse(false, null, '未登录或会话已过期', 'SESSION_EXPIRED')
      }

      // 验证签名
      const isValidSignature = AuthUtils.verifyWeChatSignature(
        { encryptedData, iv },
        signature,
        loginState.sessionKey
      )

      if (!isValidSignature) {
        return AuthUtils.createAuthResponse(false, null, '签名验证失败', 'INVALID_SIGNATURE')
      }

      // 解密数据
      const decryptResult = AuthUtils.decryptWeChatData(
        encryptedData,
        iv,
        loginState.sessionKey
      )

      if (!decryptResult.success) {
        return AuthUtils.createAuthResponse(false, null, '数据解密失败', 'DECRYPT_FAILED')
      }

      return AuthUtils.createAuthResponse(true, decryptResult.data, '获取用户信息成功')

    } catch (error) {
      console.error('获取用户信息失败:', error)
      return AuthUtils.createAuthResponse(false, null, '获取失败', 'GET_USERINFO_ERROR')
    }
  }

  /**
   * 获取手机号（需要用户授权）
   * @param {object} encryptedData 加密数据
   * @param {string} iv 初始向量
   * @returns {Promise<object>} 手机号信息
   */
  static async getPhoneNumber(encryptedData, iv) {
    try {
      const loginState = wx.getStorageSync('loginState')
      if (!loginState || !loginState.sessionKey) {
        return AuthUtils.createAuthResponse(false, null, '未登录或会话已过期', 'SESSION_EXPIRED')
      }

      // 解密数据
      const decryptResult = AuthUtils.decryptWeChatData(
        encryptedData,
        iv,
        loginState.sessionKey
      )

      if (!decryptResult.success) {
        return AuthUtils.createAuthResponse(false, null, '数据解密失败', 'DECRYPT_FAILED')
      }

      const phoneData = decryptResult.data
      
      // 更新用户手机号
      if (phoneData.phoneNumber) {
        await UserService.updateUser({
          phone: phoneData.phoneNumber
        })
      }

      return AuthUtils.createAuthResponse(true, {
        phoneNumber: phoneData.phoneNumber,
        purePhoneNumber: phoneData.purePhoneNumber,
        countryCode: phoneData.countryCode
      }, '获取手机号成功')

    } catch (error) {
      console.error('获取手机号失败:', error)
      return AuthUtils.createAuthResponse(false, null, '获取失败', 'GET_PHONE_ERROR')
    }
  }

  /**
   * 获取JWT密钥
   * @returns {string} JWT密钥
   */
  static getJWTSecret() {
    // 在实际应用中，这应该从环境变量或配置文件中获取
    return 'healthy-diet-assistant-jwt-secret-key-2024'
  }

  /**
   * 获取设备信息
   * @returns {object} 设备信息
   */
  static getDeviceInfo() {
    try {
      // 使用新的API组合
      const deviceInfo = wx.getDeviceInfo();
      const windowInfo = wx.getWindowInfo();
      
      return {
        platform: deviceInfo.platform,
        system: deviceInfo.system,
        version: deviceInfo.version,
        model: deviceInfo.model,
        brand: deviceInfo.brand,
        screenWidth: windowInfo.screenWidth,
        screenHeight: windowInfo.screenHeight
      }
    } catch (error) {
      console.warn('新API不可用，降级到旧API:', error);
      try {
        const systemInfo = wx.getSystemInfoSync()
        return {
          platform: systemInfo.platform,
          system: systemInfo.system,
          version: systemInfo.version,
          model: systemInfo.model,
          brand: systemInfo.brand,
          screenWidth: systemInfo.screenWidth,
          screenHeight: systemInfo.screenHeight
        }
      } catch (error) {
        console.error('获取设备信息失败:', error)
        return {}
      }
    }
  }

  /**
   * 自动登录检查
   * @returns {Promise<object>} 自动登录结果
   */
  static async autoLogin() {
    try {
      const loginStatus = this.checkLoginStatus()
      
      if (loginStatus.success) {
        return AuthUtils.createAuthResponse(true, loginStatus.data, '自动登录成功')
      }

      // 如果需要刷新token
      if (loginStatus.data && loginStatus.data.needRefresh) {
        const refreshToken = wx.getStorageSync('refreshToken')
        const refreshResult = await this.refreshToken(refreshToken)
        
        if (refreshResult.success) {
          return AuthUtils.createAuthResponse(true, null, '自动刷新成功')
        }
      }

      // 清除无效的登录状态
      await this.logout()
      
      return AuthUtils.createAuthResponse(false, null, '需要重新登录', 'NEED_LOGIN')

    } catch (error) {
      console.error('自动登录检查失败:', error)
      return AuthUtils.createAuthResponse(false, null, '自动登录失败', 'AUTO_LOGIN_ERROR')
    }
  }

  /**
   * 获取当前用户ID
   * @returns {string|null} 用户ID
   */
  static getCurrentUserId() {
    try {
      const loginState = wx.getStorageSync('loginState')
      return loginState ? loginState.userId : null
    } catch (error) {
      console.error('获取当前用户ID失败:', error)
      return null
    }
  }

  /**
   * 获取当前token
   * @returns {string|null} token
   */
  static getCurrentToken() {
    try {
      return wx.getStorageSync('token') || null
    } catch (error) {
      console.error('获取当前token失败:', error)
      return null
    }
  }

  /**
   * 检查是否需要重新授权
   * @returns {boolean} 是否需要重新授权
   */
  static needReauthorization() {
    const loginStatus = this.checkLoginStatus()
    return !loginStatus.success
  }
}

module.exports = WeChatAuthService