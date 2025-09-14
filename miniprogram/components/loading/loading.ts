// loading.ts - 加载组件
Component({
  options: {
    multipleSlots: true
  },

  properties: {
    show: {
      type: Boolean,
      value: false
    },
    text: {
      type: String,
      value: '加载中...'
    },
    type: {
      type: String,
      value: 'spinner' // spinner, dots, pulse
    },
    size: {
      type: String,
      value: 'medium' // small, medium, large
    },
    color: {
      type: String,
      value: '#007aff'
    },
    overlay: {
      type: Boolean,
      value: true
    },
    maskClickable: {
      type: Boolean,
      value: false
    }
  },

  data: {
    animationClass: ''
  },

  lifetimes: {
    attached() {
      this.updateAnimation();
    }
  },

  observers: {
    'type': function(newType) {
      this.updateAnimation();
    }
  },

  methods: {
    updateAnimation() {
      const type = this.data.type;
      let animationClass = '';
      
      switch (type) {
        case 'spinner':
          animationClass = 'loading-spinner';
          break;
        case 'dots':
          animationClass = 'loading-dots';
          break;
        case 'pulse':
          animationClass = 'loading-pulse';
          break;
        default:
          animationClass = 'loading-spinner';
      }
      
      this.setData({ animationClass });
    },

    onMaskTap() {
      if (this.data.maskClickable) {
        this.triggerEvent('maskclick');
      }
    }
  }
});
