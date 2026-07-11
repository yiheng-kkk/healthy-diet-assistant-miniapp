// cloudfunctions/nutritionReport/index.js
// 营养报告生成云函数

const cloud = require('wx-server-sdk')
const NutritionReportService = require('../../services/nutritionReportService')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 营养报告生成云函数
 * 提供营养报告生成和查询功能
 */
exports.main = async (event, context) => {
  const { action, data } = event
  const { OPENID } = cloud.getWXContext()

  try {
    const reportService = new NutritionReportService(db)

    switch (action) {
      case 'generateReport':
        return await generateReport(reportService, OPENID, data)
      
      case 'getReportList':
        return await getReportList(reportService, OPENID, data)
      
      case 'getReportDetail':
        return await getReportDetail(reportService, OPENID, data)
      
      case 'deleteReport':
        return await deleteReport(reportService, OPENID, data)
      
      case 'exportReport':
        return await exportReport(reportService, OPENID, data)
      
      default:
        throw new Error('未知操作类型')
    }

  } catch (error) {
    console.error('营养报告云函数执行失败:', error)
    return {
      success: false,
      error: error.message,
      timestamp: new Date()
    }
  }
}

/**
 * 生成营养报告
 * @param {NutritionReportService} reportService 报告服务
 * @param {string} userId 用户ID
 * @param {object} options 报告选项
 * @returns {object} 报告结果
 */
async function generateReport(reportService, userId, options = {}) {
  const {
    reportType = 'weekly',
    startDate,
    endDate,
    includeCharts = true,
    includeTrends = true,
    includeRecommendations = true
  } = options

  // 生成报告
  const report = await reportService.generateComprehensiveReport(userId, {
    reportType,
    startDate,
    endDate,
    includeCharts,
    includeTrends,
    includeRecommendations
  })

  // 保存报告到数据库
  if (!report.isEmpty) {
    await saveReportToDatabase(report)
  }

  return {
    success: true,
    data: report,
    timestamp: new Date()
  }
}

/**
 * 获取报告列表
 * @param {NutritionReportService} reportService 报告服务
 * @param {string} userId 用户ID
 * @param {object} options 查询选项
 * @returns {object} 报告列表
 */
async function getReportList(reportService, userId, options = {}) {
  const {
    limit = 10,
    offset = 0,
    reportType = null
  } = options

  let query = db.collection('nutrition_reports')
    .where({
      userId: userId
    })
    .orderBy('generatedAt', 'desc')

  if (reportType) {
    query = query.where({
      reportType: reportType
    })
  }

  const result = await query
    .skip(offset)
    .limit(limit)
    .get()

  // 只返回报告摘要信息
  const reports = result.data.map(report => ({
    reportId: report.reportId,
    reportType: report.reportType,
    dateRange: report.dateRange,
    generatedAt: report.generatedAt,
    summary: report.summary,
    healthScore: report.healthScore ? {
      totalScore: report.healthScore.totalScore,
      grade: report.healthScore.grade
    } : null
  }))

  return {
    success: true,
    data: {
      reports,
      total: result.data.length,
      hasMore: result.data.length === limit
    },
    timestamp: new Date()
  }
}

/**
 * 获取报告详情
 * @param {NutritionReportService} reportService 报告服务
 * @param {string} userId 用户ID
 * @param {object} options 查询选项
 * @returns {object} 报告详情
 */
async function getReportDetail(reportService, userId, options = {}) {
  const { reportId } = options

  if (!reportId) {
    throw new Error('报告ID不能为空')
  }

  const result = await db.collection('nutrition_reports')
    .where({
      reportId: reportId,
      userId: userId
    })
    .get()

  if (result.data.length === 0) {
    throw new Error('报告不存在或无权限访问')
  }

  return {
    success: true,
    data: result.data[0],
    timestamp: new Date()
  }
}

/**
 * 删除报告
 * @param {NutritionReportService} reportService 报告服务
 * @param {string} userId 用户ID
 * @param {object} options 删除选项
 * @returns {object} 删除结果
 */
async function deleteReport(reportService, userId, options = {}) {
  const { reportId } = options

  if (!reportId) {
    throw new Error('报告ID不能为空')
  }

  // 验证报告所有权
  const existingReport = await db.collection('nutrition_reports')
    .where({
      reportId: reportId,
      userId: userId
    })
    .get()

  if (existingReport.data.length === 0) {
    throw new Error('报告不存在或无权限删除')
  }

  // 删除报告
  await db.collection('nutrition_reports')
    .where({
      reportId: reportId,
      userId: userId
    })
    .remove()

  return {
    success: true,
    message: '报告删除成功',
    timestamp: new Date()
  }
}

/**
 * 导出报告
 * @param {NutritionReportService} reportService 报告服务
 * @param {string} userId 用户ID
 * @param {object} options 导出选项
 * @returns {object} 导出结果
 */
