#!/usr/bin/env node
// 页面完整性检查脚本

const fs = require('fs');
const path = require('path');

// 从app.json读取页面列表
function getPageList() {
  try {
    const appJsonPath = path.join(process.cwd(), 'app.json');
    const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
    return appJson.pages || [];
  } catch (error) {
    console.error('读取app.json失败:', error.message);
    return [];
  }
}

// 检查页面文件是否存在
function checkPageFiles(pagePath) {
  const basePath = path.join(process.cwd(), pagePath);
  const extensions = ['.js', '.wxml', '.wxss', '.json'];
  const results = {
    path: pagePath,
    files: {},
    complete: true
  };
  
  extensions.forEach(ext => {
    const filePath = basePath + ext;
    const exists = fs.existsSync(filePath);
    results.files[ext] = exists;
    if (!exists) {
      results.complete = false;
    }
  });
  
  return results;
}

// 检查页面内容是否有基本结构
function checkPageContent(pagePath) {
  const issues = [];
  
  try {
    // 检查JS文件
    const jsPath = path.join(process.cwd(), pagePath + '.js');
    if (fs.existsSync(jsPath)) {
      const jsContent = fs.readFileSync(jsPath, 'utf8');
      if (!jsContent.includes('Page(')) {
        issues.push('JS文件缺少Page()调用');
      }
    }
    
    // 检查WXML文件
    const wxmlPath = path.join(process.cwd(), pagePath + '.wxml');
    if (fs.existsSync(wxmlPath)) {
      const wxmlContent = fs.readFileSync(wxmlPath, 'utf8');
      if (wxmlContent.trim().length === 0) {
        issues.push('WXML文件为空');
      }
    }
    
    // 检查JSON文件
    const jsonPath = path.join(process.cwd(), pagePath + '.json');
    if (fs.existsSync(jsonPath)) {
      try {
        const jsonContent = fs.readFileSync(jsonPath, 'utf8');
        JSON.parse(jsonContent);
      } catch (error) {
        issues.push('JSON文件格式错误');
      }
    }
  } catch (error) {
    issues.push(`检查内容时出错: ${error.message}`);
  }
  
  return issues;
}

// 主检查函数
function checkAllPages() {
  console.log('开始检查页面完整性...\n');
  
  const pages = getPageList();
  const results = [];
  let totalIssues = 0;
  
  pages.forEach(pagePath => {
    const fileCheck = checkPageFiles(pagePath);
    const contentIssues = checkPageContent(pagePath);
    
    results.push({
      ...fileCheck,
      contentIssues
    });
    
    // 输出结果
    console.log(`📄 ${pagePath}`);
    
    // 检查文件存在性
    Object.keys(fileCheck.files).forEach(ext => {
      const exists = fileCheck.files[ext];
      console.log(`  ${exists ? '✅' : '❌'} ${ext} 文件`);
      if (!exists) totalIssues++;
    });
    
    // 检查内容问题
    if (contentIssues.length > 0) {
      contentIssues.forEach(issue => {
        console.log(`  ⚠️  ${issue}`);
        totalIssues++;
      });
    }
    
    console.log('');
  });
  
  // 总结
  console.log('='.repeat(50));
  console.log(`检查完成！`);
  console.log(`总页面数: ${pages.length}`);
  console.log(`发现问题: ${totalIssues}`);
  
  if (totalIssues === 0) {
    console.log('🎉 所有页面都完整！');
  } else {
    console.log('⚠️  请修复上述问题');
  }
  
  return results;
}

// 运行检查
if (require.main === module) {
  checkAllPages();
}

module.exports = { checkAllPages, checkPageFiles, checkPageContent };