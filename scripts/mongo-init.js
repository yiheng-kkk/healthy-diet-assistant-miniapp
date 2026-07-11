// MongoDB 初始化脚本
// 此脚本在 Docker 容器启动时自动执行

// 创建应用数据库
db = db.getSiblingDB('healthy-diet-prod');

// 创建应用用户
db.createUser({
  user: 'app_user',
  pwd: 'secure_password_here',
  roles: [
    {
      role: 'readWrite',
      db: 'healthy-diet-prod'
    }
  ]
});

// 创建基础集合
db.createCollection('users');
db.createCollection('ingredients');
db.createCollection('dietrecords');
db.createCollection('recommendations');
db.createCollection('knowledgearticles');
db.createCollection('migrations');

// 创建索引
// 用户集合索引
db.users.createIndex({ "openId": 1 }, { unique: true });
db.users.createIndex({ "profile.email": 1 }, { sparse: true });

// 食材集合索引
db.ingredients.createIndex({ "name": "text", "category": "text" });
db.ingredients.createIndex({ "category": 1 });

// 饮食记录集合索引
db.dietrecords.createIndex({ "userId": 1, "date": -1 });
db.dietrecords.createIndex({ "userId": 1, "meals.type": 1 });

// 推荐记录集合索引
db.recommendations.createIndex({ "userId": 1, "date": -1 });
db.recommendations.createIndex({ "userId": 1, "createdAt": -1 });

// 知识文章集合索引
db.knowledgearticles.createIndex({ "title": "text", "content": "text" });
db.knowledgearticles.createIndex({ "category": 1, "isPublished": 1 });
db.knowledgearticles.createIndex({ "tags": 1 });

// 插入初始数据
// 插入基础食材分类
db.ingredients.insertMany([
  {
    name: "苹果",
    category: "水果",
    nutrition: {
      calories: 52,
      protein: 0.3,
      fat: 0.2,
      carbohydrates: 14,
      fiber: 2.4,
      vitamins: { vitaminC: 4.6 },
      minerals: { potassium: 107 }
    },
    healthBenefits: ["富含维生素C", "有助于消化", "低热量"],
    consumptionAdvice: "建议每天1-2个，饭前食用效果更佳",
    seasonality: ["9", "10", "11", "12"],
    imageUrl: "/images/apple.jpg",
    createdAt: new Date()
  },
  {
    name: "鸡胸肉",
    category: "肉类",
    nutrition: {
      calories: 165,
      protein: 31,
      fat: 3.6,
      carbohydrates: 0,
      fiber: 0,
      vitamins: { vitaminB6: 0.5 },
      minerals: { phosphorus: 196 }
    },
    healthBenefits: ["高蛋白质", "低脂肪", "有助于肌肉生长"],
    consumptionAdvice: "建议水煮或烤制，避免油炸",
    seasonality: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"],
    imageUrl: "/images/chicken-breast.jpg",
    createdAt: new Date()
  }
]);

// 插入知识文章分类
db.knowledgearticles.insertMany([
  {
    title: "健康饮食的基本原则",
    category: "基础知识",
    content: "健康饮食应该遵循营养均衡、适量摄入、多样化的原则...",
    contentType: "text",
    tags: ["健康饮食", "营养均衡", "基础知识"],
    author: "营养专家",
    difficulty: "初级",
    readingTime: 5,
    mediaUrls: ["/images/healthy-diet-basics.jpg"],
    likes: 0,
    views: 0,
    isPublished: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    title: "如何制定个人饮食计划",
    category: "实用指南",
    content: "制定个人饮食计划需要考虑个人的健康状况、活动水平、饮食偏好等因素...",
    contentType: "text",
    tags: ["饮食计划", "个性化", "实用指南"],
    author: "营养师",
    difficulty: "中级",
    readingTime: 8,
    mediaUrls: ["/images/diet-planning.jpg"],
    likes: 0,
    views: 0,
    isPublished: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print('MongoDB 初始化完成');
print('数据库: healthy-diet-prod');
print('用户: app_user');
print('集合和索引创建完成');
print('初始数据插入完成');