async function exportReport(reportService, userId, options = {}) {
  const { reportId, format = 'json' } = options

  if (!reportId) {
    throw new Error('报告ID不能为空')
  }

  // 获取报告详情
  const reportResult = await getReportDetail(reportService, userId, { reportId })
  const report = reportResult.data

  let exportData
  switch (format) {
    case 'json':
      exportData = JSON.stringify(report, null, 2)
      break
    
    case 'summary':
      exportData = generateReportSummary(report)
      break
    
    case 'csv':
      exportData = generateReportCSV(report)
      break
    
    default:
      throw new Error('不支持的导出格式')
  }

  // 上传到云存储
  const fileName = `nutrition_report_${reportId}_${Date.now()}.${format}`
  const uploadResult = await cloud.uploadFile({
    cloudPath: `reports/${userId}/${fileName}`,
    fileContent: Buffer.from(exportData, 'utf8')
  })

  return {
    success: true,
    data: {
      fileID: uploadResult.fileID,
      fileName: fileName,
      downloadUrl: await cloud.getTempFileURL({
        fileList: [uploadResult.fileID]
      })
    },
    timestamp: new Date()
  }
}

/**
 * 保存报告到数据库
 * @param {object} report 报告数据
 * @returns {Promise<void>}
 */
async function saveReportToDatabase(report) {
  try {
    await db.collection('nutrition_reports').add({
      data: {
        ...report,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      }
    })
  } catch (error) {
    console.error('保存报告到数据库失败:', error)
    // 不抛出错误，避免影响报告生成
  }
}

/**
 * 生成报告摘要文本
 * @param {object} report 报告数据
 * @returns {string} 摘要文本
 */
function generateReportSummary(report) {
  const lines = []
  
  lines.push('=== 营养报告摘要 ===')
  lines.push(`报告时间: ${report.dateRange.startDate} 至 ${report.dateRange.endDate}`)
  lines.push(`生成时间: ${new Date(report.generatedAt).toLocaleString()}`)
  lines.push('')
  
  if (report.summary) {
    lines.push('=== 基本统计 ===')
    lines.push(`记录总数: ${report.summary.totalRecords}`)
    lines.push(`记录天数: ${report.summary.recordedDays}`)
    lines.push(`平均每日记录: ${report.summary.averageDailyRecords}`)
    lines.push('')
  }
  
  if (report.healthScore) {
    lines.push('=== 健康评分 ===')
    lines.push(`总分: ${report.healthScore.totalScore}分`)
    lines.push(`等级: ${report.healthScore.grade.label}`)
    lines.push(`评价: ${report.healthScore.grade.description}`)
    lines.push('')
  }
  
  if (report.nutritionSummary && report.nutritionSummary.keyMetrics) {
    const metrics = report.nutritionSummary.keyMetrics
    lines.push('=== 营养指标 ===')
    lines.push(`平均每日热量: ${metrics.avgDailyCalories} kcal`)
    lines.push(`平均每日蛋白质: ${metrics.avgDailyProtein} g`)
    lines.push(`平均每日纤维: ${metrics.avgDailyFiber} g`)
    lines.push(`平均每日维生素C: ${metrics.avgDailyVitaminC} mg`)
    lines.push('')
  }
  
  if (report.recommendations && report.recommendations.length > 0) {
    lines.push('=== 健康建议 ===')
    report.recommendations.slice(0, 5).forEach((rec, index) => {
      lines.push(`${index + 1}. ${rec.title}`)
      lines.push(`   ${rec.message}`)
    })
    lines.push('')
  }
  
  lines.push('=== 报告结束 ===')
  
  return lines.join('\n')
}

/**
 * 生成报告CSV格式
 * @param {object} report 报告数据
 * @returns {string} CSV数据
 */
function generateReportCSV(report) {
  const lines = []
  
  // CSV头部
  lines.push('指标,数值,单位,状态')
  
  if (report.nutritionSummary && report.nutritionSummary.achievementRates) {
    const rates = report.nutritionSummary.achievementRates
    Object.keys(rates).forEach(nutrient => {
      const data = rates[nutrient]
      lines.push(`${nutrient},${data.actual},${getNutrientUnit(nutrient)},${data.status}`)
    })
  }
  
  return lines.join('\n')
}

/**
 * 获取营养素单位
 * @param {string} nutrient 营养素名称
 * @returns {string} 单位
 */
function getNutrientUnit(nutrient) {
  const units = {
    calories: 'kcal',
    protein: 'g',
    fat: 'g',
    carbohydrates: 'g',
    fiber: 'g',
    vitaminA: 'μg',
    vitaminC: 'mg',
    calcium: 'mg',
    iron: 'mg',
    potassium: 'mg'
  }
  return units[nutrient] || ''
}