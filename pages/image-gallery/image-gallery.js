// pages/image-gallery/image-gallery.js
const { ImageConfig, getImageUrl, loadImageSafely } = require('../../utils/imageConfig.js');

// 整理所有图片分类和图片数据
function getAllImages() {
  const categories = Object.keys(ImageConfig);
  const allImages = [];
  let id = 1;

  categories.forEach(category => {
    const imageNames = Object.keys(ImageConfig[category]);
    imageNames.forEach(name => {
      allImages.push({
        id: id++,
        category: category,
        name: name,
        url: getImageUrl(category, name),
        fallbackUrl: ImageConfig[category][name].fallback
      });
    });
  });

  return {
    categories: categories,
    allImages: allImages
  };
}

Page({
  data: {
    categories: [],
    allImages: [],
    currentCategory: '',
    imagesInCategory: [],
    totalImages: 0,
    loadingImages: {},
    errorImages: {}
  },

  onLoad: function() {
    const { categories, allImages } = getAllImages();
    this.setData({
      categories: categories,
      allImages: allImages,
      totalImages: allImages.length
    });

    // 默认显示第一个分类
    if (categories.length > 0) {
      this.switchCategory({ currentTarget: { dataset: { category: categories[0] } } });
    }
  },

  switchCategory: function(e) {
    const category = e.currentTarget.dataset.category;
    const imagesInCategory = this.data.allImages.filter(image => image.category === category);

    // 初始化加载状态
    const loadingImages = { ...this.data.loadingImages };
    imagesInCategory.forEach(image => {
      loadingImages[image.id] = true;
    });

    this.setData({
      currentCategory: category,
      imagesInCategory: imagesInCategory,
      loadingImages: loadingImages,
      errorImages: {}
    });

    // 安全加载图片
    imagesInCategory.forEach(image => {
      loadImageSafely(image.category, image.name).then(url => {
        // 更新图片URL（如果使用了备用图片）
        if (url !== image.url) {
          const updatedImages = [...this.data.imagesInCategory];
          const index = updatedImages.findIndex(img => img.id === image.id);
          if (index !== -1) {
            updatedImages[index].url = url;
            this.setData({
              imagesInCategory: updatedImages
            });
          }
        }

        // 更新加载状态
        const loadingImages = { ...this.data.loadingImages };
        loadingImages[image.id] = false;
        this.setData({
          loadingImages: loadingImages
        });
      }).catch(() => {
        // 更新错误状态
        const loadingImages = { ...this.data.loadingImages };
        const errorImages = { ...this.data.errorImages };
        loadingImages[image.id] = false;
        errorImages[image.id] = true;
        this.setData({
          loadingImages: loadingImages,
          errorImages: errorImages
        });
      });
    });
  },

  onImageLoad: function(e) {
    const id = e.currentTarget.dataset.id;
    const loadingImages = { ...this.data.loadingImages };
    loadingImages[id] = false;
    this.setData({
      loadingImages: loadingImages
    });
  },

  onImageError: function(e) {
    const id = e.currentTarget.dataset.id;
    const loadingImages = { ...this.data.loadingImages };
    const errorImages = { ...this.data.errorImages };
    loadingImages[id] = false;
    errorImages[id] = true;
    this.setData({
      loadingImages: loadingImages,
      errorImages: errorImages
    });
  }
});