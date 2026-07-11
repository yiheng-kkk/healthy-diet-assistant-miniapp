// 知识库路由
const express = require('express');
const router = express.Router();

// 获取知识分类
router.get('/categories', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Knowledge categories endpoint ready',
      data: []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 获取分类文章
router.get('/articles/:categoryId', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Knowledge articles endpoint ready',
      data: { categoryId: req.params.categoryId }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 获取文章详情
router.get('/article/:id', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Knowledge article detail endpoint ready',
      data: { articleId: req.params.id }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;