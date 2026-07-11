# 图片资源管理指南

## 概述

本项目使用了一套完整的图片管理系统，支持主图片和备用图片的自动切换，确保在主图片服务不可用时能够正常显示内容。

## 图片配置结构

### 1. 图片分类

- **avatars**: 用户头像和AI助手头像
- **food**: 食物、食材、餐品图片
- **features**: 功能背景图
- **devices**: 设备图片（手表、手机等）
- **fasting**: 轻断食计划相关图片
- **stickers**: 表情包和贴纸
- **exercise**: 运动相关图片
- **backgrounds**: 背景图片
- **icons**: 功能图标
- **share**: 分享图片

### 2. 图片配置格式

每个图片都有主图片和备用图片：

```javascript
imageName: {
  primary: '主图片URL',
  fallback: '备用图片URL'
}
```

## 使用方法

### 1. 基本使用

```javascript
const { getImageUrl } = require('../../utils/imageConfig.js');

// 获取图片URL
const imageUrl = getImageUrl('food', 'apple');
```

### 2. 安全加载（推荐）

```javascript
const { loadImageSafely } = require('../../utils/imageConfig.js');

// 自动处理主图片失败时的备用图片加载
const imageUrl = await loadImageSafely('food', 'apple');
```

### 3. 批量预加载

```javascript
const { imageManager } = require('../../utils/imageManager.js');

// 预加载特定类别的所有图片
const result = await imageManager.preloadCategory('food');
```

## 图片来源

### 主图片源
- 服务器地址：`https://www.sighted.cn/app-ui/images`
- 状态：部分图片可能404

### 备用图片源
- **Unsplash**: 免费高质量图片服务
- **特点**: 
  - 免费使用
  - 高质量图片
  - 稳定的CDN
  - 支持参数调整（尺寸、裁剪等）

### 备用图片URL格式
```
https://images.unsplash.com/photo-{photo-id}?w={width}&h={height}&fit=crop
```

参数说明：
- `w`: 宽度
- `h`: 高度  
- `fit=crop`: 裁剪模式
- `crop=face`: 人脸裁剪（适用于头像）

## 图片测试工具

### 访问测试页面
在微信开发者工具中访问：`pages/image-test/image-test`

### 功能特性
1. **全面测试**: 测试所有图片的可用性
2. **分类测试**: 按类别测试特定图片
3. **详细报告**: 显示成功率、失败列表等
4. **优化建议**: 根据测试结果提供改进建议
5. **缓存管理**: 清理图片缓存

### 测试报告内容
- 总体统计（总数、成功、失败、成功率）
- 分类详情
- 失败图片列表
- 优化建议

## 性能优化

### 1. 图片缓存
- 自动缓存已加载的图片URL
- 避免重复加载相同图片
- 支持缓存清理

### 2. 预加载策略
- 关键图片优先加载
- 按需加载非关键图片
- 支持批量预加载

### 3. 错误处理
- 主图片失败自动切换备用图片
- 备用图片失败使用占位符
- 详细的错误日志记录

## 添加新图片

### 1. 更新配置文件
在 `utils/imageConfig.js` 中添加新图片：

```javascript
newCategory: {
  newImage: {
    primary: `${IMAGE_BASE_URL}/new-category/new-image.jpg`,
    fallback: 'https://images.unsplash.com/photo-xxx?w=400&h=300&fit=crop'
  }
}
```

### 2. 选择合适的备用图片
1. 访问 [Unsplash](https://unsplash.com)
2. 搜索相关关键词
3. 选择合适的图片
4. 复制图片ID
5. 构造URL：`https://images.unsplash.com/photo-{ID}?w=400&h=300&fit=crop`

### 3. 测试新图片
使用图片测试工具验证新添加的图片是否正常工作。

## 故障排除

### 常见问题

1. **图片显示为占位符**
   - 检查主图片URL是否正确
   - 检查备用图片URL是否可访问
   - 查看控制台错误日志

2. **图片加载缓慢**
   - 使用图片预加载功能
   - 检查网络连接
   - 考虑使用更小尺寸的图片

3. **批量图片失败**
   - 检查图片服务器状态
   - 验证网络连接
   - 运行图片测试工具诊断

### 调试技巧

1. **启用详细日志**
   ```javascript
   // 在控制台查看图片加载日志
   console.log('图片预加载成功:', url);
   console.log('图片预加载失败:', url, error);
   ```

2. **使用测试工具**
   - 定期运行图片测试
   - 关注失败率变化
   - 根据建议优化配置

3. **监控图片性能**
   - 查看缓存命中率
   - 监控加载时间
   - 分析失败原因

## 最佳实践

1. **图片尺寸优化**
   - 根据显示需求选择合适尺寸
   - 避免加载过大图片
   - 使用适当的压缩比

2. **备用图片选择**
   - 选择与主题相关的图片
   - 确保备用图片稳定可用
   - 保持视觉风格一致

3. **性能监控**
   - 定期运行图片测试
   - 监控图片加载性能
   - 及时更新失效图片

4. **用户体验**
   - 提供有意义的占位符
   - 实现渐进式图片加载
   - 处理加载失败的用户反馈