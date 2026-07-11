/**
 * 图片管理工具
 * 提供图片测试、缓存和管理功能
 */

const { ImageConfig, loadImageSafely, PLACEHOLDER_IMAGE } = require('./imageConfig.js');

class ImageManager {
  constructor() {
    this.imageCache = new Map();
    this.failedImages = new Set();
    this.loadingPromises = new Map();
  }

  /**
   * 测试所有图片的可用性
   */
  async testAllImages() {
    const results = {
      total: 0,
      success: 0,
      failed: 0,
      details: {}
    };

    for (const [category, images] of Object.entries(ImageConfig)) {
      results.details[category] = {};
      
      for (const [name, config] of Object.entries(images)) {
        results.total++;
        
        try {
          const imageUrl = await loadImageSafely(category, name);
          const isSuccess = imageUrl !== PLACEHOLDER_IMAGE;
          
          results.details[category][name] = {
            success: isSuccess,
            url: imageUrl,
            isPrimary: isSuccess && imageUrl === config.primary
          };
          
          if (isSuccess) {
            results.success++;
          } else {
            results.failed++;
          }
        } catch (error) {
          results.failed++;
          results.details[category][name] = {
            success: false,
            error: error.message
          };
        }
      }
    }

    return results;
  }

  /**
   * 获取图片并缓存结果
   */
  async getImageWithCache(category, name) {
    const cacheKey = `${category}:${name}`;
    
    // 如果已经在缓存中，直接返回
    if (this.imageCache.has(cacheKey)) {
      return this.imageCache.get(cacheKey);
    }

    // 如果正在加载中，返回现有的Promise
    if (this.loadingPromises.has(cacheKey)) {
      return this.loadingPromises.get(cacheKey);
    }

    // 创建加载Promise
    const loadingPromise = loadImageSafely(category, name).then(url => {
      this.imageCache.set(cacheKey, url);
      this.loadingPromises.delete(cacheKey);
      return url;
    }).catch(error => {
      this.failedImages.add(cacheKey);
      this.loadingPromises.delete(cacheKey);
      return PLACEHOLDER_IMAGE;
    });

    this.loadingPromises.set(cacheKey, loadingPromise);
    return loadingPromise;
  }

  /**
   * 预加载指定类别的所有图片
   */
  async preloadCategory(category) {
    if (!ImageConfig[category]) {
      throw new Error(`Category ${category} not found`);
    }

    const promises = Object.keys(ImageConfig[category]).map(name => 
      this.getImageWithCache(category, name)
    );

    const results = await Promise.allSettled(promises);
    
    return {
      category,
      total: results.length,
      success: results.filter(r => r.status === 'fulfilled').length,
      failed: results.filter(r => r.status === 'rejected').length
    };
  }

  /**
   * 清理缓存
   */
  clearCache() {
    this.imageCache.clear();
    this.failedImages.clear();
    this.loadingPromises.clear();
  }

  /**
   * 获取缓存统计
   */
  getCacheStats() {
    return {
      cached: this.imageCache.size,
      failed: this.failedImages.size,
      loading: this.loadingPromises.size
    };
  }

  /**
   * 生成图片测试报告
   */
  async generateTestReport() {
    console.log('开始图片可用性测试...');
    const startTime = Date.now();
    
    const results = await this.testAllImages();
    const endTime = Date.now();
    
    const report = {
      timestamp: new Date().toISOString(),
      duration: endTime - startTime,
      summary: {
        total: results.total,
        success: results.success,
        failed: results.failed,
        successRate: ((results.success / results.total) * 100).toFixed(2) + '%'
      },
      details: results.details,
      recommendations: this.generateRecommendations(results)
    };

    console.log('图片测试报告:', report);
    return report;
  }

  /**
   * 生成优化建议
   */
  generateRecommendations(results) {
    const recommendations = [];
    
    if (results.failed > 0) {
      recommendations.push({
        type: 'error',
        message: `发现 ${results.failed} 个图片加载失败，建议检查图片URL或网络连接`
      });
    }

    if (results.success / results.total < 0.8) {
      recommendations.push({
        type: 'warning',
        message: '图片成功率低于80%，建议使用本地图片或更可靠的图片服务'
      });
    }

    // 检查各类别的失败情况
    for (const [category, images] of Object.entries(results.details)) {
      const categoryFailed = Object.values(images).filter(img => !img.success).length;
      const categoryTotal = Object.keys(images).length;
      
      if (categoryFailed > categoryTotal * 0.5) {
        recommendations.push({
          type: 'category',
          message: `${category} 类别图片失败率过高 (${categoryFailed}/${categoryTotal})，建议重点优化`
        });
      }
    }

    return recommendations;
  }

  /**
   * 导出失败的图片列表
   */
  exportFailedImages(results) {
    const failedList = [];
    
    for (const [category, images] of Object.entries(results.details)) {
      for (const [name, result] of Object.entries(images)) {
        if (!result.success) {
          failedList.push({
            category,
            name,
            error: result.error || 'Load failed'
          });
        }
      }
    }

    return failedList;
  }
}

// 创建全局实例
const imageManager = new ImageManager();

module.exports = {
  ImageManager,
  imageManager
};