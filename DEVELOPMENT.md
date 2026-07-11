# 康禾健康饮食助手 - 开发指南

## 开发环境设置

### 1. 微信开发者工具配置

1. **下载微信开发者工具**
   - 访问 [微信开发者工具官网](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
   - 下载并安装最新版本

2. **导入项目**
   - 打开微信开发者工具
   - 选择"导入项目"
   - 选择项目根目录
   - 填入测试 AppID（可使用测试号）

3. **基础库版本**
   - 建议使用基础库版本 2.19.4 或更高
   - 在项目设置中可以调整基础库版本

### 2. 项目配置

#### AppID 配置
在 `project.config.json` 中配置你的 AppID：
```json
{
  "appid": "你的小程序AppID"
}
```

#### 云开发配置（可选）
如果需要使用云开发功能，在 `utils/env.js` 中配置：
```javascript
cloud: {
  enabled: true,
  envId: '你的云开发环境ID'
}
```

### 3. 开发模式特性

#### 自动检测开发环境
- 应用会自动检测当前运行环境
- 开发环境下会启用调试日志和模拟数据
- 云开发在开发环境下默认禁用

#### 调试功能
- 性能监控：自动记录页面加载时间
- 错误日志：自动捕获和记录错误
- 网络请求：监控API调用状态
- 兼容性测试：自动运行平台兼容性检查

#### 模拟数据
开发环境下使用模拟数据，无需真实API：
- 用户信息模拟
- 饮食记录模拟
- 营养数据模拟
- 推荐内容模拟

### 4. 常见问题解决

#### 问题1: 云开发初始化失败
```
Error: appid missing
```
**解决方案：**
- 这是正常现象，开发环境下云开发被禁用
- 如需启用，请配置正确的 AppID 和云开发环境ID

#### 问题2: 模块找不到
```
Error: module 'utils/xxx.js' is not defined
```
**解决方案：**
- 检查文件路径是否正确
- 确保模块文件存在
- 检查 require 语句的相对路径

#### 问题3: 语法错误
```
SyntaxError: Unexpected token
```
**解决方案：**
- 检查 JavaScript 语法
- 确保括号、引号匹配
- 检查函数定义和对象结构

#### 问题4: 页面加载慢
**解决方案：**
- 检查网络连接
- 查看控制台是否有错误
- 确认所有依赖文件都存在

### 5. 开发工作流

#### 日常开发
1. 启动微信开发者工具
2. 选择项目并编译
3. 在模拟器中测试功能
4. 查看控制台日志
5. 使用真机调试测试

#### 代码提交前
1. 运行兼容性测试
2. 检查控制台无错误
3. 测试核心功能
4. 检查性能指标

#### 发布准备
1. 切换到生产配置
2. 启用云开发（如需要）
3. 关闭调试模式
4. 运行完整测试

### 6. 调试技巧

#### 使用控制台
```javascript
// 调试日志（仅开发环境）
env.debugLog('调试信息', data);

// 错误日志
env.errorLog('错误信息', error);

// 警告日志
env.warnLog('警告信息', warning);
```

#### 性能监控
```javascript
// 记录性能指标
performanceMonitor.markPageLoadStart('pageName');
performanceMonitor.markPageLoadEnd('pageName');
```

#### 网络请求调试
- 在网络面板查看请求状态
- 检查请求参数和响应数据
- 注意请求超时和错误处理

### 7. 项目结构

```
healthy-diet-assistant/
├── pages/              # 页面文件
├── components/         # 组件文件
├── utils/             # 工具函数
├── config/            # 配置文件
├── monitoring/        # 监控系统
├── styles/            # 样式文件
├── images/            # 图片资源
├── app.js             # 应用入口
├── app.json           # 应用配置
├── app.wxss           # 全局样式
└── project.config.json # 项目配置
```

### 8. 开发规范

#### 代码风格
- 使用 2 空格缩进
- 使用单引号
- 函数和变量使用驼峰命名
- 常量使用大写下划线

#### 文件命名
- 页面文件：kebab-case（如 diet-record）
- 组件文件：PascalCase（如 FoodCard）
- 工具文件：camelCase（如 dataValidator）

#### 注释规范
```javascript
/**
 * 函数描述
 * @param {string} param1 参数1描述
 * @param {object} param2 参数2描述
 * @returns {boolean} 返回值描述
 */
function exampleFunction(param1, param2) {
  // 实现逻辑
}
```

### 9. 测试指南

#### 功能测试
- 测试所有页面跳转
- 测试表单输入和提交
- 测试数据加载和显示
- 测试错误处理

#### 兼容性测试
- 不同设备尺寸测试
- iOS/Android 平台测试
- 不同微信版本测试
- 网络环境测试

#### 性能测试
- 页面加载时间
- 内存使用情况
- 网络请求性能
- 用户交互响应

### 10. 获取帮助

- **微信官方文档**: https://developers.weixin.qq.com/miniprogram/dev/
- **开发者社区**: https://developers.weixin.qq.com/community/
- **项目 Issues**: 在项目仓库提交问题
- **团队沟通**: 联系开发团队

---

**开发愉快！** 🚀