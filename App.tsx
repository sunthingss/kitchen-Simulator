import React, { useState, useEffect } from 'react';
import CustomerView from './components/CustomerView';
import RestaurantView from './components/RestaurantView';
import { communicationService } from './services/communicationService';
import { ChefHat, User } from 'lucide-react';

const App: React.FC = () => {
  const [role, setRole] = useState<'CUSTOMER' | 'RESTAURANT' | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    return () => {
      communicationService.disconnect();
    };
  }, []);

  const handleRoleSelect = async (selectedRole: 'CUSTOMER' | 'RESTAURANT') => {
    setIsConnected(false);
    try {
      await communicationService.connect(selectedRole);
      setIsConnected(true);
      setRole(selectedRole);
    } catch (error) {
      console.error('连接失败:', error);
      alert('连接失败，请确保 WebSocket 服务器正在运行（端口 3001）');
      setIsConnected(false);
      setRole(null);
    }
  };

  if (!role) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4" style={{ backgroundImage: 'url(/menu-bg.png)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }}>
        <div className="bg-white p-8 md:p-12 rounded-[3rem] shadow-2xl max-w-2xl w-full text-center border-8 border-white/50 bg-opacity-90">
          <h1 className="text-4xl md:text-5xl font-bold text-orange-600 mb-4 tracking-tight">
            淘淘的餐厅
          </h1>
          <p className="text-gray-500 mb-4 text-lg">
            请选择你的角色开始游戏
          </p>
          <p className="text-gray-400 mb-8 text-sm">
            {communicationService.getMode() === 'websocket' 
              ? '🌐 局域网模式：支持跨设备访问' 
              : '💻 本地模式：同一设备多窗口'}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <button
              onClick={() => handleRoleSelect('CUSTOMER')}
              className="flex flex-col items-center p-8 bg-blue-100 hover:bg-blue-200 rounded-3xl transition-all hover:-translate-y-2 hover:shadow-xl group"
            >
              <div className="w-32 h-32 bg-white rounded-full flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
                <User size={64} className="text-blue-500" />
              </div>
              <span className="text-3xl font-bold text-blue-700">我是顾客</span>
              <span className="text-blue-500 mt-2">我要点餐吃饭</span>
            </button>

            <button
              onClick={() => handleRoleSelect('RESTAURANT')}
              className="flex flex-col items-center p-8 bg-orange-100 hover:bg-orange-200 rounded-3xl transition-all hover:-translate-y-2 hover:shadow-xl group"
            >
              <div className="w-32 h-32 bg-white rounded-full flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
                <ChefHat size={64} className="text-orange-500" />
              </div>
              <span className="text-3xl font-bold text-orange-700">我是老板</span>
              <span className="text-orange-500 mt-2">我要做饭收钱</span>
            </button>
          </div>
        </div>
        
        <div className="mt-8 text-orange-800/60 text-sm">
           Designed for Kids • Local Network Simulation
        </div>
      </div>
    );
  }

  if (!isConnected || !role) return null;

  return (
    <div className="font-sans text-gray-800">
      {role === 'CUSTOMER' ? (
        <CustomerView />
      ) : (
        <RestaurantView />
      )}
    </div>
  );
};

export default App;
