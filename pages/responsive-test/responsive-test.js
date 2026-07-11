// pages/responsive-test/responsive-test.js
const { createResponsivePage } = require('../../utils/responsiveMixin.simple.js');
const platformCompatibility = require('../../utils/platformCompatibility.js');

const pageConfig = {
  data: {
    testResults: null,
    loading: false,
    showDetails: false
  },

  onLoad() {
    this.runTests();
  },

  methods: {
    /**
     * 运行响应式和兼容性测试
     */
    async runTests() {
      this.setData({ loading: true });
      
      try {
        const results = await platformCompatibility.runCompatibilityTests();
        this.setData({
          testResults: results,
          loading: false
        });
        
        this.showResponsiveToast({
          title: '测试完成',
          icon: 'success'
        });
      } catch (error) {
        console.error('测试失败:', error);
        this.setData({ loading: false });
        
        this.showResponsiveToast({
          title: '测试失败',
          icon: 'error'
        });
      }
    },

    /**
     * 切换详情显示
     */
    toggleDetails() {
      this.setData({
        showDetails: !this.data.showDetails
      });
      
      this.performHapticFeedback('light');
    },

    /**
     * 导出测试报告
     */
    exportReport() {
      const success = platformCompatibility.exportTestReport();
      
      this.showResponsiveToast({
        title: success ? '报告已保存' : '保存失败',
        icon: success ? 'success' : 'error'
      });
      
      this.performHapticFeedback(success ? 'medium' : 'heavy');
    },

    /**
     * 测试触觉反馈
     */
    testHapticFeedback(e) {
      const { type } = e.currentTarget.dataset;
      this.performHapticFeedback(type);
      
      this.showResponsiveToast({
        title: `${type} 触觉反馈`,
        icon: 'none',
        duration: 1000
      });
    },

    /**
     * 测试响应式模态框
     */
    testResponsiveModal() {
      this.showResponsiveModal({
        title: '响应式模态框测试',
        content: '这是一个根据设备尺寸自动调整的模态框',
        onConfirm: () => {
          this.showResponsiveToast({
            title: '确认操作',
            icon: 'success'
          });
        }
      });
    },

    /**
     * 测试网格布局
     */
    testGridLayout() {
      const gridConfig = this.createResponsiveGrid({
        xs: 1,
        sm: 2,
        md: 3,
        lg: 4
      });
      
      console.log('当前网格配置:', gridConfig);
      
      this.showResponsiveToast({
        title: `${gridConfig.columns}列布局`,
        icon: 'none'
      });
    },

    /**
     * 重新运行测试
     */
    rerunTests() {
      this.runTests();
    }
  }
};

Page(createResponsivePage(pageConfig));