import React, { useState, useEffect, useRef } from 'react';
import { MENU_ITEMS } from '../constants';
import { OrderItem, GamePhase, BroadcastMessage, FoodItem } from '../types';
import { speak, playSoundEffect } from '../services/soundService';
import { communicationService } from '../services/communicationService';
import { ShoppingCart, Utensils, CreditCard, CheckCircle } from 'lucide-react';

const CustomerView: React.FC = () => {
  const [selectedItems, setSelectedItems] = useState<OrderItem[]>([]);
  const [phase, setPhase] = useState<GamePhase>('SELECTING');
  const [billAmount, setBillAmount] = useState<number>(0);
  const [paymentInput, setPaymentInput] = useState<string>('');
  const [showError, setShowError] = useState(false);
  
  // Initialize menu from local storage if available, else use default
  const [menuItems, setMenuItems] = useState<FoodItem[]>(() => {
    try {
      const saved = localStorage.getItem('happy_kitchen_menu');
      return saved ? JSON.parse(saved) : MENU_ITEMS;
    } catch {
      return MENU_ITEMS;
    }
  });

  const cartEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom of cart when items added
  useEffect(() => {
    cartEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedItems]);

  useEffect(() => {
    const handleMessage = (message: BroadcastMessage) => {
      switch (message.type) {
        case 'ITEM_SERVED':
          if (phase === 'COOKING') {
            setSelectedItems(prev => {
              // We need to match the item ID from the broadcast
              // AND find the first occurrence of that ID in our local order that hasn't been served yet.
              const indexToServe = prev.findIndex(item => item.id === message.payload.itemId && !item.served);
              
              if (indexToServe !== -1) {
                const newItems = [...prev];
                newItems[indexToServe] = { ...newItems[indexToServe], served: true };
                return newItems;
              }
              return prev;
            });
            playSoundEffect('bell');
          }
          break;
        case 'SEND_BILL':
          setBillAmount(message.payload.amount);
          setPhase('BILL_SENT');
          speak(`请您买单，总共${message.payload.amount}元`);
          break;
        case 'RESET_GAME':
          resetLocalState();
          break;
        case 'UPDATE_MENU':
          setMenuItems(message.payload.menuItems);
          localStorage.setItem('happy_kitchen_menu', JSON.stringify(message.payload.menuItems));
          speak("餐馆更新了菜单！");
          break;
      }
    };

    const unsubscribe = communicationService.onMessage(handleMessage);
    return unsubscribe;
  }, [phase]);

  // Effect to check if all food is served
  useEffect(() => {
    if (phase === 'COOKING' && selectedItems.length > 0) {
      const allServed = selectedItems.every(item => item.served);
      if (allServed) {
        // Ready for finishing
      }
    }
  }, [selectedItems, phase]);

  const resetLocalState = () => {
    setSelectedItems([]);
    setPhase('SELECTING');
    setBillAmount(0);
    setPaymentInput('');
    setShowError(false);
  };

  const addItem = (id: string) => {
    if (selectedItems.length >= 10) {
      speak("哇，点太多啦！先吃这些吧。");
      return;
    }
    const item = menuItems.find(i => i.id === id);
    if (item) {
      setSelectedItems([...selectedItems, { ...item, served: false }]);
      playSoundEffect('click');
      speak(item.name);
    }
  };

  const placeOrder = () => {
    if (selectedItems.length === 0) return;
    
    const total = selectedItems.reduce((sum, item) => sum + item.price, 0);
    
    communicationService.postMessage({ 
      type: 'NEW_ORDER', 
      payload: { 
        items: selectedItems, 
        totalPrice: total,
        customerName: 'Customer 1' 
      } 
    });
    
    setPhase('COOKING');
    speak("下单成功！请稍等上菜。");
  };

  const finishEating = () => {
    setPhase('BILL_REQUESTED');
    communicationService.postMessage({ type: 'FINISHED_EATING' });
    speak("我吃饱啦！服务员买单！");
  };

  const handlePayment = () => {
    const amount = parseFloat(paymentInput);
    if (amount === billAmount) {
      setPhase('PAID');
      communicationService.postMessage({ type: 'PAYMENT_SUCCESS' });
      playSoundEffect('success');
      speak("付款成功，欢迎下次再来！");
    } else {
      setShowError(true);
      speak("金额不对哦，请重新输入。");
      setTimeout(() => setShowError(false), 2000);
    }
  };

  const isAllServed = selectedItems.length > 0 && selectedItems.every(i => i.served);
  const currentTotal = selectedItems.reduce((sum, item) => sum + item.price, 0);

  // RENDER HELPERS
  
  if (phase === 'BILL_SENT') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8 bg-blue-50">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center border-4 border-blue-200">
          <CreditCard className="w-20 h-20 text-blue-500 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-gray-800 mb-6">请买单</h2>
          <p className="text-xl text-gray-600 mb-4">本次消费总额</p>
          <div className="text-6xl font-bold text-blue-600 mb-8">¥{billAmount}</div>
          
          <div className="space-y-4">
            <p className="text-lg text-gray-700">请输入金额付款:</p>
            <input 
              type="number" 
              value={paymentInput}
              onChange={(e) => setPaymentInput(e.target.value)}
              className={`w-full text-center text-3xl p-4 border-4 rounded-xl outline-none transition-colors ${showError ? 'border-red-400 bg-red-50' : 'border-blue-300 focus:border-blue-500'}`}
              placeholder="0"
            />
            {showError && <p className="text-red-500 font-bold">金额不对哦！</p>}
            
            <button 
              onClick={handlePayment}
              className="w-full bg-green-500 hover:bg-green-600 text-white text-2xl font-bold py-4 rounded-2xl shadow-lg transform transition active:scale-95"
            >
              确认付款
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'PAID') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8 bg-green-50">
        <div className="text-center animate-bounce">
          <CheckCircle className="w-32 h-32 text-green-500 mx-auto mb-4" />
          <h1 className="text-4xl font-bold text-green-700 mb-4">付款成功!</h1>
          <p className="text-2xl text-green-600">欢迎下次再来!</p>
        </div>
        <button 
          onClick={() => {
             communicationService.postMessage({ type: 'RESET_GAME' });
             resetLocalState();
          }}
          className="mt-12 bg-yellow-400 hover:bg-yellow-500 text-yellow-900 text-xl font-bold py-3 px-8 rounded-full shadow-lg"
        >
          再玩一次
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row h-screen bg-yellow-50 overflow-hidden">
      {/* Menu Section */}
      <div 
        className={`flex-1 overflow-y-auto p-4 md:p-8 ${phase !== 'SELECTING' ? 'opacity-50 pointer-events-none grayscale' : ''}`}
        style={{ 
          backgroundImage: 'url(/menu-bg.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <h2 className="text-3xl font-bold text-orange-600 mb-6 flex items-center drop-shadow">
          <Utensils className="mr-3" /> 
          美味菜单
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => addItem(item.id)}
              className={`${item.color} p-4 rounded-3xl shadow-md hover:shadow-xl transform hover:-translate-y-1 transition flex flex-col items-center justify-center h-40 border-b-4 border-black/10 active:border-b-0 active:translate-y-0`}
            >
              <span className="text-5xl mb-2 filter drop-shadow-sm">{item.emoji}</span>
              <span className="font-bold text-gray-800 text-lg">{item.name}</span>
              <span className="bg-white/50 px-3 py-1 rounded-full text-orange-800 font-bold mt-1">
                ¥{item.price}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Cart/Status Section */}
      <div className="w-full md:w-96 bg-white shadow-2xl flex flex-col border-l-4 border-yellow-200 z-10">
        <div className="p-6 bg-yellow-400 text-yellow-900 rounded-bl-[3rem]">
          <h3 className="text-2xl font-bold flex items-center">
            <ShoppingCart className="mr-2" />
            我的餐盘
          </h3>
          <p className="opacity-80 mt-1">
            {phase === 'SELECTING' ? '请点餐...' : phase === 'COOKING' ? '等待上菜...' : '用餐中...'}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {selectedItems.length === 0 && (
            <div className="text-center text-gray-400 mt-10">
              <p className="text-6xl mb-4">🍽️</p>
              <p>还没有点菜哦</p>
            </div>
          )}
          {selectedItems.map((item, index) => (
            <div 
              key={`${item.id}-${index}`} 
              className={`flex items-center justify-between p-3 rounded-2xl transition-all duration-500 ${item.served ? 'bg-green-100 border-2 border-green-300 scale-100' : 'bg-gray-50 border border-gray-100'}`}
            >
              <div className="flex items-center">
                <span className="text-2xl mr-3">{item.emoji}</span>
                <span className={`font-medium ${item.served ? 'text-green-800 line-through' : 'text-gray-700'}`}>
                  {item.name}
                </span>
              </div>
              <div className="flex items-center">
                <span className="font-bold text-gray-500 mr-2">¥{item.price}</span>
                {item.served && <CheckCircle className="w-5 h-5 text-green-500" />}
              </div>
            </div>
          ))}
          <div ref={cartEndRef} />
        </div>

        <div className="p-6 border-t border-gray-100 bg-gray-50">
          <div className="flex justify-between items-end mb-6">
            <span className="text-gray-500 font-medium">总计</span>
            <span className="text-4xl font-bold text-orange-600">¥{currentTotal}</span>
          </div>

          {phase === 'SELECTING' && (
            <button 
              onClick={placeOrder}
              disabled={selectedItems.length === 0}
              className="w-full bg-orange-500 disabled:bg-gray-300 hover:bg-orange-600 text-white text-xl font-bold py-4 rounded-2xl shadow-lg transform transition active:scale-95"
            >
              我要下单 ({selectedItems.length})
            </button>
          )}

          {phase === 'COOKING' && !isAllServed && (
            <div className="text-center text-orange-500 font-bold animate-pulse py-4 bg-orange-50 rounded-xl">
              👨‍🍳 厨师正在做饭...
            </div>
          )}

          {phase === 'COOKING' && isAllServed && (
             <button 
             onClick={finishEating}
             className="w-full bg-green-500 hover:bg-green-600 text-white text-xl font-bold py-4 rounded-2xl shadow-lg transform transition active:scale-95 animate-bounce"
           >
             😋 我吃完啦！
           </button>
          )}
          
          {phase === 'BILL_REQUESTED' && (
            <div className="text-center text-blue-500 font-bold py-4 bg-blue-50 rounded-xl">
              ✋ 已呼叫买单，请稍候...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerView;