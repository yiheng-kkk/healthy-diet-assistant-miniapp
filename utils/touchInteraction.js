/**
 * 触摸交互增强工具
 * 提供更好的触摸体验，包括手势识别、触摸反馈等
 */

const deviceAdapter = require('./deviceAdapter.js');
const { hapticFeedback, getGestureConfig } = deviceAdapter;

class TouchInteraction {
  constructor() {
    this.gestureConfig = getGestureConfig();
    this.activeGestures = new Map();
    this.touchStartTime = 0;
    this.lastTapTime = 0;
    this.tapCount = 0;
  }

  /**
   * 初始化触摸事件处理器
   */
  initTouchHandlers(element, options = {}) {
    const defaultOptions = {
      enableSwipe: true,
      enableLongPress: true,
      enableDoubleTap: true,
      enablePinch: false,
      swipeThreshold: this.gestureConfig.swipeThreshold,
      longPressTime: this.gestureConfig.longPressTime,
      doubleTapInterval: this.gestureConfig.doubleTapInterval,
      hapticFeedback: true
    };

    const config = { ...defaultOptions, ...options };
    
    return {
      touchstart: (e) => this.handleTouchStart(e, config),
      touchmove: (e) => this.handleTouchMove(e, config),
      touchend: (e) => this.handleTouchEnd(e, config),
      touchcancel: (e) => this.handleTouchCancel(e, config)
    };
  }

  /**
   * 处理触摸开始
   */
  handleTouchStart(e, config) {
    const touch = e.touches[0];
    const touchId = touch.identifier || 0;
    
    this.touchStartTime = Date.now();
    
    // 记录触摸信息
    this.activeGestures.set(touchId, {
      startX: touch.clientX,
      startY: touch.clientY,
      currentX: touch.clientX,
      currentY: touch.clientY,
      startTime: this.touchStartTime,
      moved: false,
      longPressTimer: null
    });

    // 设置长按定时器
    if (config.enableLongPress) {
      const longPressTimer = setTimeout(() => {
        this.handleLongPress(e, config);
      }, config.longPressTime);
      
      this.activeGestures.get(touchId).longPressTimer = longPressTimer;
    }

    // 触摸开始反馈
    if (config.hapticFeedback) {
      this.provideTouchFeedback('start');
    }
  }

  /**
   * 处理触摸移动
   */
  handleTouchMove(e, config) {
    const touch = e.touches[0];
    const touchId = touch.identifier || 0;
    const gestureData = this.activeGestures.get(touchId);
    
    if (!gestureData) return;

    // 更新位置
    gestureData.currentX = touch.clientX;
    gestureData.currentY = touch.clientY;
    
    // 计算移动距离
    const deltaX = gestureData.currentX - gestureData.startX;
    const deltaY = gestureData.currentY - gestureData.startY;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    
    // 如果移动距离超过阈值，取消长按
    if (distance > 10 && gestureData.longPressTimer) {
      clearTimeout(gestureData.longPressTimer);
      gestureData.longPressTimer = null;
      gestureData.moved = true;
    }

    // 处理滑动
    if (config.enableSwipe && gestureData.moved) {
      this.handleSwipe(e, gestureData, config);
    }
  }

  /**
   * 处理触摸结束
   */
  handleTouchEnd(e, config) {
    const touch = e.changedTouches[0];
    const touchId = touch.identifier || 0;
    const gestureData = this.activeGestures.get(touchId);
    
    if (!gestureData) return;

    // 清除长按定时器
    if (gestureData.longPressTimer) {
      clearTimeout(gestureData.longPressTimer);
    }

    const touchDuration = Date.now() - gestureData.startTime;
    const deltaX = gestureData.currentX - gestureData.startX;
    const deltaY = gestureData.currentY - gestureData.startY;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    // 处理点击
    if (!gestureData.moved && distance < 10 && touchDuration < 500) {
      this.handleTap(e, config);
    }

    // 处理滑动结束
    if (config.enableSwipe && gestureData.moved && distance > config.swipeThreshold) {
      this.handleSwipeEnd(e, gestureData, config);
    }

    // 清理手势数据
    this.activeGestures.delete(touchId);

    // 触摸结束反馈
    if (config.hapticFeedback) {
      this.provideTouchFeedback('end');
    }
  }

