// settings.ts - 设置页面
import { StorageManager, UserSettings, SessionRecord } from '../../utils/storage-manager';
import { TennisCommandUtils, TennisControlParams } from '../../utils/tennis-commands';

interface SettingsPageData {
  userSettings: UserSettings;
  sessionRecords: SessionRecord[];
  storageInfo: any;
  showRecords: boolean;
  showStorage: boolean;
}

Component({
  data: {
    userSettings: StorageManager.getDefaultUserSettings(),
    sessionRecords: [],
    storageInfo: null,
    showRecords: false,
    showStorage: false
  } as SettingsPageData,

  lifetimes: {
    attached() {
      this.initializePage();
    }
  },

  methods: {
    /**
     * 初始化页面
     */
    initializePage() {
      console.log('设置页面初始化');
      this.loadUserSettings();
      this.loadSessionRecords();
      this.loadStorageInfo();
    },

    /**
     * 加载用户设置
     */
    loadUserSettings() {
      const settings = StorageManager.getUserSettings();
      this.setData({ userSettings: settings });
    },

    /**
     * 加载训练记录
     */
    loadSessionRecords() {
      const records = StorageManager.getRecentSessionRecords(20);
      // 格式化记录数据
      const formattedRecords = records.map(record => ({
        ...record,
        formattedTime: this.formatTime(record.startTime),
        formattedDuration: this.formatDuration(record.duration)
      }));
      this.setData({ sessionRecords: formattedRecords });
    },

    /**
     * 加载存储信息
     */
    loadStorageInfo() {
      const info = StorageManager.getStorageInfo();
      this.setData({ storageInfo: info });
    },

    /**
     * 切换自动连接
     */
    async toggleAutoConnect(event: any) {
      const autoConnect = event.detail.value;
      await StorageManager.updateUserSetting('autoConnect', autoConnect);
      this.setData({ 
        'userSettings.autoConnect': autoConnect 
      });
    },

    /**
     * 切换声音
     */
    async toggleSound(event: any) {
      const soundEnabled = event.detail.value;
      await StorageManager.updateUserSetting('soundEnabled', soundEnabled);
      this.setData({ 
        'userSettings.soundEnabled': soundEnabled 
      });
    },

    /**
     * 切换震动
     */
    async toggleVibration(event: any) {
      const vibrationEnabled = event.detail.value;
      await StorageManager.updateUserSetting('vibrationEnabled', vibrationEnabled);
      this.setData({ 
        'userSettings.vibrationEnabled': vibrationEnabled 
      });
    },

    /**
     * 切换主题
     */
    async changeTheme(event: any) {
      const themes = ['light', 'dark', 'auto'];
      const theme = themes[event.detail.value] as 'light' | 'dark' | 'auto';
      await StorageManager.updateUserSetting('theme', theme);
      this.setData({ 
        'userSettings.theme': theme 
      });
    },

    /**
     * 切换语言
     */
    async changeLanguage(event: any) {
      const languages = ['zh', 'en'];
      const language = languages[event.detail.value] as 'zh' | 'en';
      await StorageManager.updateUserSetting('language', language);
      this.setData({ 
        'userSettings.language': language 
      });
    },

    /**
     * 重置默认参数
     */
    async resetDefaultParams() {
      wx.showModal({
        title: '重置默认参数',
        content: '确定要重置为系统默认参数吗？',
        success: async (result) => {
          if (result.confirm) {
            const defaultParams = TennisCommandUtils.getDefaultParams();
            await StorageManager.updateUserSetting('defaultParams', defaultParams);
            this.setData({ 
              'userSettings.defaultParams': defaultParams 
            });
            wx.showToast({
              title: '重置成功',
              icon: 'success'
            });
          }
        }
      });
    },

    /**
     * 切换训练记录显示
     */
    toggleRecords() {
      this.setData({ showRecords: !this.data.showRecords });
    },

    /**
     * 切换存储信息显示
     */
    toggleStorage() {
      this.setData({ showStorage: !this.data.showStorage });
    },

    /**
     * 删除训练记录
     */
    async deleteRecord(event: any) {
      const recordId = event.currentTarget.dataset.recordId;
      if (!recordId) {
        return;
      }

      wx.showModal({
        title: '删除记录',
        content: '确定要删除这条训练记录吗？',
        success: async (result) => {
          if (result.confirm) {
            try {
              await StorageManager.removeSessionRecord(recordId);
              this.loadSessionRecords();
              wx.showToast({
                title: '删除成功',
                icon: 'success'
              });
            } catch (error) {
              console.error('删除记录失败:', error);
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
     * 清空所有训练记录
     */
    async clearAllRecords() {
      wx.showModal({
        title: '清空记录',
        content: '确定要清空所有训练记录吗？此操作不可恢复。',
        confirmColor: '#ff3b30',
        success: async (result) => {
          if (result.confirm) {
            try {
              const records = StorageManager.getSessionRecords();
              for (const record of records) {
                await StorageManager.removeSessionRecord(record.id);
              }
              this.loadSessionRecords();
              wx.showToast({
                title: '清空成功',
                icon: 'success'
              });
            } catch (error) {
              console.error('清空记录失败:', error);
              wx.showToast({
                title: '清空失败',
                icon: 'error'
              });
            }
          }
        }
      });
    },

    /**
     * 导出数据
     */
    async exportData() {
      try {
        const data = StorageManager.exportData();
        const dataString = JSON.stringify(data, null, 2);
        
        // 在小程序中，我们可以将数据复制到剪贴板
        wx.setClipboardData({
          data: dataString,
          success: () => {
            wx.showToast({
              title: '数据已复制到剪贴板',
              icon: 'success'
            });
          },
          fail: () => {
            wx.showToast({
              title: '导出失败',
              icon: 'error'
            });
          }
        });
      } catch (error) {
        console.error('导出数据失败:', error);
        wx.showToast({
          title: '导出失败',
          icon: 'error'
        });
      }
    },

    /**
     * 导入数据
     */
    async importData() {
      wx.showModal({
        title: '导入数据',
        content: '请确保数据格式正确，导入将覆盖现有数据',
        success: (result) => {
          if (result.confirm) {
            // 在实际应用中，可以通过文件选择或输入框来获取数据
            // 这里简化为从剪贴板获取
            wx.getClipboardData({
              success: async (clipResult) => {
                try {
                  const data = JSON.parse(clipResult.data);
                  const success = await StorageManager.importData(data);
                  
                  if (success) {
                    this.initializePage(); // 重新加载数据
                    wx.showToast({
                      title: '导入成功',
                      icon: 'success'
                    });
                  } else {
                    wx.showToast({
                      title: '导入失败',
                      icon: 'error'
                    });
                  }
                } catch (error) {
                  console.error('解析数据失败:', error);
                  wx.showToast({
                    title: '数据格式错误',
                    icon: 'error'
                  });
                }
              },
              fail: () => {
                wx.showToast({
                  title: '获取剪贴板数据失败',
                  icon: 'error'
                });
              }
            });
          }
        }
      });
    },

    /**
     * 清空所有数据
     */
    async clearAllData() {
      wx.showModal({
        title: '清空所有数据',
        content: '确定要清空所有应用数据吗？此操作不可恢复，包括设备历史、训练记录、用户设置等。',
        confirmColor: '#ff3b30',
        success: async (result) => {
          if (result.confirm) {
            try {
              await StorageManager.clearAllData();
              this.initializePage(); // 重新加载数据
              wx.showToast({
                title: '清空成功',
                icon: 'success'
              });
            } catch (error) {
              console.error('清空数据失败:', error);
              wx.showToast({
                title: '清空失败',
                icon: 'error'
              });
            }
          }
        }
      });
    },

    /**
     * 格式化时间
     */
    formatTime(timestamp: number): string {
      const date = new Date(timestamp);
      return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    },

    /**
     * 格式化持续时间
     */
    formatDuration(seconds: number): string {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;
      return `${minutes}分${remainingSeconds}秒`;
    },

    /**
     * 关于应用
     */
    showAbout() {
      wx.showModal({
        title: '关于应用',
        content: '网球发球机控制系统 v1.0\n\n基于微信小程序开发的蓝牙控制应用，支持网球发球机的远程控制和参数调节。\n\n功能特性：\n• 蓝牙设备管理\n• 发球参数控制\n• 训练模式选择\n• 数据记录与分析',
        showCancel: false,
        confirmText: '确定'
      });
    }
  }
});
