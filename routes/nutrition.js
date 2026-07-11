// 营养查询路由
const express = require('express');
const router = express.Router();

// 搜索食材
router.get('/search', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Nutrition search endpoint ready',
      data: { query: req.query.q }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 获取食材详情
router.get('/ingredient/:id', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Ingredient detail endpoint ready',
      data: { ingredientId: req.params.id }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 获取食用建议
router.get('/suggestions/:id', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Nutrition suggestions endpoint ready',
      data: { ingredientId: req.params.id }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;