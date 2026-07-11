// utils/simpleChart.js
// 简单图表工具 - 用于营养信息可视化

/**
 * 简单图表工具类
 * 提供基础的图表绘制功能
 */
class SimpleChart {
  
  /**
   * 生成饼图SVG
   * @param {Array} data 数据数组 [{name, value, color}]
   * @param {Object} options 配置选项
   * @returns {String} SVG字符串
   */
  static generatePieChartSVG(data, options = {}) {
    const {
      width = 300,
      height = 300,
      centerX = 150,
      centerY = 150,
      radius = 120,
      showLabels = true,
      showLegend = true
    } = options

    const total = data.reduce((sum, item) => sum + item.value, 0)
    if (total === 0) return ''

    let currentAngle = -90 // 从顶部开始
    let svgPaths = ''
    let legends = ''

    data.forEach((item, index) => {
      const percentage = (item.value / total) * 100
      const angle = (item.value / total) * 360
      const endAngle = currentAngle + angle

      // 计算路径
      const startX = centerX + radius * Math.cos(currentAngle * Math.PI / 180)
      const startY = centerY + radius * Math.sin(currentAngle * Math.PI / 180)
      const endX = centerX + radius * Math.cos(endAngle * Math.PI / 180)
      const endY = centerY + radius * Math.sin(endAngle * Math.PI / 180)

      const largeArcFlag = angle > 180 ? 1 : 0

      const pathData = [
        `M ${centerX} ${centerY}`,
        `L ${startX} ${startY}`,
        `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endX} ${endY}`,
        'Z'
      ].join(' ')

      svgPaths += `<path d="${pathData}" fill="${item.color}" stroke="white" stroke-width="2" opacity="0.9"/>`

      // 添加标签
      if (showLabels && percentage > 5) {
        const labelAngle = currentAngle + angle / 2
        const labelRadius = radius * 0.7
        const labelX = centerX + labelRadius * Math.cos(labelAngle * Math.PI / 180)
        const labelY = centerY + labelRadius * Math.sin(labelAngle * Math.PI / 180)

        svgPaths += `<text x="${labelX}" y="${labelY}" text-anchor="middle" dominant-baseline="middle" fill="white" font-size="12" font-weight="bold">${percentage.toFixed(1)}%</text>`
      }

      // 生成图例
      if (showLegend) {
        const legendY = 20 + index * 25
        legends += `
          <rect x="10" y="${legendY - 8}" width="12" height="12" fill="${item.color}"/>
          <text x="30" y="${legendY}" font-size="14" fill="#333">${item.name}: ${item.value}g</text>
        `
      }

      currentAngle = endAngle
    })

    return `
      <svg width="${width}" height="${height + (showLegend ? data.length * 25 + 20 : 0)}" viewBox="0 0 ${width} ${height + (showLegend ? data.length * 25 + 20 : 0)}">
        ${svgPaths}
        ${showLegend ? legends : ''}
      </svg>
    `
  }

