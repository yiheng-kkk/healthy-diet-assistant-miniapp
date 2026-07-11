// utils/auth.js
// 认证工具函数

const crypto = require('crypto')

/**
 * 认证工具类
 * 提供JWT token生成、验证和会话管理功能
 */
class AuthUtils {

  /**
   * 生成JWT token
   * @param {object} payload 载荷数据
   * @param {string} secret 密钥
   * @param {object} options 选项
   * @returns {string} JWT token
   */
  static generateJWT(payload, secret, options = {}) {
    const {
      expiresIn = '7d', // 默认7天过期
      issuer = 'healthy-diet-assistant',
      audience = 'miniprogram'
    } = options

    // JWT Header
    const header = {
      alg: 'HS256',
      typ: 'JWT'
    }

    // JWT Payload
    const now = Math.floor(Date.now() / 1000)
    const exp = this.parseExpiresIn(expiresIn)
    
    const jwtPayload = {
      ...payload,
      iat: now, // 签发时间
      exp: now + exp, // 过期时间
      iss: issuer, // 签发者
      aud: audience // 受众
    }

    // 编码
    const encodedHeader = this.base64UrlEncode(JSON.stringify(header))
    const encodedPayload = this.base64UrlEncode(JSON.stringify(jwtPayload))

    // 签名
    const signature = this.sign(`${encodedHeader}.${encodedPayload}`, secret)

    return `${encodedHeader}.${encodedPayload}.${signature}`
  }

  /**
   * 验证JWT token
   * @param {string} token JWT token
   * @param {string} secret 密钥
   * @returns {object} 验证结果
   */
  static verifyJWT(token, secret) {
    try {
      if (!token || typeof token !== 'string') {
        return { isValid: false, error: 'Token不能为空' }
      }

      const parts = token.split('.')
      if (parts.length !== 3) {
        return { isValid: false, error: 'Token格式错误' }
      }

      const [encodedHeader, encodedPayload, signature] = parts

      // 验证签名
      const expectedSignature = this.sign(`${encodedHeader}.${encodedPayload}`, secret)
      if (signature !== expectedSignature) {
        return { isValid: false, error: 'Token签名无效' }
      }

      // 解码载荷
      const payload = JSON.parse(this.base64UrlDecode(encodedPayload))

      // 验证过期时间
      const now = Math.floor(Date.now() / 1000)
      if (payload.exp && payload.exp < now) {
        return { isValid: false, error: 'Token已过期' }
      }

      // 验证签发时间
      if (payload.iat && payload.iat > now) {
        return { isValid: false, error: 'Token签发时间无效' }
      }

      return {
        isValid: true,
        payload: payload
      }

    } catch (error) {
      return { isValid: false, error: 'Token解析失败' }
    }
  }

  /**
   * 刷新JWT token
   * @param {string} token 原token
   * @param {string} secret 密钥
   * @param {object} options 选项
   * @returns {object} 刷新结果
   */
  static refreshJWT(token, secret, options = {}) {
    const verification = this.verifyJWT(token, secret)
    
    if (!verification.isValid) {
      return { success: false, error: verification.error }
    }

    // 检查是否在刷新窗口内（过期前1天）
    const payload = verification.payload
    const now = Math.floor(Date.now() / 1000)
    const refreshWindow = 24 * 60 * 60 // 1天
    
    if (payload.exp - now > refreshWindow) {
      return { success: false, error: 'Token还未到刷新时间' }
    }

    // 生成新token
    const newPayload = {
      userId: payload.userId,
      openid: payload.openid,
      unionid: payload.unionid
    }

    const newToken = this.generateJWT(newPayload, secret, options)

    return {
      success: true,
      token: newToken,
      expiresAt: new Date((now + this.parseExpiresIn(options.expiresIn || '7d')) * 1000)
    }
  }

  /**
   * 生成会话ID
   * @returns {string} 会话ID
   */
  static generateSessionId() {
    return crypto.randomBytes(32).toString('hex')
  }

