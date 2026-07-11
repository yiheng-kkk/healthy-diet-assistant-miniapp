# 康禾健康饮食助手 - 图片资源说明

## 📸 图片资源来源

所有图片资源统一从 **https://www.sighted.cn/app-ui** 网站获取，确保设计风格的一致性和高质量。

## 🗂 图片分类结构

### 1. 用户头像 (avatars/)
- `ai-nutritionist.jpg` - AI营养师头像，用于聊天界面
- `user-avatar.jpg` - 用户默认头像
- `default-user.jpg` - 备用用户头像
- `app-mascot.jpg` - 应用吉祥物头像

**使用位置：**
- AI营养师聊天页面
- 用户个人中心
- 消息对话界面

### 2. 食物图片 (food/)

#### 基础食材
- `tomato.jpg` - 番茄
- `cucumber.jpg` - 黄瓜  
- `apple.jpg` - 苹果
- `banana.jpg` - 香蕉
- `chicken-breast.jpg` - 鸡胸肉
- `salmon.jpg` - 三文鱼

#### 菜品展示
- `tomato-mushroom.jpg` - 番茄杏鲍菇
- `salad-detail.jpg` - 沙拉详情图
- `egg-nutrition.jpg` - 鸡蛋营养分析图

#### 餐次记录
- `breakfast-1.jpg` / `breakfast-2.jpg` - 早餐图片
- `lunch-1.jpg` / `lunch-2.jpg` - 午餐图片
- `dinner-1.jpg` / `dinner-2.jpg` - 晚餐图片
- `snack-1.jpg` / `snack-2.jpg` - 零食图片

#### 食谱相关
- `diet-recipe.jpg` - 减肥食谱
- `healthy-meal.jpg` - 健康餐食
- `low-calorie.jpg` - 低热量食物

**使用位置：**
- 首页推荐食谱
- 食物日记页面
- 营养查询结果
- AI识别结果展示

### 3. 功能背景图 (features/)
- `ar-recognition-bg.jpg` - AR识别功能背景
- `exercise-bg.jpg` - 运动功能背景
- `nutrition-bg.jpg` - 营养分析背景
- `diet-plan-bg.jpg` - 饮食计划背景

**使用位置：**
- 首页功能卡片背景
- 功能介绍页面

### 4. 设备图片 (devices/)
- `apple-watch.jpg` - Apple Watch展示图
- `iphone.jpg` - iPhone设备图
- `smart-scale.jpg` - 智能体重秤

**使用位置：**
- 首页Apple Watch集成展示
- 设备连接页面

### 5. 轻断食计划 (fasting/)
- `plan-14-10.jpg` - 14-10断食计划图
- `plan-16-8.jpg` - 16-8断食计划图
- `plan-20-4.jpg` - 20-4断食计划图
- `plan-22-2.jpg` - 22-2断食计划图
- `timer-bg.jpg` - 计时器背景图

**使用位置：**
- 轻断食计划选择页面
- 断食计时器界面

### 6. 表情包和贴纸 (stickers/)
- `cute-mascot.jpg` - 可爱吉祥物表情
- `celebration.jpg` - 庆祝表情
- `encouragement.jpg` - 鼓励表情
- `thumbs-up.jpg` - 点赞表情

**使用位置：**
- AI营养师聊天界面
- 成就达成提示
- 互动反馈

### 7. 运动图片 (exercise/)
- `running.jpg` - 跑步
- `swimming.jpg` - 游泳
- `cycling.jpg` - 骑行
- `yoga.jpg` - 瑜伽
- `weight-lifting.jpg` - 举重

**使用位置：**
- 运动记录页面
- 运动类型选择
- 运动数据展示

### 8. 背景图片 (backgrounds/)
- `gradient-1.jpg` - 渐变背景1
- `gradient-2.jpg` - 渐变背景2
- `pattern-1.jpg` - 图案背景1
- `abstract-1.jpg` - 抽象背景1

**使用位置：**
- 页面背景
- 卡片背景
- 装饰元素