  /**
   * 生成柱状图SVG
   * @param {Array} data 数据数组 [{name, value, color}]
   * @param {Object} options 配置选项
   * @returns {String} SVG字符串
   */
  static generateBarChartSVG(data, options = {}) {
    const {
      width = 400,
      height = 300,
      margin = { top: 20, right: 20, bottom: 60, left: 60 },
      showValues = true,
      orientation = 'vertical'
    } = options

    const chartWidth = width - margin.left - margin.right
    const chartHeight = height - margin.top - margin.bottom

    const maxValue = Math.max(...data.map(item => item.value))
    if (maxValue === 0) return ''

    let bars = ''
    let labels = ''
    let values = ''

    if (orientation === 'vertical') {
      const barWidth = chartWidth / data.length * 0.8
      const barSpacing = chartWidth / data.length

      data.forEach((item, index) => {
        const barHeight = (item.value / maxValue) * chartHeight
        const x = margin.left + index * barSpacing + (barSpacing - barWidth) / 2
        const y = margin.top + chartHeight - barHeight

        bars += `<rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" fill="${item.color}" opacity="0.8"/>`

        // 添加标签
        labels += `<text x="${x + barWidth / 2}" y="${height - margin.bottom + 15}" text-anchor="middle" font-size="12" fill="#666">${item.name}</text>`

        // 添加数值
        if (showValues) {
          values += `<text x="${x + barWidth / 2}" y="${y - 5}" text-anchor="middle" font-size="11" fill="#333">${item.value}</text>`
        }
      })
    } else {
      // 水平柱状图
      const barHeight = chartHeight / data.length * 0.8
      const barSpacing = chartHeight / data.length

      data.forEach((item, index) => {
        const barWidth = (item.value / maxValue) * chartWidth
        const x = margin.left
        const y = margin.top + index * barSpacing + (barSpacing - barHeight) / 2

        bars += `<rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" fill="${item.color}" opacity="0.8"/>`

        // 添加标签
        labels += `<text x="${margin.left - 10}" y="${y + barHeight / 2}" text-anchor="end" dominant-baseline="middle" font-size="12" fill="#666">${item.name}</text>`

        // 添加数值
        if (showValues) {
          values += `<text x="${x + barWidth + 5}" y="${y + barHeight / 2}" dominant-baseline="middle" font-size="11" fill="#333">${item.value}${item.unit || ''}</text>`
        }
      })
    }

    return `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
        <!-- 背景网格 -->
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f0f0f0" stroke-width="1"/>
          </pattern>
        </defs>
        <rect x="${margin.left}" y="${margin.top}" width="${chartWidth}" height="${chartHeight}" fill="url(#grid)"/>
        
        <!-- 柱状图 -->
        ${bars}
        
        <!-- 标签 -->
        ${labels}
        
        <!-- 数值 -->
        ${values}
        
        <!-- 坐标轴 -->
        <line x1="${margin.left}" y1="${margin.top + chartHeight}" x2="${margin.left + chartWidth}" y2="${margin.top + chartHeight}" stroke="#ccc" stroke-width="1"/>
        <line x1="${margin.left}" y1="${margin.top}" x2="${margin.left}" y2="${margin.top + chartHeight}" stroke="#ccc" stroke-width="1"/>
      </svg>
    `
  }

  /**
   * 生成雷达图SVG
   * @param {Array} data 数据数组 [{name, value, max}]
   * @param {Object} options 配置选项
   * @returns {String} SVG字符串
   */
  static generateRadarChartSVG(data, options = {}) {
    const {
      width = 300,
      height = 300,
      centerX = 150,
      centerY = 150,
      radius = 100,
      levels = 5,
      fillColor = 'rgba(76, 175, 80, 0.3)',
      strokeColor = '#1677FF'
    } = options

    if (data.length === 0) return ''

    const angleStep = (2 * Math.PI) / data.length
    let gridLines = ''
    let labels = ''
    let dataPath = ''

    // 生成网格线
    for (let level = 1; level <= levels; level++) {
      const levelRadius = (radius / levels) * level
      let gridPath = ''

      for (let i = 0; i < data.length; i++) {
        const angle = i * angleStep - Math.PI / 2
        const x = centerX + levelRadius * Math.cos(angle)
        const y = centerY + levelRadius * Math.sin(angle)

        if (i === 0) {
          gridPath += `M ${x} ${y}`
        } else {
          gridPath += ` L ${x} ${y}`
        }
      }
      gridPath += ' Z'

      gridLines += `<path d="${gridPath}" fill="none" stroke="#e0e0e0" stroke-width="1" opacity="${0.3 + (level / levels) * 0.4}"/>`
    }

    // 生成轴线和标签
    for (let i = 0; i < data.length; i++) {
      const angle = i * angleStep - Math.PI / 2
      const x = centerX + radius * Math.cos(angle)
      const y = centerY + radius * Math.sin(angle)

      // 轴线
      gridLines += `<line x1="${centerX}" y1="${centerY}" x2="${x}" y2="${y}" stroke="#e0e0e0" stroke-width="1"/>`

      // 标签
      const labelX = centerX + (radius + 20) * Math.cos(angle)
      const labelY = centerY + (radius + 20) * Math.sin(angle)
      labels += `<text x="${labelX}" y="${labelY}" text-anchor="middle" dominant-baseline="middle" font-size="12" fill="#666">${data[i].name}</text>`
    }

    // 生成数据路径
    for (let i = 0; i < data.length; i++) {
      const angle = i * angleStep - Math.PI / 2
      const value = Math.min(data[i].value, data[i].max)
      const normalizedValue = value / data[i].max
      const pointRadius = radius * normalizedValue
      const x = centerX + pointRadius * Math.cos(angle)
      const y = centerY + pointRadius * Math.sin(angle)

      if (i === 0) {
        dataPath += `M ${x} ${y}`
      } else {
        dataPath += ` L ${x} ${y}`
      }

      // 数据点
      labels += `<circle cx="${x}" cy="${y}" r="3" fill="${strokeColor}"/>`
    }
    dataPath += ' Z'

    return `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
        <!-- 网格 -->
        ${gridLines}
        
        <!-- 数据区域 -->
        <path d="${dataPath}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="2"/>
        
        <!-- 标签和数据点 -->
        ${labels}
      </svg>
    `
  }

