// cloudfunctions/user/index.js
// 用户管理云函数

const cloud = require('wx-server-sdk')
const User = require('../../models/User')
const UserRepository = require('../../models/repositories/userRepository')
const UserValidator = require('../../models/validators/userValidator')

// 初始化云开发环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 获取数据库引用
const db = cloud.database()
const userRepository = new UserRepository(db)

/**
 * 云函数主入口
 * 根据event.action分发到不同的处理函数
 */
exports.main = async (event, context) => {
  const { action, data } = event
  const { OPENID } = cloud.getWXContext()

  try {
    switch (action) {
      case 'create':
        return await createUser(data, OPENID)
      case 'get':
        return await getUser(data, OPENID)
      case 'update':
        return await updateUser(data, OPENID)
      case 'delete':
        return await deleteUser(data, OPENID)
      case 'login':
        return await loginUser(OPENID)
      case 'getProfile':
        return await getUserProfile(OPENID)
      case 'updateProfile':
        return await updateUserProfile(data, OPENID)
      default:
        throw new Error(`未知的操作: ${action}`)
    }
  } catch (error) {
    console.error('用户云函数执行失败:', error)
    return {
      success: false,
      error: error.message,
      code: error.code || 'UNKNOWN_ERROR'
    }
  }
}

/**
 * 创建用户
 */
async function createUser(userData, openid) {
  try {
    // 添加openid到用户数据
    const userDataWithOpenid = {
      ...userData,
      openid: openid
    }

    const user = await userRepository.create(userDataWithOpenid)
    
    return {
      success: true,
      data: user.getPublicInfo(),
      message: '用户创建成功'
    }
  } catch (error) {
    if (error.message.includes('用户已存在')) {
      return {
        success: false,
        error: '用户已存在',
        code: 'USER_EXISTS'
      }
    }
    throw error
  }
}

/**
 * 获取用户信息
 */
async function getUser(data, openid) {
  try {
    const { userId } = data
    
    // 如果没有提供userId，则根据openid查找
    let user
    if (userId) {
      user = await userRepository.findById(userId)
    } else {
      user = await userRepository.findByOpenid(openid)
    }

    if (!user) {
      return {
        success: false,
        error: '用户不存在',
        code: 'USER_NOT_FOUND'
      }
    }

    // 只有用户本人可以查看完整信息
    const isOwner = user.openid === openid
    const userData = isOwner ? user.toDocument() : user.getPublicInfo()

    return {
      success: true,
      data: userData
    }
  } catch (error) {
    throw error
  }
}

/**
 * 更新用户信息
 */
async function updateUser(data, openid) {
  try {
    const { userId, updateData } = data
    
    // 验证权限：只能更新自己的信息
    let user
    if (userId) {
      user = await userRepository.findById(userId)
    } else {
      user = await userRepository.findByOpenid(openid)
    }

    if (!user) {
      return {
        success: false,
        error: '用户不存在',
        code: 'USER_NOT_FOUND'
      }
    }

    if (user.openid !== openid) {
      return {
        success: false,
        error: '无权限更新此用户信息',
        code: 'PERMISSION_DENIED'
      }
    }

    const updatedUser = await userRepository.update(user.id, updateData)
    
    return {
      success: true,
      data: updatedUser.getPublicInfo(),
      message: '用户信息更新成功'
    }
  } catch (error) {
    throw error
  }
}

/**
 * 删除用户（软删除）
 */
async function deleteUser(data, openid) {
  try {
    const { userId } = data
    
    // 验证权限：只能删除自己的账户
    let user
    if (userId) {
      user = await userRepository.findById(userId)
    } else {
      user = await userRepository.findByOpenid(openid)
    }

    if (!user) {
      return {
        success: false,
        error: '用户不存在',
        code: 'USER_NOT_FOUND'
      }
    }

    if (user.openid !== openid) {
      return {
        success: false,
        error: '无权限删除此用户',
        code: 'PERMISSION_DENIED'
      }
    }

    await userRepository.softDelete(user.id)
    
    return {
      success: true,
      message: '用户删除成功'
    }
  } catch (error) {
    throw error
  }
}

/**
 * 用户登录
 */
async function loginUser(openid) {
  try {
    let user = await userRepository.findByOpenid(openid)
    
    if (!user) {
      // 用户不存在，创建新用户
      const newUserData = {
        openid: openid,
        nickname: '新用户',
        isActive: true
      }
      
      user = await userRepository.create(newUserData)
    } else {
      // 更新最后登录时间
      await userRepository.updateLastLogin(user.id)
      user.updateLastLogin()
    }

    return {
      success: true,
      data: {
        user: user.getPublicInfo(),
        isNewUser: !user.profileCompleted
      },
      message: '登录成功'
    }
  } catch (error) {
    throw error
  }
}

/**
 * 获取用户资料
 */
async function getUserProfile(openid) {
  try {
    const user = await userRepository.findByOpenid(openid)
    
    if (!user) {
      return {
        success: false,
        error: '用户不存在',
        code: 'USER_NOT_FOUND'
      }
    }

    return {
      success: true,
      data: {
        profile: user.toDocument(),
        completeness: {
          isComplete: user.profileCompleted,
          missingFields: getMissingFields(user)
        }
      }
    }
  } catch (error) {
    throw error
  }
}

/**
 * 更新用户资料
 */
async function updateUserProfile(profileData, openid) {
  try {
    const user = await userRepository.findByOpenid(openid)
    
    if (!user) {
      return {
        success: false,
        error: '用户不存在',
        code: 'USER_NOT_FOUND'
      }
    }

    const updatedUser = await userRepository.update(user.id, profileData)
    
    return {
      success: true,
      data: {
        profile: updatedUser.toDocument(),
        completeness: {
          isComplete: updatedUser.profileCompleted,
          missingFields: getMissingFields(updatedUser)
        }
      },
      message: '资料更新成功'
    }
  } catch (error) {
    throw error
  }
}

/**
 * 获取缺失的必填字段
 */
function getMissingFields(user) {
  const requiredFields = [
    { field: 'nickname', name: '昵称' },
    { field: 'age', name: '年龄' },
    { field: 'height', name: '身高' },
    { field: 'weight', name: '体重' },
    { field: 'gender', name: '性别' },
    { field: 'activityLevel', name: '活动水平' },
    { field: 'healthGoal', name: '健康目标' }
  ]
  
  const missingFields = []
  
  for (const { field, name } of requiredFields) {
    const value = user[field]
    if (value === null || value === undefined || value === '') {
      missingFields.push({ field, name })
    }
  }
  
  return missingFields
}