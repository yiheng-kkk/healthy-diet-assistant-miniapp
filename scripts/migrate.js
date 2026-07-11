// 数据库迁移脚本
const mongoose = require('mongoose');
const config = require('../config/environment');

// 迁移记录模型
const MigrationSchema = new mongoose.Schema({
  version: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  executedAt: { type: Date, default: Date.now }
});

const Migration = mongoose.model('Migration', MigrationSchema);

// 迁移定义
const migrations = [
  {
    version: '001',
    description: '初始化用户集合索引',
    up: async () => {
      const User = mongoose.model('User');
      await User.collection.createIndex({ openId: 1 }, { unique: true });
      await User.collection.createIndex({ 'profile.email': 1 }, { sparse: true });
      console.log('用户集合索引创建完成');
    }
  },
  {
    version: '002',
    description: '初始化食材集合索引',
    up: async () => {
      const Ingredient = mongoose.model('Ingredient');
      await Ingredient.collection.createIndex({ name: 'text', category: 'text' });
      await Ingredient.collection.createIndex({ category: 1 });
      console.log('食材集合索引创建完成');
    }
  },
  {
    version: '003',
    description: '初始化饮食记录集合索引',
    up: async () => {
      const DietRecord = mongoose.model('DietRecord');
      await DietRecord.collection.createIndex({ userId: 1, date: -1 });
      await DietRecord.collection.createIndex({ userId: 1, 'meals.type': 1 });
      console.log('饮食记录集合索引创建完成');
    }
  },
  {
    version: '004',
    description: '初始化推荐记录集合索引',
    up: async () => {
      const Recommendation = mongoose.model('Recommendation');
      await Recommendation.collection.createIndex({ userId: 1, date: -1 });
      await Recommendation.collection.createIndex({ userId: 1, createdAt: -1 });
      console.log('推荐记录集合索引创建完成');
    }
  },
  {
    version: '005',
    description: '初始化知识文章集合索引',
    up: async () => {
      const KnowledgeArticle = mongoose.model('KnowledgeArticle');
      await KnowledgeArticle.collection.createIndex({ title: 'text', content: 'text' });
      await KnowledgeArticle.collection.createIndex({ category: 1, isPublished: 1 });
      await KnowledgeArticle.collection.createIndex({ tags: 1 });
      console.log('知识文章集合索引创建完成');
    }
  }
];

// 执行迁移
async function runMigrations() {
  try {
    console.log('连接数据库...');
    await mongoose.connect(config.database.mongodb.uri, config.database.mongodb.options);
    console.log('数据库连接成功');

    // 获取已执行的迁移
    const executedMigrations = await Migration.find({}).sort({ version: 1 });
    const executedVersions = executedMigrations.map(m => m.version);

    console.log(`已执行的迁移: ${executedVersions.join(', ') || '无'}`);

    // 执行未执行的迁移
    for (const migration of migrations) {
      if (!executedVersions.includes(migration.version)) {
        console.log(`执行迁移 ${migration.version}: ${migration.description}`);
        
        try {
          await migration.up();
          
          // 记录迁移执行
          await Migration.create({
            version: migration.version,
            description: migration.description
          });
          
          console.log(`迁移 ${migration.version} 执行成功`);
        } catch (error) {
          console.error(`迁移 ${migration.version} 执行失败:`, error);
          throw error;
        }
      } else {
        console.log(`跳过已执行的迁移 ${migration.version}`);
      }
    }

    console.log('所有迁移执行完成');
  } catch (error) {
    console.error('迁移执行失败:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

// 回滚迁移
async function rollbackMigration(version) {
  try {
    console.log('连接数据库...');
    await mongoose.connect(config.database.mongodb.uri, config.database.mongodb.options);

    // 删除迁移记录
    await Migration.deleteOne({ version });
    console.log(`迁移 ${version} 回滚完成`);
  } catch (error) {
    console.error('迁移回滚失败:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

// 命令行参数处理
const command = process.argv[2];
const version = process.argv[3];

switch (command) {
  case 'up':
    runMigrations();
    break;
  case 'rollback':
    if (!version) {
      console.error('请指定要回滚的迁移版本');
      process.exit(1);
    }
    rollbackMigration(version);
    break;
  default:
    console.log('用法:');
    console.log('  node migrate.js up           # 执行所有未执行的迁移');
    console.log('  node migrate.js rollback 001 # 回滚指定版本的迁移');
    process.exit(1);
}