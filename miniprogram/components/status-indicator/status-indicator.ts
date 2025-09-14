// status-indicator.ts - 状态指示器组件
Component({
  properties: {
    status: {
      type: String,
      value: 'disconnected' // connected, connecting, disconnected, error
    },
    text: {
      type: String,
      value: ''
    },
    showIcon: {
      type: Boolean,
      value: true
    },
    showText: {
      type: Boolean,
      value: true
    },
    size: {
      type: String,
      value: 'medium' // small, medium, large
    },
    animated: {
      type: Boolean,
      value: true
    }
  },

  data: {
    statusConfig: {
      connected: {
        icon: '🟢',
        color: '#34c759',
        text: '已连接',
        bgColor: '#e8f5e8'
      },
      connecting: {
        icon: '🟡',
        color: '#ff9500',
        text: '连接中',
        bgColor: '#fff3e0'
      },
      disconnected: {
        icon: '🔴',
        color: '#ff3b30',
        text: '未连接',
        bgColor: '#ffebee'
      },
      error: {
        icon: '❌',
        color: '#ff3b30',
        text: '连接错误',
        bgColor: '#ffebee'
      }
    }
  },

  data: {
    statusConfig: {
      connected: {
        icon: '🟢',
        color: '#34c759',
        text: '已连接',
        bgColor: '#e8f5e8'
      },
      connecting: {
        icon: '🟡',
        color: '#ff9500',
        text: '连接中',
        bgColor: '#fff3e0'
      },
      disconnected: {
        icon: '🔴',
        color: '#ff3b30',
        text: '未连接',
        bgColor: '#ffebee'
      },
      error: {
        icon: '❌',
        color: '#ff3b30',
        text: '连接错误',
        bgColor: '#ffebee'
      }
    }
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', {
        status: this.data.status
      });
    }
  }
});
