// cloudfunctions/auth/index.js
// 认证云函数

const cloud = require('wx-server-sdk')
const crypto = require('crypto')
const https = require('https')

// 初始化云开发环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 获取数据库引用
const db = cloud.database()

// 微信小程序配置
const WECHAT_CONFIG = {
  appId: process.env.WECHAT_APPID || 'your-app-id',
  appSecret: process.env.WECHAT_APP_SECRET || 'your-app-secret'
}

/**
 * 云函数主入口
 */
exports.main = async (event, context) => {
  const { action, ...data } = event
  const { OPENID, APPID, UNIONID } = cloud.getWXContext()

  try {
    switch (action) {
      case 'login':
        return await handleLogin(data, { OPENID, APPID, UNIONID })
      case 'refreshToken':
        return await handleRefreshToken(data, { OPENID })
      case 'validateToken':
        return await handleValidateToken(data)
      case 'logout':
        return await handleLogout(data, { OPENID })
      case 'getSessionKey':
        return await handleGetSessionKey(data, { OPENID })
      default:
        throw new Error(`未知的操作: ${action}`)
    }
  } catch (error) {
    console.error('认证云函数执行失败:', error)
    return createResponse(false, null, error.message, 'FUNCTION_ERROR')
  }
}

/**
 * 处理登录
 */
async function handleLogin(data, context) {
  try {
    const { code } = data

    if (!code) {
      return createResponse(false, null, '登录凭证不能为空', 'INVALID_CODE')
    }

    // 调用微信API获取session_key和openid
    const wechatResult = await callWeChatAPI(code)
    
    if (!wechatResult.success) {
      return createResponse(false, null, wechatResult.error, 'WECHAT_API_ERROR')
    }

    const { openid, session_key, unionid } = wechatResult.data

    // 生成会话信息
    const sessionInfo = {
      openid,
      unionid: unionid || '',
      session_key,
      expires_in: 7200, // 2小时
      created_at: new Date(),
      expires_at: new Date(Date.now() + 7200 * 1000)
    }

    // 保存会话到数据库
    await saveSession(openid, sessionInfo)

    return createResponse(true, {
      openid,
      unionid: unionid || '',
      session_key,
      expires_in: sessionInfo.expires_in
    }, '登录成功')

  } catch (error) {
    console.error('处理登录失败:', error)
    return createResponse(false, null, '登录处理失败', 'LOGIN_HANDLER_ERROR')
  }
}

/**
 * 处理token刷新
 */
async function handleRefreshToken(data, context) {
  try {
    const { refreshToken } = data
    const { OPENID } = context

    if (!refreshToken) {
      return createResponse(false, null, '刷新token不能为空', 'INVALID_REFRESH_TOKEN')
    }

    // 验证刷新token
    const validation = validateJWT(refreshToken, getJWTSecret())
    
    if (!validation.isValid) {
      return createResponse(false, null, validation.error, 'INVALID_REFRESH_TOKEN')
    }

    // 检查token类型
    if (validation.payload.type !== 'refresh') {
      return createResponse(false, null, '无效的刷新token类型', 'INVALID_TOKEN_TYPE')
    }

    // 检查用户匹配
    if (validation.payload.userId !== OPENID) {
      return createResponse(false, null, '用户不匹配', 'USER_MISMATCH')
    }

    // 生成新的访问token
    const newAccessToken = generateJWT({
      userId: OPENID,
      openid: OPENID,
      type: 'access'
    }, getJWTSecret(), { expiresIn: '7d' })

    return createResponse(true, {
      accessToken: newAccessToken,
      expiresIn: 7 * 24 * 60 * 60 // 7天
    }, 'Token刷新成功')

  } catch (error) {
    console.error('处理token刷新失败:', error)
    return createResponse(false, null, 'Token刷新失败', 'REFRESH_HANDLER_ERROR')
  }
}

/**
 * 处理token验证
 */
async function handleValidateToken(data) {
  try {
    const { token } = data

    if (!token) {
      return createResponse(false, null, 'Token不能为空', 'MISSING_TOKEN')
    }

    const validation = validateJWT(token, getJWTSecret())
    
    if (!validation.isValid) {
      return createResponse(false, null, validation.error, 'INVALID_TOKEN')
    }

    return createResponse(true, {
      payload: validation.payload,
      isValid: true
    }, 'Token有效')

  } catch (error) {
    console.error('处理token验证失败:', error)
    return createResponse(false, null, 'Token验证失败', 'VALIDATION_HANDLER_ERROR')
  }
}

/**
 * 处理登出
 */
async function handleLogout(data, context) {
  try {
    const { OPENID } = context

    // 删除会话信息
    await deleteSession(OPENID)

    return createResponse(true, null, '登出成功')

  } catch (error) {
    console.error('处理登出失败:', error)
    return createResponse(false, null, '登出失败', 'LOGOUT_HANDLER_ERROR')
  }
}