  /**
   * 生成随机字符串
   * @param {number} length 长度
   * @returns {string} 随机字符串
   */
  static generateRandomString(length = 32) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    let result = ''
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return result
  }

  /**
   * 哈希密码
   * @param {string} password 密码
   * @param {string} salt 盐值
   * @returns {string} 哈希后的密码
   */
  static hashPassword(password, salt) {
    return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex')
  }

  /**
   * 验证密码
   * @param {string} password 密码
   * @param {string} hash 哈希值
   * @param {string} salt 盐值
   * @returns {boolean} 是否匹配
   */
  static verifyPassword(password, hash, salt) {
    const hashToVerify = this.hashPassword(password, salt)
    return hashToVerify === hash
  }

  /**
   * 生成盐值
   * @returns {string} 盐值
   */
  static generateSalt() {
    return crypto.randomBytes(32).toString('hex')
  }

  /**
   * Base64 URL编码
   * @param {string} str 字符串
   * @returns {string} 编码后的字符串
   */
  static base64UrlEncode(str) {
    return Buffer.from(str)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
  }

  /**
   * Base64 URL解码
   * @param {string} str 编码的字符串
   * @returns {string} 解码后的字符串
   */
  static base64UrlDecode(str) {
    // 补充padding
    str += '='.repeat((4 - str.length % 4) % 4)
    
    return Buffer.from(
      str.replace(/-/g, '+').replace(/_/g, '/'),
      'base64'
    ).toString()
  }

  /**
   * 签名
   * @param {string} data 数据
   * @param {string} secret 密钥
   * @returns {string} 签名
   */
  static sign(data, secret) {
    return crypto
      .createHmac('sha256', secret)
      .update(data)
      .digest('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
  }

  /**
   * 解析过期时间
   * @param {string|number} expiresIn 过期时间
   * @returns {number} 秒数
   */
  static parseExpiresIn(expiresIn) {
    if (typeof expiresIn === 'number') {
      return expiresIn
    }

    if (typeof expiresIn === 'string') {
      const match = expiresIn.match(/^(\d+)([smhd])$/)
      if (!match) {
        throw new Error('无效的过期时间格式')
      }

      const value = parseInt(match[1])
      const unit = match[2]

      switch (unit) {
        case 's': return value
        case 'm': return value * 60
        case 'h': return value * 60 * 60
        case 'd': return value * 24 * 60 * 60
        default: throw new Error('无效的时间单位')
      }
    }

    throw new Error('无效的过期时间类型')
  }

  /**
   * 验证微信小程序签名
   * @param {object} data 数据
   * @param {string} signature 签名
   * @param {string} sessionKey 会话密钥
   * @returns {boolean} 是否有效
   */
  static verifyWeChatSignature(data, signature, sessionKey) {
    try {
      // 按字典序排序参数
      const sortedKeys = Object.keys(data).sort()
      const queryString = sortedKeys
        .map(key => `${key}=${data[key]}`)
        .join('&')

      // 计算签名
      const hash = crypto
        .createHmac('sha1', sessionKey)
        .update(queryString)
        .digest('hex')

      return hash === signature

    } catch (error) {
      console.error('微信签名验证失败:', error)
      return false
    }
  }

  /**
   * 解密微信小程序数据
   * @param {string} encryptedData 加密数据
   * @param {string} iv 初始向量
   * @param {string} sessionKey 会话密钥
   * @returns {object} 解密结果
   */
  static decryptWeChatData(encryptedData, iv, sessionKey) {
    try {
      const sessionKeyBuffer = Buffer.from(sessionKey, 'base64')
      const encryptedDataBuffer = Buffer.from(encryptedData, 'base64')
      const ivBuffer = Buffer.from(iv, 'base64')

      const decipher = crypto.createDecipheriv('aes-128-cbc', sessionKeyBuffer, ivBuffer)
      decipher.setAutoPadding(true)

      let decrypted = decipher.update(encryptedDataBuffer, null, 'utf8')
      decrypted += decipher.final('utf8')

      const decryptedData = JSON.parse(decrypted)

      return {
        success: true,
        data: decryptedData
      }

    } catch (error) {
      console.error('微信数据解密失败:', error)
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * 生成微信小程序登录状态
   * @param {string} openid 用户openid
   * @param {string} sessionKey 会话密钥
   * @returns {object} 登录状态
   */
  static generateWeChatLoginState(openid, sessionKey) {
    const state = {
      openid,
      sessionKey,
      loginTime: Date.now(),
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7天后过期
    }

    return {
      stateId: this.generateSessionId(),
      state: state
    }
  }

  /**
   * 验证登录状态
   * @param {object} loginState 登录状态
   * @returns {boolean} 是否有效
   */
  static validateLoginState(loginState) {
    if (!loginState || !loginState.openid || !loginState.sessionKey) {
      return false
    }

    // 检查是否过期
    if (loginState.expiresAt && loginState.expiresAt < Date.now()) {
      return false
    }

    return true
  }

  /**
   * 创建认证响应
   * @param {boolean} success 是否成功
   * @param {object} data 数据
   * @param {string} message 消息
   * @param {string} code 错误码
   * @returns {object} 响应对象
   */
  static createAuthResponse(success, data = null, message = '', code = null) {
    const response = {
      success,
      timestamp: Date.now()
    }

    if (success) {
      response.data = data
      response.message = message || '操作成功'
    } else {
      response.error = message || '操作失败'
      if (code) {
        response.code = code
      }
    }

    return response
  }

  /**
   * 验证权限
   * @param {Array} userRoles 用户角色
   * @param {Array} requiredRoles 需要的角色
   * @returns {boolean} 是否有权限
   */
  static checkPermission(userRoles, requiredRoles) {
    if (!Array.isArray(userRoles) || !Array.isArray(requiredRoles)) {
      return false
    }

    if (requiredRoles.length === 0) {
      return true // 无权限要求
    }

    // 检查是否有任一所需角色
    return requiredRoles.some(role => userRoles.includes(role))
  }

  /**
   * 生成API密钥
   * @param {string} prefix 前缀
   * @returns {string} API密钥
   */
  static generateApiKey(prefix = 'hda') {
    const timestamp = Date.now().toString(36)
    const random = this.generateRandomString(16)
    return `${prefix}_${timestamp}_${random}`
  }

  /**
   * 验证API密钥格式
   * @param {string} apiKey API密钥
   * @returns {boolean} 是否有效
   */
  static validateApiKeyFormat(apiKey) {
    if (!apiKey || typeof apiKey !== 'string') {
      return false
    }

    // 检查格式: prefix_timestamp_random
    const parts = apiKey.split('_')
    return parts.length === 3 && parts[0] && parts[1] && parts[2]
  }

  /**
   * 创建访问令牌
   * @param {string} userId 用户ID
   * @param {Array} scopes 权限范围
   * @param {string} secret 密钥
   * @returns {object} 令牌信息
   */
  static createAccessToken(userId, scopes = [], secret) {
    const payload = {
      userId,
      scopes,
      type: 'access_token'
    }

    const token = this.generateJWT(payload, secret, { expiresIn: '1h' })
    const refreshToken = this.generateJWT(
      { userId, type: 'refresh_token' },
      secret,
      { expiresIn: '30d' }
    )

    return {
      accessToken: token,
      refreshToken: refreshToken,
      tokenType: 'Bearer',
      expiresIn: 3600, // 1小时
      scopes: scopes
    }
  }

  /**
   * 验证访问令牌
   * @param {string} token 访问令牌
   * @param {string} secret 密钥
   * @param {Array} requiredScopes 需要的权限范围
   * @returns {object} 验证结果
   */
  static validateAccessToken(token, secret, requiredScopes = []) {
    const verification = this.verifyJWT(token, secret)
    
    if (!verification.isValid) {
      return verification
    }

    const payload = verification.payload

    // 验证令牌类型
    if (payload.type !== 'access_token') {
      return { isValid: false, error: '令牌类型错误' }
    }

    // 验证权限范围
    if (requiredScopes.length > 0) {
      const userScopes = payload.scopes || []
      const hasPermission = requiredScopes.every(scope => userScopes.includes(scope))
      
      if (!hasPermission) {
        return { isValid: false, error: '权限不足' }
      }
    }

    return {
      isValid: true,
      payload: payload
    }
  }
}

module.exports = AuthUtils