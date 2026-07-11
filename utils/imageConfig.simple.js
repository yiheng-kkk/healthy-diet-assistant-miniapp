// 简化版图片配置 - 用于测试语法问题

// 主要图片源
const IMAGE_BASE_URL = 'https://www.sighted.cn/app-ui/images';

// 本地占位符图片
const PLACEHOLDER_IMAGE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

// 简化的图片配置
const ImageConfig = {
  food: {
    apple: {
      primary: IMAGE_BASE_URL + '/food/apple.jpg',
      fallback: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=400&h=300&fit=crop'
    },
    banana: {
      primary: IMAGE_BASE_URL + '/food/banana.jpg',
      fallback: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400&h=300&fit=crop'
    }
  },
  avatars: {
    user: {
      primary: IMAGE_BASE_URL + '/avatars/user-avatar.jpg',
      fallback: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face'
    }
  }
};

// 获取图片URL的函数
function getImageUrl(category, name) {
  if (ImageConfig[category] && ImageConfig[category][name]) {
    const imageConfig = ImageConfig[category][name];
    if (typeof imageConfig === 'object' && imageConfig.primary) {
      return imageConfig.primary;
    }
    return imageConfig;
  }
  return PLACEHOLDER_IMAGE;
}

// 获取备用图片URL的函数
function getFallbackImageUrl(category, name) {
  if (ImageConfig[category] && ImageConfig[category][name]) {
    const imageConfig = ImageConfig[category][name];
    if (typeof imageConfig === 'object' && imageConfig.fallback) {
      return imageConfig.fallback;
    }
  }
  return PLACEHOLDER_IMAGE;
}

// 安全加载图片的函数
function loadImageSafely(category, name) {
  return new Promise(function(resolve) {
    const primaryUrl = getImageUrl(category, name);
    const fallbackUrl = getFallbackImageUrl(category, name);
    
    wx.getImageInfo({
      src: primaryUrl,
      success: function() {
        resolve(primaryUrl);
      },
      fail: function() {
        if (fallbackUrl && fallbackUrl !== PLACEHOLDER_IMAGE) {
          wx.getImageInfo({
            src: fallbackUrl,
            success: function() {
              resolve(fallbackUrl);
            },
            fail: function() {
              resolve(PLACEHOLDER_IMAGE);
            }
          });
        } else {
          resolve(PLACEHOLDER_IMAGE);
        }
      }
    });
  });
}

// 预加载关键图片的函数
function preloadCriticalImages() {
  const criticalImages = [
    ['avatars', 'user'],
    ['food', 'apple'],
    ['food', 'banana']
  ];
  
  criticalImages.forEach(function(imageConfig) {
    const category = imageConfig[0];
    const name = imageConfig[1];
    
    loadImageSafely(category, name).then(function(imageUrl) {
      console.log('关键图片加载成功: ' + category + '/' + name + ' -> ' + imageUrl);
    }).catch(function(error) {
      console.log('关键图片加载失败: ' + category + '/' + name, error);
    });
  });
}

module.exports = {
  ImageConfig: ImageConfig,
  getImageUrl: getImageUrl,
  getFallbackImageUrl: getFallbackImageUrl,
  loadImageSafely: loadImageSafely,
  preloadCriticalImages: preloadCriticalImages,
  IMAGE_BASE_URL: IMAGE_BASE_URL,
  PLACEHOLDER_IMAGE: PLACEHOLDER_IMAGE
};