  /**
   * 处理触摸取消
   */
  handleTouchCancel(e, config) {
    // 清理所有活动手势
    this.activeGestures.forEach((gestureData) => {
      if (gestureData.longPressTimer) {
        clearTimeout(gestureData.longPressTimer);
      }
    });
    
    this.activeGestures.clear();
  }

  /**
   * 处理点击
   */
  handleTap(e, config) {
    const currentTime = Date.now();
    
    // 检查双击
    if (config.enableDoubleTap) {
      if (currentTime - this.lastTapTime < config.doubleTapInterval) {
        this.tapCount++;
        if (this.tapCount === 2) {
          this.handleDoubleTap(e, config);
          this.tapCount = 0;
          return;
        }
      } else {
        this.tapCount = 1;
      }
      
      this.lastTapTime = currentTime;
      
      // 延迟执行单击，等待可能的双击
      setTimeout(() => {
        if (this.tapCount === 1) {
          this.handleSingleTap(e, config);
          this.tapCount = 0;
        }
      }, config.doubleTapInterval);
    } else {
      this.handleSingleTap(e, config);
    }
  }

  /**
   * 处理单击
   */
  handleSingleTap(e, config) {
    if (config.onTap) {
      config.onTap(e);
    }
    
    if (config.hapticFeedback) {
      hapticFeedback('light');
    }
  }

  /**
   * 处理双击
   */
  handleDoubleTap(e, config) {
    if (config.onDoubleTap) {
      config.onDoubleTap(e);
    }
    
    if (config.hapticFeedback) {
      hapticFeedback('medium');
    }
  }

  /**
   * 处理长按
   */
  handleLongPress(e, config) {
    if (config.onLongPress) {
      config.onLongPress(e);
    }
    
    if (config.hapticFeedback) {
      hapticFeedback('heavy');
    }
  }

  /**
   * 处理滑动
   */
  handleSwipe(e, gestureData, config) {
    const deltaX = gestureData.currentX - gestureData.startX;
    const deltaY = gestureData.currentY - gestureData.startY;
    
    if (config.onSwipe) {
      config.onSwipe(e, {
        deltaX,
        deltaY,
        direction: this.getSwipeDirection(deltaX, deltaY)
      });
    }
  }

  /**
   * 处理滑动结束
   */
  handleSwipeEnd(e, gestureData, config) {
    const deltaX = gestureData.currentX - gestureData.startX;
    const deltaY = gestureData.currentY - gestureData.startY;
    const direction = this.getSwipeDirection(deltaX, deltaY);
    
    if (config.onSwipeEnd) {
      config.onSwipeEnd(e, {
        deltaX,
        deltaY,
        direction,
        distance: Math.sqrt(deltaX * deltaX + deltaY * deltaY)
      });
    }
    
    if (config.hapticFeedback) {
      hapticFeedback('light');
    }
  }

  /**
   * 获取滑动方向
   */
  getSwipeDirection(deltaX, deltaY) {
    const absDeltaX = Math.abs(deltaX);
    const absDeltaY = Math.abs(deltaY);
    
    if (absDeltaX > absDeltaY) {
      return deltaX > 0 ? 'right' : 'left';
    } else {
      return deltaY > 0 ? 'down' : 'up';
    }
  }

  /**
   * 提供触摸反馈
   */
  provideTouchFeedback(type) {
    // 视觉反馈通过CSS处理
    // 这里可以添加其他类型的反馈
  }

  /**
   * 创建滑动容器
   */
  createSwipeContainer(options = {}) {
    const defaultOptions = {
      direction: 'horizontal', // horizontal, vertical, both
      threshold: 50,
      resistance: 0.3,
      snapToGrid: false,
      gridSize: 100,
      bounceBack: true,
      momentum: true
    };

    const config = { ...defaultOptions, ...options };
    
    return {
      data: {
        translateX: 0,
        translateY: 0,
        isAnimating: false
      },
      
      methods: {
        onTouchStart: function(e) {
          this.setData({
            isAnimating: false
          });
        },
        
        onTouchMove: function(e) {
          const touch = e.touches[0];
          // 实现滑动逻辑
        },
        
        onTouchEnd: function(e) {
          // 实现滑动结束逻辑
          if (config.snapToGrid) {
            this.snapToGrid();
          }
          
          if (config.bounceBack) {
            this.bounceBack();
          }
        },
        
        snapToGrid: function() {
          // 网格对齐逻辑
        },
        
        bounceBack: function() {
          // 回弹逻辑
        }
      }
    };
  }

