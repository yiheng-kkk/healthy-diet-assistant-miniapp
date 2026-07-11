#!/usr/bin/env node
// 主题色更新脚本

const fs = require('fs');
const path = require('path');

// 颜色映射表
const colorMap = {
  '#1677FF': '#1677FF',  // 主绿色 -> 主蓝色
  '#1677FF': '#1677FF',  // 小写主绿色 -> 主蓝色
  '#4096FF': '#4096FF',  // 浅绿色 -> 浅蓝色
  '#4096FF': '#4096FF',  // 小写浅绿色 -> 浅蓝色
  '#0958D9': '#0958D9',  // 深绿色 -> 深蓝色
  '#52C41A': '#52C41A',  // 中绿色 -> 成功绿色
  '#73D13D': '#73D13D',  // 很浅绿色 -> 浅成功绿色
};

// 需要更新的文件扩展名
const fileExtensions = ['.wxss', '.js', '.json', '.wxml'];

// 递归遍历目录
function walkDir(dir, callback) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      // 跳过某些目录
      if (!['node_modules', '.git', 'tests', 'logs'].includes(file)) {
        walkDir(filePath, callback);
      }
    } else {
      const ext = path.extname(file);
      if (fileExtensions.includes(ext)) {
        callback(filePath);
      }
    }
  });
}

// 更新文件中的颜色
function updateColorsInFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let updated = false;
    
    // 替换所有颜色
    Object.keys(colorMap).forEach(oldColor => {
      const newColor = colorMap[oldColor];
      const regex = new RegExp(oldColor, 'g');
      if (content.includes(oldColor)) {
        content = content.replace(regex, newColor);
        updated = true;
      }
    });
    
    // 如果有更新，写回文件
    if (updated) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`Updated: ${filePath}`);
    }
  } catch (error) {
    console.error(`Error updating ${filePath}:`, error.message);
  }
}

// 主函数
function main() {
  console.log('开始更新主题色...');
  
  const projectRoot = process.cwd();
  walkDir(projectRoot, updateColorsInFile);
  
  console.log('主题色更新完成！');
}

// 运行脚本
if (require.main === module) {
  main();
}

module.exports = { updateColorsInFile, colorMap };