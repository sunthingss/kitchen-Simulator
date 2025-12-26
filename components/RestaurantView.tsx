import React, { useState, useEffect, useCallback } from 'react';
import { Order, BroadcastMessage, GamePhase, FoodItem } from '../types';
import { MENU_ITEMS } from '../constants';
import { speak, playSoundEffect } from '../services/soundService';
import { communicationService } from '../services/communicationService';
import { ChefHat, Bell, CheckCircle, DollarSign, Settings, Save, X } from 'lucide-react';

const RestaurantView: React.FC = () => {
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [phase, setPhase] = useState<GamePhase>('SELECTING');
  
  // Menu State
  const [menuItems, setMenuItems] = useState<FoodItem[]>(() => {
    try {
      const saved = localStorage.getItem('happy_kitchen_menu');
      return saved ? JSON.parse(saved) : MENU_ITEMS;
    } catch {
      return MENU_ITEMS;
    }
  });

  // Editing State
  const [isEditingMenu, setIsEditingMenu] = useState(false);
  const [tempMenu, setTempMenu] = useState<FoodItem[]>([]);

  const resetLocalState = useCallback(() => {
    setCurrentOrder(null);
    setPhase('SELECTING');
  }, []);

  useEffect(() => {
    const handleMessage = (message: BroadcastMessage) => {
      switch (message.type) {
        case 'NEW_ORDER':
          setCurrentOrder(message.payload);
          setPhase('COOKING');
          playSoundEffect('bell');
          speak("新订单来啦！");
          break;
        case 'FINISHED_EATING':
          setPhase('BILL_REQUESTED');
          playSoundEffect('bell');
          speak("顾客吃完了，请求买单。");
          break;
        case 'PAYMENT_SUCCESS':
          setPhase('PAID');
          playSoundEffect('success');
          speak("收银成功！");
          break;
        case 'RESET_GAME':
          resetLocalState();
          break;
        case 'UPDATE_MENU':
          setMenuItems(message.payload.menuItems);
          localStorage.setItem('happy_kitchen_menu', JSON.stringify(message.payload.menuItems));
          break;
      }
    };

    const unsubscribe = communicationService.onMessage(handleMessage);
    
    return unsubscribe;
  }, [resetLocalState]);

  const serveItem = (index: number) => {
    if (!currentOrder || phase !== 'COOKING') return;
    
    const updatedItems = [...currentOrder.items];
    const item = updatedItems[index];

    if (item.served) return; // Already served

    item.served = true;
    setCurrentOrder({ ...currentOrder, items: updatedItems });

    communicationService.postMessage({ type: 'ITEM_SERVED', payload: { itemId: item.id } });
    playSoundEffect('click');
  };

  const sendBill = () => {
    if (!currentOrder) return;
    communicationService.postMessage({ type: 'SEND_BILL', payload: { amount: currentOrder.totalPrice } });
    setPhase('BILL_SENT');
    speak("账单已发送");
  };

  const resetGame = () => {
    communicationService.postMessage({ type: 'RESET_GAME' });
    resetLocalState();
  };

  // Menu Editing Functions
  const startEditing = () => {
    setTempMenu(JSON.parse(JSON.stringify(menuItems)));
    setIsEditingMenu(true);
  };

  const cancelEditing = () => {
    setIsEditingMenu(false);
  };

  const saveMenu = () => {
    setMenuItems(tempMenu);
    localStorage.setItem('happy_kitchen_menu', JSON.stringify(tempMenu));
    communicationService.postMessage({ type: 'UPDATE_MENU', payload: { menuItems: tempMenu } });
    setIsEditingMenu(false);
    playSoundEffect('success');
    speak("菜单已更新");
  };

  const handleEditChange = (id: string, field: 'name' | 'price', value: string | number) => {
    setTempMenu(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  // Render Edit Modal
  const renderEditModal = () => {
    if (!isEditingMenu) return null;

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
          <div className="bg-orange-500 p-4 text-white flex justify-between items-center">
            <h2 className="text-2xl font-bold flex items-center">
              <Settings className="mr-2" /> 编辑菜单
            </h2>
            <button onClick={cancelEditing} className="hover:bg-orange-600 p-2 rounded-full">
              <X size={24} />
            </button>
          </div>
          
          <div className="p-6 overflow-y-auto flex-1 space-y-4">
            {tempMenu.map((item) => (
              <div key={item.id} className="flex items-center gap-4 p-3 border rounded-xl bg-gray-50">
                <div className="text-4xl w-16 h-16 flex items-center justify-center bg-white rounded-lg shadow-sm">
                  {item.emoji}
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-500 w-12">名称:</span>
                    <input 
                      type="text" 
                      value={item.name}
                      onChange={(e) => handleEditChange(item.id, 'name', e.target.value)}
                      className="flex-1 border-2 border-gray-200 rounded-lg px-3 py-1 focus:border-orange-400 outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-500 w-12">价格:</span>
                    <input 
                      type="number" 
                      value={item.price}
                      onChange={(e) => handleEditChange(item.id, 'price', parseInt(e.target.value) || 0)}
                      className="flex-1 border-2 border-gray-200 rounded-lg px-3 py-1 focus:border-orange-400 outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
             <button 
              onClick={cancelEditing}
              className="px-6 py-3 rounded-xl font-bold text-gray-600 hover:bg-gray-200 transition"
            >
              取消
            </button>
            <button 
              onClick={saveMenu}
              className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-xl font-bold shadow-lg flex items-center gap-2 transition transform active:scale-95"
            >
              <Save size={20} /> 保存更改
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (phase === 'SELECTING' && !currentOrder) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-orange-50 text-orange-900">
        <div className="absolute top-6 right-6">
          <button 
            onClick={startEditing}
            className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-md text-orange-600 font-bold hover:bg-orange-50 transition"
          >
            <Settings size={20} /> 管理菜单
          </button>
        </div>

        <div className="bg-white p-12 rounded-full shadow-2xl mb-8 animate-pulse">
           <ChefHat size={80} className="text-orange-500" />
        </div>
        <h1 className="text-4xl font-bold mb-4">等待顾客下单...</h1>
        <p className="text-xl opacity-70">请确保另一个窗口已打开顾客端</p>
        
        {renderEditModal()}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      {renderEditModal()}
      
      <header className="bg-white shadow-md rounded-2xl p-6 mb-6 flex justify-between items-center">
        <div className="flex items-center text-orange-600">
          <ChefHat className="mr-3 w-8 h-8" />
          <h1 className="text-2xl font-bold">餐馆管理端</h1>
        </div>
        
        <div className="flex items-center gap-4">
           {phase === 'SELECTING' && (
              <button 
                onClick={startEditing}
                className="flex items-center gap-2 text-gray-500 hover:text-orange-600 font-bold px-3 py-2 rounded-lg hover:bg-orange-50 transition"
              >
                <Settings size={20} /> 调整价格
              </button>
           )}
           <div className="bg-orange-100 text-orange-800 px-4 py-2 rounded-lg font-bold">
              状态: 
              {phase === 'COOKING' && ' 正在备菜'}
              {phase === 'BILL_REQUESTED' && ' 顾客请求买单'}
              {phase === 'BILL_SENT' && ' 等待付款'}
              {phase === 'PAID' && ' 订单完成'}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
          {/* Order Header */}
          <div className="bg-orange-500 p-6 text-white flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-bold">桌号 #1</h2>
              <p className="opacity-90">顾客正在等待...</p>
            </div>
            <div className="text-right">
              <p className="text-sm opacity-80">总金额</p>
              <p className="text-4xl font-bold">¥{currentOrder?.totalPrice}</p>
            </div>
          </div>

          {/* Food List */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentOrder?.items.map((item, index) => (
              <button
                key={`${item.id}-${index}`}
                onClick={() => serveItem(index)}
                disabled={item.served || phase !== 'COOKING'}
                className={`flex items-center p-4 rounded-xl border-2 transition-all duration-300 text-left relative overflow-hidden group
                  ${item.served 
                    ? 'bg-green-50 border-green-500 opacity-60' 
                    : 'bg-white border-orange-200 hover:border-orange-400 hover:shadow-md'
                  }
                `}
              >
                <div className="text-4xl mr-4">{item.emoji}</div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-gray-800">{item.name}</h3>
                  <p className="text-gray-500">¥{item.price}</p>
                </div>
                {item.served ? (
                  <div className="bg-green-500 text-white p-2 rounded-full">
                    <CheckCircle size={24} />
                  </div>
                ) : (
                   <div className="bg-gray-100 text-gray-400 p-2 rounded-full group-hover:bg-orange-100 group-hover:text-orange-500 transition-colors">
                    <Bell size={24} />
                  </div>
                )}
                {/* Visual Feedback for clicking unserved items */}
                {!item.served && phase === 'COOKING' && (
                  <div className="absolute inset-0 bg-orange-200 opacity-0 active:opacity-20 transition-opacity" />
                )}
              </button>
            ))}
          </div>

          {/* Action Footer */}
          <div className="p-6 bg-gray-50 border-t border-gray-100 text-center">
            {phase === 'COOKING' && (
               <p className="text-gray-500 italic">点击上面的菜品进行上菜</p>
            )}
            
            {phase === 'BILL_REQUESTED' && (
              <div className="animate-pulse">
                <button
                  onClick={sendBill}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white text-2xl font-bold py-4 rounded-2xl shadow-xl flex items-center justify-center gap-3"
                >
                  <DollarSign className="w-8 h-8" />
                  发送账单 (¥{currentOrder?.totalPrice})
                </button>
              </div>
            )}

            {phase === 'BILL_SENT' && (
                <div className="text-xl text-blue-600 font-bold p-4 bg-blue-50 rounded-xl border border-blue-200">
                    已发送账单，等待顾客支付...
                </div>
            )}

            {phase === 'PAID' && (
              <div className="space-y-4">
                <div className="text-green-600 font-bold text-2xl flex items-center justify-center gap-2">
                    <CheckCircle /> 顾客已完成支付!
                </div>
                <button 
                  onClick={resetGame}
                  className="bg-gray-800 text-white px-8 py-3 rounded-full hover:bg-black transition"
                >
                  重置并接待下一位
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default RestaurantView;