# 图片资源映射文档

本文档记录了小程序中所有图片资源的映射关系，确保每个图片都能正确加载。

## 已更新的图片配置

### 1. 图片配置文件 (utils/imageConfig.js)
- 更新了所有图片路径，指向本地 `/images/` 目录下的实际文件
- 使用 `placeholder.png` 作为备用图片

### 2. 用户头像
- AI营养师头像: `/images/IMG_2545.jpg`
- 用户头像: `/images/IMG_2544.jpg`
- 应用吉祥物: `/images/IMG_2546.jpg`

### 3. 食物图片
- 苹果: `/images/anh-nguyen-kcA-c3f_3FE-unsplash.jpg`
- 香蕉: `/images/anna-tukhfatullina-food-photographer-stylist-Mzy-OjtCI70-unsplash.jpg`
- 鸡胸肉: `/images/arturrro-GdTLaWamFHw-unsplash.jpg`
- 三文鱼: `/images/brooke-lark-qdyBKWSzpSI-unsplash.jpg`
- 沙拉: `/images/chad-montano-lP5MCM6nZ5A-unsplash.jpg`
- 鸡蛋营养: `/images/deniz-altindas-jVLahCBXaJs-unsplash.jpg`
- 早餐: `/images/emanuel-ekstrom-KJOUnsGXq58-unsplash.jpg`
- 午餐: `/images/ernest-porzi-Z-Y6I45f9kQ-unsplash.jpg`
- 晚餐: `/images/jimmy-dean-Yn0l7uwBrpw-unsplash.jpg`
- 健康餐: `/images/khloe-arledge-ND3edEmzcdQ-unsplash.jpg`
- 水果碗: `/images/lauren-mancke-sil2Hx4iupI-unsplash.jpg`
- 蔬菜料理: `/images/lily-banse--YHSwy6uqvk-unsplash.jpg`
- 蛋白质餐: `/images/rachel-park-hrlvr2ZlUNk-unsplash.jpg`

### 4. 功能背景图
- AR识别: `/images/IMG_2559.PNG`
- 运动功能: `/images/IMG_2560.PNG`
- 营养功能: `/images/IMG_2561.PNG`
- 饮食计划: `/images/IMG_2562.PNG`

### 5. 设备图片
- Apple Watch: `/images/IMG_2563.PNG`
- iPhone: `/images/IMG_2564.PNG`
- 智能秤: `/images/IMG_2565.PNG`

### 6. 轻断食计划
- 14:10计划: `/images/IMG_2566.PNG`
- 16:8计划: `/images/IMG_2567.PNG`
- 20:4计划: `/images/IMG_2568.PNG`
- 22:2计划: `/images/IMG_2569.PNG`
- 计时器背景: `/images/IMG_2569 2.PNG`

### 7. TabBar图标
- 所有TabBar图标暂时使用 `/images/placeholder.png`
- 建议后续添加专门的图标文件

## 已更新的页面文件

### WXML文件
- `pages/ai-nutritionist/ai-nutritionist.wxml` - 更新AI营养师和用户头像
- `pages/intermittent-fasting/intermittent-fasting.wxml` - 更新轻断食计划图片
- `pages/food-diary/food-diary.wxml` - 更新食物详情图片
- `pages/profile/profile.wxml` - 更新默认头像
- `pages/profile/edit-profile.wxml` - 更新头像预览
- `pages/nutrition-query/detail.wxml` - 更新食材图片
- `pages/recommendations/detail.wxml` - 使用配置文件中的图片
- `pages/recommendations/recommendations.wxml` - 使用配置文件中的图片
- `components/ErrorBoundary/ErrorBoundary.wxml` - 更新错误图标

### JS文件
- `pages/index/index.js` - 添加功能背景图片变量
- `pages/food-diary/food-diary.js` - 更新食物记录图片
- `pages/recommendations/recommendations.js` - 更新推荐菜品图片
- `pages/recommendations/detail.js` - 更新推荐详情图片
- 所有页面的分享图片都已更新为本地图片

### 配置文件
- `app.json` - 更新TabBar图标路径

## 图片加载优化

1. 使用了图片配置系统，支持主图片和备用图片
2. 实现了安全加载机制，图片加载失败时自动使用备用图片
3. 预加载关键图片，提升用户体验
4. 所有图片路径都指向本地资源，避免网络依赖

## 注意事项

1. 确保 `/images/placeholder.png` 文件存在，作为默认占位符
2. 建议为TabBar添加专门的图标文件（81x81px）
3. 所有图片文件都应该进行适当的压缩以减少包体积
4. 定期检查图片加载情况，确保所有图片都能正常显示

## 测试建议

1. 在小程序开发工具中测试所有页面的图片加载
2. 检查网络环境较差时的图片加载情况
3. 验证图片预览和分享功能是否正常
4. 测试不同设备上的图片显示效果