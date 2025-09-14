// test.ts - 测试页面
Page({
  data: {
    testMessage: '语法修复测试页面',
    testStatus: 'disconnected',
    showLoading: false
  },

  onLoad() {
    console.log('测试页面加载成功');
    this.testSyntax();
  },

  testSyntax() {
    // 测试修复后的语法
    const testObj = {
      name: 'test',
      value: null
    };

    // 使用传统语法替代可选链
    const result = testObj.value ? testObj.value.toString() : '默认值';
    console.log('语法测试结果:', result);

    // 测试组件
    this.setData({
      testMessage: '语法修复成功！',
      testStatus: 'connected'
    });
  },

  toggleLoading() {
    this.setData({
      showLoading: !this.data.showLoading
    });
  },

  changeStatus() {
    const statuses = ['connected', 'connecting', 'disconnected', 'error'];
    const currentIndex = statuses.indexOf(this.data.testStatus);
    const nextIndex = (currentIndex + 1) % statuses.length;
    
    this.setData({
      testStatus: statuses[nextIndex]
    });
  }
});
