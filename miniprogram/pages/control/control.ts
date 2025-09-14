// control.ts - 网球发球机控制页面
import { bluetoothManager } from '../../utils/bluetooth-manager';
import { TennisCommandUtils, TennisControlParams, SpinType, MachineMode, DrillPattern } from '../../utils/tennis-commands';
import { StorageManager, SessionRecord } from '../../utils/storage-manager';

interface ControlPageData {
  isConnected: boolean;
  connectedDeviceId: string;
  isRunning: boolean;
  currentParams: TennisControlParams;
  presetDrills: DrillPattern[];
  customDrills: DrillPattern[];
  selectedDrill: DrillPattern | null;
  sessionStartTime: number;
  ballCount: number;
  sessionDuration: number;
  sessionDurationText: string;
  showAdvanced: boolean;
  showDrills: boolean;
  loading: boolean;
  loadingText: string;
}

Component({
  data: {
    isConnected: false,
    connectedDeviceId: '',
    isRunning: false,
    currentParams: TennisCommandUtils.getDefaultParams(),
    presetDrills: [],
    customDrills: [],
    selectedDrill: null,
    sessionStartTime: 0,
    ballCount: 0,
    sessionDuration: 0,
    sessionDurationText: '00:00',
    showAdvanced: false,
    showDrills: false,
    loading: false,
    loadingText: '处理中...'
  } as ControlPageData,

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
      console.log('控制页面初始化');
      
      // 检查连接状态
      this.checkConnectionStatus();
      
      // 加载训练模式
      this.loadDrillPatterns();
      
      // 加载最后使用的参数
      this.loadLastParams();
      
      // 设置蓝牙回调
      this.setupBluetoothCallbacks();
      
      // 启动定时器
      this.startTimer();
    },

    /**
     * 检查连接状态
     */
    checkConnectionStatus() {
      const isConnected = bluetoothManager.isConnected();
      const deviceId = bluetoothManager.getConnectedDeviceId();
      
      this.setData({
        isConnected,
        connectedDeviceId: deviceId
      });

      if (!isConnected) {
        wx.showModal({
          title: '设备未连接',
          content: '请先连接网球发球机设备',
          confirmText: '去连接',
          cancelText: '取消',
          success: (result) => {
            if (result.confirm) {
              wx.navigateBack();
            }
          }
        });
      }
    },

    /**
     * 加载训练模式
     */
    loadDrillPatterns() {
      const presetDrills = TennisCommandUtils.getPresetDrills();
      const customDrills = StorageManager.getCustomDrills();
      
      this.setData({
        presetDrills,
        customDrills
      });
    },

    /**
     * 加载最后使用的参数
     */
    loadLastParams() {
      const lastParams = StorageManager.getLastParams();
      if (lastParams) {
        this.setData({ currentParams: lastParams });
      }
    },

    /**
     * 设置蓝牙回调
     */
    setupBluetoothCallbacks() {
      bluetoothManager.setOnConnectionStateChange((connected: boolean) => {
        this.setData({ isConnected: connected });
        
        if (!connected) {
          this.stopMachine();
          wx.showToast({
            title: '设备连接断开',
            icon: 'none'
          });
        }
      });

      bluetoothManager.setOnDataReceived((data: ArrayBuffer) => {
        this.handleReceivedData(data);
      });

      bluetoothManager.setOnError((error: string) => {
        wx.showToast({
          title: error,
          icon: 'none'
        });
      });
    },

    /**
     * 处理接收到的数据
     */
    handleReceivedData(data: ArrayBuffer) {
      const parsedData = TennisCommandUtils.parseReceivedData(data);
      console.log('接收到设备数据:', parsedData);
      
      // 根据接收到的数据更新状态
      if (parsedData.status === 'running') {
        this.setData({ isRunning: true });
      } else if (parsedData.status === 'stopped') {
        this.setData({ isRunning: false });
      }
      
      if (parsedData.ballCount) {
        this.setData({ ballCount: parseInt(parsedData.ballCount) });
      }
    },

    /**
     * 启动/停止发球机
     */
    async toggleMachine() {
      if (!this.data.isConnected) {
        wx.showToast({
          title: '设备未连接',
          icon: 'none'
        });
        return;
      }

      if (this.data.isRunning) {
        await this.stopMachine();
      } else {
        await this.startMachine();
      }
    },

    /**
     * 启动发球机
     */
    async startMachine() {
      try {
        // 发送启动命令
        const success = await bluetoothManager.sendCommand(TennisCommandUtils.createStartCommand());
        
        if (success) {
          this.setData({ 
            isRunning: true,
            sessionStartTime: Date.now(),
            ballCount: 0
          });
          
          // 保存当前参数
          await StorageManager.saveLastParams(this.data.currentParams);
          
          wx.showToast({
            title: '发球机已启动',
            icon: 'success'
          });
        } else {
          wx.showToast({
            title: '启动失败',
            icon: 'error'
          });
        }
      } catch (error) {
        console.error('启动发球机失败:', error);
        wx.showToast({
          title: '启动失败',
          icon: 'error'
        });
      }
    },

    /**
     * 停止发球机
     */
    async stopMachine() {
      try {
        const success = await bluetoothManager.sendCommand(TennisCommandUtils.createStopCommand());
        
        if (success) {
          // 保存训练记录
          if (this.data.sessionStartTime > 0) {
            await this.saveSessionRecord();
          }
          
          this.setData({ 
            isRunning: false,
            sessionStartTime: 0,
            sessionDuration: 0
          });
          
          wx.showToast({
            title: '发球机已停止',
            icon: 'success'
          });
        } else {
          wx.showToast({
            title: '停止失败',
            icon: 'error'
          });
        }
      } catch (error) {
        console.error('停止发球机失败:', error);
        wx.showToast({
          title: '停止失败',
          icon: 'error'
        });
      }
    },

    /**
     * 保存训练记录
     */
    async saveSessionRecord() {
      const endTime = Date.now();
      const duration = Math.floor((endTime - this.data.sessionStartTime) / 1000);
      
      const record: SessionRecord = {
        id: StorageManager.generateId(),
        deviceId: this.data.connectedDeviceId,
        deviceName: '网球发球机', // 可以从设备历史中获取真实名称
        startTime: this.data.sessionStartTime,
        endTime,
        duration,
        ballCount: this.data.ballCount,
        params: this.data.currentParams,
        drillPattern: this.data.selectedDrill ? this.data.selectedDrill.id : undefined
      };
      
      await StorageManager.saveSessionRecord(record);
    },

    /**
     * 调节球速
     */
    async adjustSpeed(event: any) {
      const speed = parseInt(event.detail.value);
      const newParams = { ...this.data.currentParams, speed };
      
      this.setData({ currentParams: newParams });
      
      if (this.data.isConnected) {
        await bluetoothManager.sendCommand(TennisCommandUtils.createSpeedCommand(speed));
      }
    },

    /**
     * 调节发球频率
     */
    async adjustFrequency(event: any) {
      const frequency = parseFloat(event.detail.value);
      const newParams = { ...this.data.currentParams, frequency };
      
      this.setData({ currentParams: newParams });
      
      if (this.data.isConnected) {
        await bluetoothManager.sendCommand(TennisCommandUtils.createFrequencyCommand(frequency));
      }
    },

    /**
     * 调节方向
     */
    async adjustDirection(event: any) {
      const direction = parseInt(event.detail.value);
      const newParams = { ...this.data.currentParams, direction };
      
      this.setData({ currentParams: newParams });
      
      if (this.data.isConnected) {
        await bluetoothManager.sendCommand(TennisCommandUtils.createDirectionCommand(direction));
      }
    },

    /**
     * 调节仰角
     */
    async adjustElevation(event: any) {
      const elevation = parseInt(event.detail.value);
      const newParams = { ...this.data.currentParams, elevation };
      
      this.setData({ currentParams: newParams });
      
      if (this.data.isConnected) {
        await bluetoothManager.sendCommand(TennisCommandUtils.createElevationCommand(elevation));
      }
    },

    /**
     * 切换旋转类型
     */
    async changeSpin(event: any) {
      const spin = parseInt(event.detail.value) as SpinType;
      const newParams = { ...this.data.currentParams, spin };
      
      this.setData({ currentParams: newParams });
      
      if (this.data.isConnected) {
        await bluetoothManager.sendCommand(TennisCommandUtils.createSpinCommand(spin));
      }
    },

    /**
     * 切换发球模式
     */
    async changeMode(event: any) {
      const mode = parseInt(event.detail.value) as MachineMode;
      const newParams = { ...this.data.currentParams, mode };
      
      this.setData({ currentParams: newParams });
      
      if (this.data.isConnected) {
        await bluetoothManager.sendCommand(TennisCommandUtils.createModeCommand(mode));
      }
    },

    /**
     * 选择训练模式
     */
    async selectDrill(event: any) {
      const drillId = event.currentTarget.dataset.drillId;
      const allDrills = [...this.data.presetDrills, ...this.data.customDrills];
      const drill = allDrills.find(d => d.id === drillId);
      
      if (drill && drill.sequence.length > 0) {
        const params = drill.sequence[0]; // 使用第一个参数配置
        
        this.setData({ 
          selectedDrill: drill,
          currentParams: params
        });
        
        // 发送参数到设备
        if (this.data.isConnected) {
          await bluetoothManager.sendCommand(TennisCommandUtils.createSetParamsCommand(params));
        }
        
        wx.showToast({
          title: `已选择: ${drill.name}`,
          icon: 'success'
        });
      }
    },

    /**
     * 重置参数
     */
    async resetParams() {
      const defaultParams = TennisCommandUtils.getDefaultParams();
      
      this.setData({ 
        currentParams: defaultParams,
        selectedDrill: null
      });
      
      if (this.data.isConnected) {
        await bluetoothManager.sendCommand(TennisCommandUtils.createSetParamsCommand(defaultParams));
      }
      
      wx.showToast({
        title: '参数已重置',
        icon: 'success'
      });
    },

    /**
     * 切换高级设置显示
     */
    toggleAdvanced() {
      this.setData({ showAdvanced: !this.data.showAdvanced });
    },

    /**
     * 切换训练模式显示
     */
    toggleDrills() {
      this.setData({ showDrills: !this.data.showDrills });
    },

    /**
     * 启动定时器
     */
    startTimer() {
      setInterval(() => {
        if (this.data.isRunning && this.data.sessionStartTime > 0) {
          const duration = Math.floor((Date.now() - this.data.sessionStartTime) / 1000);
          const durationText = this.formatDuration(duration);
          this.setData({
            sessionDuration: duration,
            sessionDurationText: durationText
          });
        }
      }, 1000);
    },

    /**
     * 格式化时间显示
     */
    formatDuration(seconds: number): string {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;
      return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    },

    /**
     * 进入设备管理页面
     */
    goToDevice() {
      wx.navigateTo({
        url: '/pages/device/device'
      });
    },

    /**
     * 进入设置页面
     */
    goToSettings() {
      wx.navigateTo({
        url: '/pages/settings/settings'
      });
    },

    /**
     * 设置频率快捷按钮
     */
    setFrequency(e: any) {
      const value = parseInt(e.currentTarget.dataset.value);
      const newParams = { ...this.data.currentParams, frequency: value };
      this.setData({ currentParams: newParams });
      this.sendCommand();
    },

    /**
     * 紧急停止
     */
    emergencyStop() {
      this.setData({
        isRunning: false,
        loading: true,
        loadingText: '紧急停止中...'
      });

      // 发送紧急停止命令
      this.sendStopCommand();

      setTimeout(() => {
        this.setData({ loading: false });
        wx.showToast({
          title: '已紧急停止',
          icon: 'success'
        });
      }, 1000);
    },

    /**
     * 调节仰角
     */
    adjustElevation(e: any) {
      const elevation = e.detail.value;
      const newParams = { ...this.data.currentParams, elevation };
      this.setData({ currentParams: newParams });
      this.sendCommand();
    },

    /**
     * 重置参数到默认值
     */
    resetParams() {
      wx.showModal({
        title: '重置参数',
        content: '确定要重置所有参数到默认值吗？',
        success: (res) => {
          if (res.confirm) {
            const defaultParams = TennisCommandUtils.getDefaultParams();
            this.setData({ currentParams: defaultParams });

            wx.showToast({
              title: '参数已重置',
              icon: 'success'
            });
          }
        }
      });
    },

    /**
     * 跳转到设备连接页面
     */
    goToDevice() {
      wx.navigateTo({
        url: '/pages/device/device'
      });
    },

    /**
     * 清理资源
     */
    cleanup() {
      // 如果正在运行，停止发球机
      if (this.data.isRunning) {
        this.stopMachine();
      }
    }
  }
});
