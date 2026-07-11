// 代码分析工具 - 检测可能导致语法错误的模式

const codeAnalyzer = {
  // 分析文件内容
  analyzeCode: function(content, filename) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach(function(line, index) {
      const lineNumber = index + 1;
      
      // 检查可能的问题模式
      
      // 1. 检查不匹配的引号
      const singleQuotes = (line.match(/'/g) || []).length;
      const doubleQuotes = (line.match(/"/g) || []).length;
      const backticks = (line.match(/`/g) || []).length;
      
      if (singleQuotes % 2 !== 0) {
        issues.push({
          type: 'quote_mismatch',
          line: lineNumber,
          message: '单引号不匹配',
          content: line.trim()
        });
      }
      
      if (doubleQuotes % 2 !== 0) {
        issues.push({
          type: 'quote_mismatch',
          line: lineNumber,
          message: '双引号不匹配',
          content: line.trim()
        });
      }
      
      if (backticks % 2 !== 0) {
        issues.push({
          type: 'quote_mismatch',
          line: lineNumber,
          message: '反引号不匹配',
          content: line.trim()
        });
      }
      
      // 2. 检查可能的对象字面量问题
      if (line.includes(':') && line.includes('{')) {
        // 检查是否有可能的语法问题
        const colonIndex = line.indexOf(':');
        const braceIndex = line.indexOf('{');
        
        if (colonIndex > braceIndex) {
          // 冒号在大括号后面，可能有问题
          const beforeColon = line.substring(0, colonIndex).trim();
          const afterColon = line.substring(colonIndex + 1).trim();
          
          if (!beforeColon.match(/^\w+$/) && !beforeColon.endsWith('"') && !beforeColon.endsWith("'")) {
            issues.push({
              type: 'object_syntax',
              line: lineNumber,
              message: '可能的对象字面量语法问题',
              content: line.trim()
            });
          }
        }
      }
      
      // 3. 检查特殊字符
      const specialChars = line.match(/[^\x00-\x7F]/g);
      if (specialChars) {
        issues.push({
          type: 'special_chars',
          line: lineNumber,
          message: '包含非ASCII字符: ' + specialChars.join(', '),
          content: line.trim()
        });
      }
      
      // 4. 检查可能的模板字符串问题
      if (line.includes('${') && !line.includes('`')) {
        issues.push({
          type: 'template_string',
          line: lineNumber,
          message: '模板字符串语法可能有问题',
          content: line.trim()
        });
      }
    });
    
    return {
      filename: filename,
      totalLines: lines.length,
      issues: issues,
      summary: this.generateSummary(issues)
    };
  },
  
  // 生成分析摘要
  generateSummary: function(issues) {
    const summary = {
      total: issues.length,
      byType: {}
    };
    
    issues.forEach(function(issue) {
      summary.byType[issue.type] = (summary.byType[issue.type] || 0) + 1;
    });
    
    return summary;
  },
  
  // 分析多个文件
  analyzeFiles: function(files) {
    const results = [];
    
    files.forEach(function(file) {
      if (file.content) {
        const analysis = codeAnalyzer.analyzeCode(file.content, file.name);
        results.push(analysis);
      }
    });
    
    return {
      files: results,
      overallSummary: this.generateOverallSummary(results)
    };
  },
  
  // 生成总体摘要
  generateOverallSummary: function(results) {
    const summary = {
      totalFiles: results.length,
      totalIssues: 0,
      byType: {}
    };
    
    results.forEach(function(result) {
      summary.totalIssues += result.issues.length;
      
      Object.keys(result.summary.byType).forEach(function(type) {
        summary.byType[type] = (summary.byType[type] || 0) + result.summary.byType[type];
      });
    });
    
    return summary;
  }
};

module.exports = codeAnalyzer;