// 康禾健康饮食助手 - 图片资源配置

// 本地图片基础路径
const LOCAL_IMAGE_BASE = '/images';

// 本地占位符图片
const PLACEHOLDER_IMAGE = '/images/placeholder.png';

// 图片配置 - 使用本地图片资源
const ImageConfig = {
  // 用户头像
  avatars: {
    user: {
      primary: '/images/IMG_2544.jpg',
      fallback: '/images/placeholder.png'
    },
    'ai-nutritionist': {
      primary: '/images/IMG_2545.jpg',
      fallback: '/images/placeholder.png'
    },
    mascot: {
      primary: '/images/IMG_2546.jpg',
      fallback: '/images/placeholder.png'
    }
  },

  // 食物图片
  food: {
    apple: {
      primary: '/images/anh-nguyen-kcA-c3f_3FE-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    banana: {
      primary: '/images/anna-tukhfatullina-food-photographer-stylist-Mzy-OjtCI70-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    'chicken-breast': {
      primary: '/images/arturrro-GdTLaWamFHw-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    salmon: {
      primary: '/images/brooke-lark-qdyBKWSzpSI-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    salad: {
      primary: '/images/chad-montano-lP5MCM6nZ5A-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    'egg-nutrition': {
      primary: '/images/deniz-altindas-jVLahCBXaJs-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    'breakfast-1': {
      primary: '/images/emanuel-ekstrom-KJOUnsGXq58-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    'lunch-1': {
      primary: '/images/ernest-porzi-Z-Y6I45f9kQ-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    'dinner-1': {
      primary: '/images/jimmy-dean-Yn0l7uwBrpw-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    'healthy-meal': {
      primary: '/images/khloe-arledge-ND3edEmzcdQ-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    'fruit-bowl': {
      primary: '/images/lauren-mancke-sil2Hx4iupI-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    'vegetable-dish': {
      primary: '/images/lily-banse--YHSwy6uqvk-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    'protein-meal': {
      primary: '/images/rachel-park-hrlvr2ZlUNk-unsplash.jpg',
      fallback: '/images/placeholder.png'
    }
  },

  // 功能背景图
  features: {
    'ar-recognition': {
      primary: '/images/IMG_2559.PNG',
      fallback: '/images/placeholder.png'
    },
    exercise: {
      primary: '/images/IMG_2560.PNG',
      fallback: '/images/placeholder.png'
    },
    nutrition: {
      primary: '/images/IMG_2561.PNG',
      fallback: '/images/placeholder.png'
    },
    'diet-plan': {
      primary: '/images/IMG_2562.PNG',
      fallback: '/images/placeholder.png'
    }
  },

  // 设备图片
  devices: {
    'apple-watch': {
      primary: '/images/IMG_2563.PNG',
      fallback: '/images/placeholder.png'
    },
    iphone: {
      primary: '/images/IMG_2564.PNG',
      fallback: '/images/placeholder.png'
    },
    'smart-scale': {
      primary: '/images/IMG_2565.PNG',
      fallback: '/images/placeholder.png'
    }
  },

  // 轻断食计划
  fasting: {
    'plan-14-10': {
      primary: '/images/IMG_2566.PNG',
      fallback: '/images/placeholder.png'
    },
    'plan-16-8': {
      primary: '/images/IMG_2567.PNG',
      fallback: '/images/placeholder.png'
    },
    'plan-20-4': {
      primary: '/images/IMG_2568.PNG',
      fallback: '/images/placeholder.png'
    },
    'plan-22-2': {
      primary: '/images/IMG_2569.PNG',
      fallback: '/images/placeholder.png'
    },
    'timer-bg': {
      primary: '/images/IMG_2569 2.PNG',
      fallback: '/images/placeholder.png'
    }
  },

  // 表情包和贴纸
  stickers: {
    'cute-mascot': {
      primary: '/images/IMG_2544.jpg',
      fallback: '/images/placeholder.png'
    },
    celebration: {
      primary: '/images/IMG_2545.jpg',
      fallback: '/images/placeholder.png'
    },
    encouragement: {
      primary: '/images/IMG_2546.jpg',
      fallback: '/images/placeholder.png'
    },
    'thumbs-up': {
      primary: '/images/anh-nguyen-kcA-c3f_3FE-unsplash.jpg',
      fallback: '/images/placeholder.png'
    }
  },

  // 运动图片
  exercise: {
    running: {
      primary: '/images/anna-tukhfatullina-food-photographer-stylist-Mzy-OjtCI70-unsplash-1.jpg',
      fallback: '/images/placeholder.png'
    },
    swimming: {
      primary: '/images/arturrro-GdTLaWamFHw-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    cycling: {
      primary: '/images/brooke-lark-qdyBKWSzpSI-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    yoga: {
      primary: '/images/chad-montano-lP5MCM6nZ5A-unsplash.jpg',
      fallback: '/images/placeholder.png'
    },
    'weight-lifting': {
      primary: '/images/deniz-altindas-jVLahCBXaJs-unsplash.jpg',
      fallback: '/images/placeholder.png'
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
    ['food', 'banana'],
    ['features', 'nutrition'],
    ['fasting', 'plan-16-8']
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
  ImageConfig,
  getImageUrl,
  getFallbackImageUrl,
  loadImageSafely,
  preloadCriticalImages
};