  /**
   * 创建可拖拽元素
   */
  createDraggable(options = {}) {
    const defaultOptions = {
      axis: 'both', // x, y, both
      containment: null, // 限制拖拽范围
      snap: false,
      snapTolerance: 20,
      revert: false,
      revertDuration: 300
    };

    const config = { ...defaultOptions, ...options };
    
    return {
      data: {
        isDragging: false,
        startX: 0,
        startY: 0,
        currentX: 0,
        currentY: 0
      },
      
      methods: {
        startDrag: function(e) {
          const touch = e.touches[0];
          this.setData({
            isDragging: true,
            startX: touch.clientX,
            startY: touch.clientY
          });
          
          if (config.onDragStart) {
            config.onDragStart(e);
          }
        },
        
        onDrag: function(e) {
          if (!this.data.isDragging) return;
          
          const touch = e.touches[0];
          let deltaX = touch.clientX - this.data.startX;
          let deltaY = touch.clientY - this.data.startY;
          
          // 应用轴限制
          if (config.axis === 'x') deltaY = 0;
          if (config.axis === 'y') deltaX = 0;
          
          // 应用边界限制
          if (config.containment) {
            // 实现边界检查
          }
          
          this.setData({
            currentX: deltaX,
            currentY: deltaY
          });
          
          if (config.onDrag) {
            config.onDrag(e, { deltaX, deltaY });
          }
        },
        
        endDrag: function(e) {
          this.setData({
            isDragging: false
          });
          
          if (config.revert) {
            this.revertPosition();
          }
          
          if (config.onDragEnd) {
            config.onDragEnd(e);
          }
        },
        
        revertPosition: function() {
          // 实现位置回复动画
          this.setData({
            currentX: 0,
            currentY: 0
          });
        }
      }
    };
  }

  /**
   * 创建下拉刷新组件
   */
  createPullToRefresh(options = {}) {
    const defaultOptions = {
      threshold: 80,
      maxDistance: 120,
      refreshText: '下拉刷新',
      releaseText: '释放刷新',
      loadingText: '刷新中...',
      completeText: '刷新完成'
    };

    const config = { ...defaultOptions, ...options };
    
    return {
      data: {
        pullDistance: 0,
        isPulling: false,
        isRefreshing: false,
        refreshStatus: 'pull' // pull, release, loading, complete
      },
      
      methods: {
        onPullStart: function(e) {
          this.setData({
            isPulling: true
          });
        },
        
        onPull: function(e) {
          if (!this.data.isPulling) return;
          
          const distance = Math.min(e.detail.distance, config.maxDistance);
          const status = distance >= config.threshold ? 'release' : 'pull';
          
          this.setData({
            pullDistance: distance,
            refreshStatus: status
          });
        },
        
        onPullEnd: function(e) {
          this.setData({
            isPulling: false
          });
          
          if (this.data.refreshStatus === 'release') {
            this.startRefresh();
          } else {
            this.resetPull();
          }
        },
        
        startRefresh: function() {
          this.setData({
            isRefreshing: true,
            refreshStatus: 'loading'
          });
          
          if (config.onRefresh) {
            config.onRefresh(() => {
              this.completeRefresh();
            });
          }
        },
        
        completeRefresh: function() {
          this.setData({
            refreshStatus: 'complete'
          });
          
          setTimeout(() => {
            this.resetPull();
          }, 500);
        },
        
        resetPull: function() {
          this.setData({
            pullDistance: 0,
            isRefreshing: false,
            refreshStatus: 'pull'
          });
        }
      }
    };
  }
}

// 创建全局实例
const touchInteraction = new TouchInteraction();

// 导出工具函数
const initTouchHandlers = (element, options) => 
  touchInteraction.initTouchHandlers(element, options);

const createSwipeContainer = (options) => 
  touchInteraction.createSwipeContainer(options);

const createDraggable = (options) => 
  touchInteraction.createDraggable(options);

const createPullToRefresh = (options) => 
  touchInteraction.createPullToRefresh(options);

module.exports = {
  touchInteraction,
  initTouchHandlers,
  createSwipeContainer,
  createDraggable,
  createPullToRefresh
};