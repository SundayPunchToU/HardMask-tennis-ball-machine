// device.ts - 设备管理页面
import { bluetoothManager, BluetoothDevice } from '../../utils/bluetooth-manager';
import { StorageManager, DeviceInfo } from '../../utils/storage-manager';

interface DevicePageData {
  isScanning: boolean;
  isConnecting: boolean;
  connectedDeviceId: string;
  discoveredDevices: BluetoothDevice[];
  deviceHistory: DeviceInfo[];
  showHistory: boolean;
  bluetoothEnabled: boolean;
  permissionGranted: boolean;
}

Component({
  data: {
    isScanning: false,
    isConnecting: false,
    connectedDeviceId: '',
    discoveredDevices: [],
    deviceHistory: [],
    showHistory: true,
    bluetoothEnabled: false,
    permissionGranted: false
  } as DevicePageData,

  lifetimes: {
    attached() {
      this.initializePage();
    },

    detached() {
      this.cleanup();
    }
  },

  methods: {
    /**
     * 初始化页面
     */
    async initializePage() {
      console.log('设备管理页面初始化');
      
      // 加载设备历史
      this.loadDeviceHistory();
      
      // 检查蓝牙权限
      await this.checkBluetoothPermission();
      
      // 设置蓝牙管理器回调
      this.setupBluetoothCallbacks();
      
      // 初始化蓝牙适配器
      await this.initializeBluetooth();
    },

    /**
     * 检查蓝牙权限
     */
    async checkBluetoothPermission(): Promise<void> {
      try {
        const result = await this.getSetting();
        const bluetoothAuth = result.authSetting['scope.bluetooth'];
        
        if (bluetoothAuth === undefined) {
          // 未授权，需要请求权限
          await this.requestBluetoothPermission();
        } else if (bluetoothAuth === false) {
          // 已拒绝权限
          this.setData({ permissionGranted: false });
          this.showPermissionGuide();
        } else {
          // 已授权
          this.setData({ permissionGranted: true });
        }
      } catch (error) {
        console.error('检查蓝牙权限失败:', error);
        this.setData({ permissionGranted: false });
      }
    },

    /**
     * 获取设置信息
     */
    getSetting(): Promise<any> {
      return new Promise((resolve, reject) => {
        wx.getSetting({
          success: resolve,
          fail: reject
        });
      });
    },

    /**
     * 请求蓝牙权限
     */
    async requestBluetoothPermission(): Promise<void> {
      try {
        await this.authorize('scope.bluetooth');
        this.setData({ permissionGranted: true });
      } catch (error) {
        console.error('蓝牙权限请求失败:', error);
        this.setData({ permissionGranted: false });
        this.showPermissionGuide();
      }
    },

    /**
     * 授权
     */
    authorize(scope: string): Promise<void> {
      return new Promise((resolve, reject) => {
        wx.authorize({
          scope,
          success: resolve,
          fail: reject
        });
      });
    },

    /**
     * 显示权限引导
     */
    showPermissionGuide() {
      wx.showModal({
        title: '需要蓝牙权限',
        content: '网球发球机控制需要使用蓝牙功能，请在设置中开启蓝牙权限',
        confirmText: '去设置',
        cancelText: '取消',
        success: (result) => {
          if (result.confirm) {
            wx.openSetting({
              success: (settingResult) => {
                if (settingResult.authSetting['scope.bluetooth']) {
                  this.setData({ permissionGranted: true });
                  this.initializeBluetooth();
                }
              }
            });
          }
        }
      });
    },

    /**
     * 设置蓝牙管理器回调
     */
    setupBluetoothCallbacks() {
      bluetoothManager.setOnDeviceFound((device: BluetoothDevice) => {
        this.onDeviceFound(device);
      });

      bluetoothManager.setOnConnectionStateChange((connected: boolean, deviceId?: string) => {
        this.onConnectionStateChange(connected, deviceId);
      });

      bluetoothManager.setOnError((error: string) => {
        this.onBluetoothError(error);
      });
    },

    /**
     * 初始化蓝牙
     */
    async initializeBluetooth() {
      if (!this.data.permissionGranted) {
        return;
      }

      try {
        const success = await bluetoothManager.initialize();
        this.setData({ 
          bluetoothEnabled: success,
          connectedDeviceId: bluetoothManager.getConnectedDeviceId()
        });
        
        if (success) {
          console.log('蓝牙初始化成功');
        } else {
          this.showBluetoothError('蓝牙初始化失败，请检查设备蓝牙是否开启');
        }
      } catch (error) {
        console.error('蓝牙初始化失败:', error);
        this.setData({ bluetoothEnabled: false });
      }
    },

    /**
     * 加载设备历史
     */
    loadDeviceHistory() {
      const history = StorageManager.getDeviceHistory();
      this.setData({ deviceHistory: history });
    },

    /**
     * 开始扫描设备
     */
    async startScan() {
      if (!this.data.bluetoothEnabled) {
        this.showBluetoothError('蓝牙未启用');
        return;
      }

      if (this.data.isScanning) {
        return;
      }

      this.setData({ 
        isScanning: true,
        discoveredDevices: []
      });

      try {
        const success = await bluetoothManager.startScan();
        if (!success) {
          this.setData({ isScanning: false });
          this.showBluetoothError('开始扫描失败');
        }
      } catch (error) {
        console.error('开始扫描失败:', error);
        this.setData({ isScanning: false });
        this.showBluetoothError('开始扫描失败');
      }
    },

    /**
     * 停止扫描设备
     */
    async stopScan() {
      if (!this.data.isScanning) {
        return;
      }

      try {
        await bluetoothManager.stopScan();
        this.setData({ isScanning: false });
      } catch (error) {
        console.error('停止扫描失败:', error);
      }
    },

    /**
     * 设备发现回调
     */
    onDeviceFound(device: BluetoothDevice) {
      const devices = this.data.discoveredDevices;
      const existingIndex = devices.findIndex(d => d.deviceId === device.deviceId);
      
      if (existingIndex >= 0) {
        // 更新现有设备信息
        devices[existingIndex] = device;
      } else {
        // 添加新设备
        devices.push(device);
      }

      // 按信号强度排序
      devices.sort((a, b) => b.RSSI - a.RSSI);

      this.setData({ discoveredDevices: devices });
    },

    /**
     * 连接设备
     */
    async connectDevice(event: any) {
      const deviceId = event.currentTarget.dataset.deviceId;
      const deviceName = event.currentTarget.dataset.deviceName;
      
      if (!deviceId) {
        return;
      }

      if (this.data.isConnecting) {
        return;
      }

      this.setData({ isConnecting: true });

      try {
        const success = await bluetoothManager.connectDevice(deviceId);
        
        if (success) {
          // 保存设备信息到历史记录
          await StorageManager.addOrUpdateDevice({
            deviceId,
            name: deviceName || '未知设备',
            isFavorite: false
          });
          
          // 重新加载设备历史
          this.loadDeviceHistory();
          
          wx.showToast({
            title: '连接成功',
            icon: 'success'
          });
        } else {
          wx.showToast({
            title: '连接失败',
            icon: 'error'
          });
        }
      } catch (error) {
        console.error('连接设备失败:', error);
        wx.showToast({
          title: '连接失败',
          icon: 'error'
        });
      } finally {
        this.setData({ isConnecting: false });
      }
    },

    /**
     * 断开设备连接
     */
    async disconnectDevice() {
      try {
        await bluetoothManager.disconnectDevice();
        wx.showToast({
          title: '已断开连接',
          icon: 'success'
        });
      } catch (error) {
        console.error('断开连接失败:', error);
        wx.showToast({
          title: '断开失败',
          icon: 'error'
        });
      }
    },

    /**
     * 连接状态变化回调
     */
    onConnectionStateChange(connected: boolean, deviceId?: string) {
      this.setData({ 
        connectedDeviceId: connected ? (deviceId || '') : ''
      });

      if (connected) {
        // 停止扫描
        this.stopScan();
      }
    },

    /**
     * 蓝牙错误回调
     */
    onBluetoothError(error: string) {
      console.error('蓝牙错误:', error);
      this.showBluetoothError(error);
    },

    /**
     * 显示蓝牙错误
     */
    showBluetoothError(message: string) {
      wx.showToast({
        title: message,
        icon: 'none',
        duration: 3000
      });
    },

    /**
     * 切换显示历史记录
     */
    toggleHistory() {
      this.setData({ showHistory: !this.data.showHistory });
    },

    /**
     * 切换设备收藏状态
     */
    async toggleFavorite(event: any) {
      const deviceId = event.currentTarget.dataset.deviceId;
      if (!deviceId) {
        return;
      }

      try {
        await StorageManager.toggleDeviceFavorite(deviceId);
        this.loadDeviceHistory();
      } catch (error) {
        console.error('切换收藏状态失败:', error);
      }
    },

    /**
     * 删除设备历史
     */
    async removeDevice(event: any) {
      const deviceId = event.currentTarget.dataset.deviceId;
      if (!deviceId) {
        return;
      }

      wx.showModal({
        title: '确认删除',
        content: '确定要删除这个设备的历史记录吗？',
        success: async (result) => {
          if (result.confirm) {
            try {
              await StorageManager.removeDevice(deviceId);
              this.loadDeviceHistory();
              wx.showToast({
                title: '删除成功',
                icon: 'success'
              });
            } catch (error) {
              console.error('删除设备失败:', error);
              wx.showToast({
                title: '删除失败',
                icon: 'error'
              });
            }
          }
        }
      });
    },

    /**
     * 刷新页面
     */
    async refresh() {
      await this.stopScan();
      this.setData({ discoveredDevices: [] });
      this.loadDeviceHistory();
      await this.initializeBluetooth();
    },

    /**
     * 进入控制页面
     */
    goToControl() {
      if (!this.data.connectedDeviceId) {
        wx.showToast({
          title: '请先连接设备',
          icon: 'none'
        });
        return;
      }

      wx.navigateTo({
        url: '/pages/control/control'
      });
    },

    /**
     * 清理资源
     */
    async cleanup() {
      try {
        await bluetoothManager.stopScan();
      } catch (error) {
        console.error('清理资源失败:', error);
      }
    }
  }
});