/**
 * 处理获取会话密钥
 */
async function handleGetSessionKey(data, context) {
  try {
    const { OPENID } = context

    // 从数据库获取会话信息
    const session = await getSession(OPENID)
    
    if (!session) {
      return createResponse(false, null, '会话不存在', 'SESSION_NOT_FOUND')
    }

    // 检查会话是否过期
    if (session.expires_at < new Date()) {
      await deleteSession(OPENID)
      return createResponse(false, null, '会话已过期', 'SESSION_EXPIRED')
    }

    return createResponse(true, {
      session_key: session.session_key,
      expires_at: session.expires_at
    }, '获取会话密钥成功')

  } catch (error) {
    console.error('处理获取会话密钥失败:', error)
    return createResponse(false, null, '获取会话密钥失败', 'GET_SESSION_HANDLER_ERROR')
  }
}

/**
 * 调用微信API
 */
async function callWeChatAPI(code) {
  return new Promise((resolve) => {
    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${WECHAT_CONFIG.appId}&secret=${WECHAT_CONFIG.appSecret}&js_code=${code}&grant_type=authorization_code`

    https.get(url, (res) => {
      let data = ''
      
      res.on('data', (chunk) => {
        data += chunk
      })
      
      res.on('end', () => {
        try {
          const result = JSON.parse(data)
          
          if (result.errcode) {
            resolve({
              success: false,
              error: `微信API错误: ${result.errmsg}`,
              code: result.errcode
            })
          } else {
            resolve({
              success: true,
              data: {
                openid: result.openid,
                session_key: result.session_key,
                unionid: result.unionid
              }
            })
          }
        } catch (error) {
          resolve({
            success: false,
            error: '解析微信API响应失败'
          })
        }
      })
    }).on('error', (error) => {
      resolve({
        success: false,
        error: '调用微信API失败'
      })
    })
  })
}

/**
 * 保存会话到数据库
 */
async function saveSession(openid, sessionInfo) {
  try {
    await db.collection('user_sessions').doc(openid).set({
      data: sessionInfo
    })
  } catch (error) {
    console.error('保存会话失败:', error)
    throw error
  }
}

/**
 * 获取会话信息
 */
async function getSession(openid) {
  try {
    const result = await db.collection('user_sessions').doc(openid).get()
    return result.data || null
  } catch (error) {
    console.error('获取会话失败:', error)
    return null
  }
}

/**
 * 删除会话
 */
async function deleteSession(openid) {
  try {
    await db.collection('user_sessions').doc(openid).remove()
  } catch (error) {
    console.error('删除会话失败:', error)
  }
}

/**
 * 生成JWT token
 */
function generateJWT(payload, secret, options = {}) {
  const { expiresIn = '7d' } = options

  // JWT Header
  const header = {
    alg: 'HS256',
    typ: 'JWT'
  }

  // JWT Payload
  const now = Math.floor(Date.now() / 1000)
  const exp = parseExpiresIn(expiresIn)
  
  const jwtPayload = {
    ...payload,
    iat: now,
    exp: now + exp,
    iss: 'healthy-diet-assistant'
  }

  // 编码
  const encodedHeader = base64UrlEncode(JSON.stringify(header))
  const encodedPayload = base64UrlEncode(JSON.stringify(jwtPayload))

  // 签名
  const signature = sign(`${encodedHeader}.${encodedPayload}`, secret)

  return `${encodedHeader}.${encodedPayload}.${signature}`
}

/**
 * 验证JWT token
 */
function validateJWT(token, secret) {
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
    const expectedSignature = sign(`${encodedHeader}.${encodedPayload}`, secret)
    if (signature !== expectedSignature) {
      return { isValid: false, error: 'Token签名无效' }
    }

    // 解码载荷
    const payload = JSON.parse(base64UrlDecode(encodedPayload))

    // 验证过期时间
    const now = Math.floor(Date.now() / 1000)
    if (payload.exp && payload.exp < now) {
      return { isValid: false, error: 'Token已过期' }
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
 * Base64 URL编码
 */
function base64UrlEncode(str) {
  return Buffer.from(str)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')
}

/**
 * Base64 URL解码
 */
function base64UrlDecode(str) {
  str += '='.repeat((4 - str.length % 4) % 4)
  return Buffer.from(
    str.replace(/-/g, '+').replace(/_/g, '/'),
    'base64'
  ).toString()
}

/**
 * 签名
 */
function sign(data, secret) {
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
 */
function parseExpiresIn(expiresIn) {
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
 * 获取JWT密钥
 */
function getJWTSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required')
  }
  return secret
}

/**
 * 创建响应对象
 */
function createResponse(success, data = null, message = '', code = null) {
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