  /**
   * 生成进度环SVG
   * @param {Number} percentage 百分比 (0-100)
   * @param {Object} options 配置选项
   * @returns {String} SVG字符串
   */
  static generateProgressRingSVG(percentage, options = {}) {
    const {
      size = 120,
      strokeWidth = 12,
      color = '#1677FF',
      backgroundColor = '#f0f0f0',
      showText = true
    } = options

    const radius = (size - strokeWidth) / 2
    const circumference = 2 * Math.PI * radius
    const strokeDasharray = circumference
    const strokeDashoffset = circumference - (percentage / 100) * circumference

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <!-- 背景圆环 -->
        <circle
          cx="${size / 2}"
          cy="${size / 2}"
          r="${radius}"
          fill="none"
          stroke="${backgroundColor}"
          stroke-width="${strokeWidth}"
        />
        
        <!-- 进度圆环 -->
        <circle
          cx="${size / 2}"
          cy="${size / 2}"
          r="${radius}"
          fill="none"
          stroke="${color}"
          stroke-width="${strokeWidth}"
          stroke-linecap="round"
          stroke-dasharray="${strokeDasharray}"
          stroke-dashoffset="${strokeDashoffset}"
          transform="rotate(-90 ${size / 2} ${size / 2})"
          style="transition: stroke-dashoffset 0.8s ease;"
        />
        
        ${showText ? `
          <!-- 百分比文字 -->
          <text
            x="${size / 2}"
            y="${size / 2}"
            text-anchor="middle"
            dominant-baseline="middle"
            font-size="${size * 0.15}"
            font-weight="bold"
            fill="#333"
          >
            ${Math.round(percentage)}%
          </text>
        ` : ''}
      </svg>
    `
  }

  /**
   * 生成营养成分对比图
   * @param {Array} ingredients 食材数组
   * @param {String} nutrient 对比的营养素
   * @returns {String} SVG字符串
   */
  static generateComparisonChartSVG(ingredients, nutrient, options = {}) {
    const {
      width = 400,
      height = 300,
      margin = { top: 20, right: 20, bottom: 60, left: 80 }
    } = options

    const data = ingredients.map(ingredient => ({
      name: ingredient.name,
      value: ingredient.nutrition[nutrient] || 0,
      color: this.getRandomColor()
    })).sort((a, b) => b.value - a.value)

    return this.generateBarChartSVG(data, {
      ...options,
      orientation: 'horizontal'
    })
  }

  /**
   * 获取随机颜色
   * @returns {String} 颜色值
   */
  static getRandomColor() {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8C8', '#F7DC6F', '#AED6F1', '#F1948A'
    ]
    return colors[Math.floor(Math.random() * colors.length)]
  }
}

module.exports = SimpleChart