### 9. 图标 (icons/)
- `nutrition.png` - 营养图标
- `exercise.png` - 运动图标
- `diet.png` - 饮食图标
- `health.png` - 健康图标
- `ai.png` - AI图标
- `ar.png` - AR图标

**使用位置：**
- 功能按钮图标
- 导航图标
- 状态指示图标

### 10. 分享图片 (share/)
- `app-cover.jpg` - 应用封面图
- `diet-diary.jpg` - 饮食日记分享图
- `ai-nutritionist.jpg` - AI营养师分享图
- `fasting-plan.jpg` - 断食计划分享图
- `ar-recognition.jpg` - AR识别分享图

**使用位置：**
- 微信分享封面
- 朋友圈分享图片

## 🛠 技术实现

### 图片配置管理
```javascript
// utils/imageConfig.js
const IMAGE_BASE_URL = 'https://www.sighted.cn/app-ui/images';

const ImageConfig = {
  food: {
    tomato: `${IMAGE_BASE_URL}/food/tomato.jpg`,
    // ... 其他配置
  }
};
```

### 使用方式
```javascript
// 在页面中引入
const { ImageConfig, getImageUrl } = require('../../utils/imageConfig.js');

// 使用图片
const tomatoImage = getImageUrl('food', 'tomato');
```

### 预加载机制
```javascript
// 预加载关键图片
const preloadCriticalImages = () => {
  const criticalImages = [
    ImageConfig.avatars.aiNutritionist,
    ImageConfig.food.saladDetail,
    // ... 其他关键图片
  ];
  preloadImages(criticalImages);
};
```

## 📱 页面图片映射

### 首页 (pages/index/index)
- 推荐食谱：`food/tomato-mushroom.jpg`, `food/cucumber.jpg`, `food/diet-recipe.jpg`
- AR功能背景：`features/ar-recognition-bg.jpg`
- 运动功能背景：`features/exercise-bg.jpg`
- Apple Watch：`devices/apple-watch.jpg`

### 食物日记 (pages/food-diary/food-diary)
- 食物网格：`food/breakfast-1.jpg` ~ `food/snack-2.jpg`
- 详情图片：`food/salad-detail.jpg`

### AI营养师 (pages/ai-nutritionist/ai-nutritionist)
- AI头像：`avatars/ai-nutritionist.jpg`
- 用户头像：`avatars/user-avatar.jpg`
- 食物分析：`food/egg-nutrition.jpg`
- 表情包：`stickers/cute-mascot.jpg`

### 轻断食 (pages/intermittent-fasting/intermittent-fasting)
- 计划图片：`fasting/plan-14-10.jpg` ~ `fasting/plan-22-2.jpg`

### AR识别 (pages/ar-recognition/ar-recognition)
- 识别结果展示：动态获取食物图片

## 🎨 图片规范

### 尺寸要求
- **头像图片**: 200x200px (1:1)
- **食物图片**: 400x300px (4:3)
- **背景图片**: 750x1334px (9:16)
- **功能卡片**: 400x200px (2:1)
- **图标**: 64x64px (1:1)

### 质量要求
- 所有图片使用高清质量
- 支持Retina显示屏
- 文件大小控制在500KB以内
- 使用WebP格式优化加载速度

### 风格要求
- 色调统一，符合应用整体设计风格
- 食物图片要求真实、诱人
- 背景图片要求简洁、不干扰前景内容
- 图标要求简洁、易识别

## 🔄 图片更新流程

1. **设计阶段**: 根据UI设计确定所需图片
2. **资源获取**: 从 sighted.cn 获取匹配的图片资源
3. **配置更新**: 更新 `utils/imageConfig.js` 配置文件
4. **代码集成**: 在相应页面中使用新的图片配置
5. **测试验证**: 确保图片正常加载和显示

## 📊 性能优化

### 图片懒加载
- 非关键图片采用懒加载策略
- 优先加载首屏可见图片

### 缓存策略
- 利用微信小程序的图片缓存机制
- 设置合理的缓存过期时间

### 压缩优化
- 使用适当的图片压缩比例
- 根据显示尺寸选择合适的图片规格

这个图片资源系统确保了应用的视觉一致性和加载性能，同时便于维护和更新。