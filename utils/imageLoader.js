// utils/imageLoader.js
// 图片懒加载和优化工具

class ImageLoader {
  constructor() {
    this.loadingImages = new Set()
    this.imageCache = new Map()
    this.compressionQuality = 0.8
    this.maxWidth = 750 // 最大宽度
    this.maxHeight = 750 // 最大高度
  }

  /**
   * 懒加载图片
   * @param {string} src 图片源地址
   * @param {Object} options 配置选项
   * @returns {Promise<string>} 处理后的图片地址
   */
  async lazyLoad(src, options = {}) {
    if (!src) return ''
    
    // 检查缓存
    if (this.imageCache.has(src)) {
      return this.imageCache.get(src)
    }
    
    // 防止重复加载
    if (this.loadingImages.has(src)) {
      return new Promise((resolve) => {
        const checkLoaded = () => {
          if (this.imageCache.has(src)) {
            resolve(this.imageCache.get(src))
          } else {
            setTimeout(checkLoaded, 100)
          }
        }
        checkLoaded()
      })
    }
    
    this.loadingImages.add(src)
    
    try {
      // 如果是本地图片，直接返回
      if (src.startsWith('/') || src.startsWith('data:')) {
        this.imageCache.set(src, src)
        this.loadingImages.delete(src)
        return src
      }
      
      // 下载并压缩图片
      const processedSrc = await this.downloadAndCompress(src, options)
      this.imageCache.set(src, processedSrc)
      this.loadingImages.delete(src)
      
      return processedSrc
    } catch (error) {
      console.error('Image lazy load error:', error)
      this.loadingImages.delete(src)
      
      // 返回占位图或原图
      const fallbackSrc = options.placeholder || src
      this.imageCache.set(src, fallbackSrc)
      return fallbackSrc
    }
  }

  /**
   * 下载并压缩图片
   * @param {string} src 图片源地址
   * @param {Object} options 配置选项
   * @returns {Promise<string>} 本地图片路径
   */
  downloadAndCompress(src, options = {}) {
    return new Promise((resolve, reject) => {
      // 先尝试直接使用网络图片
      wx.getImageInfo({
        src,
        success: (res) => {
          // 如果图片尺寸合适，直接使用
          if (res.width <= this.maxWidth && res.height <= this.maxHeight) {
            resolve(src)
            return
          }
          
          // 需要压缩的图片，下载到本地
          wx.downloadFile({
            url: src,
            success: (downloadRes) => {
              if (downloadRes.statusCode === 200) {
                this.compressImage(downloadRes.tempFilePath, options)
                  .then(resolve)
                  .catch(() => resolve(downloadRes.tempFilePath))
              } else {
                resolve(src)
              }
            },
            fail: () => resolve(src)
          })
        },
        fail: () => resolve(src)
      })
    })
  }

  /**
   * 压缩图片
   * @param {string} src 本地图片路径
   * @param {Object} options 压缩选项
   * @returns {Promise<string>} 压缩后的图片路径
   */
  compressImage(src, options = {}) {
    return new Promise((resolve, reject) => {
      const canvas = wx.createCanvasContext('imageCompressCanvas')
      
      wx.getImageInfo({
        src,
        success: (res) => {
          const { width, height } = res
          const maxWidth = options.maxWidth || this.maxWidth
          const maxHeight = options.maxHeight || this.maxHeight
          
          // 计算压缩后的尺寸
          let newWidth = width
          let newHeight = height
          
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height)
            newWidth = width * ratio
            newHeight = height * ratio
          }
          
          // 设置canvas尺寸
          canvas.width = newWidth
          canvas.height = newHeight
          
          // 绘制图片
          canvas.drawImage(src, 0, 0, newWidth, newHeight)
          canvas.draw(false, () => {
            // 导出压缩后的图片
            wx.canvasToTempFilePath({
              canvasId: 'imageCompressCanvas',
              width: newWidth,
              height: newHeight,
              quality: options.quality || this.compressionQuality,
              success: (res) => {
                resolve(res.tempFilePath)
              },
              fail: reject
            })
          })
        },
        fail: reject
      })
    })
  }

  /**
   * 预加载图片列表
   * @param {Array<string>} srcList 图片地址列表
   * @param {Object} options 配置选项
   * @returns {Promise<Array<string>>} 处理后的图片地址列表
   */
  async preloadImages(srcList, options = {}) {
    const promises = srcList.map(src => this.lazyLoad(src, options))
    
    try {
      return await Promise.all(promises)
    } catch (error) {
      console.error('Preload images error:', error)
      return srcList
    }
  }

  /**
   * 清除图片缓存
   * @param {string} src 可选，指定要清除的图片地址
   */
  clearCache(src) {
    if (src) {
      this.imageCache.delete(src)
    } else {
      this.imageCache.clear()
    }
  }

  /**
   * 获取缓存统计
   * @returns {Object} 缓存统计信息
   */
  getCacheStats() {
    return {
      cacheSize: this.imageCache.size,
      loadingCount: this.loadingImages.size
    }
  }

  /**
   * 生成缩略图URL（如果服务器支持）
   * @param {string} src 原图地址
   * @param {number} width 缩略图宽度
   * @param {number} height 缩略图高度
   * @returns {string} 缩略图地址
   */
  getThumbnailUrl(src, width = 200, height = 200) {
    if (!src || src.startsWith('/') || src.startsWith('data:')) {
      return src
    }
    
    // 如果服务器支持缩略图参数，可以在这里添加
    // 例如：return `${src}?w=${width}&h=${height}&q=${this.compressionQuality * 100}`
    
    return src
  }
}

// 创建全局图片加载器实例
const imageLoader = new ImageLoader()

module.exports = imageLoader