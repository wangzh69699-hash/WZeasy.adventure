/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Map as MapIcon, 
  Backpack, 
  MessageCircle, 
  ChevronRight, 
  ChevronLeft,
  Settings,
  X,
  CheckCircle2,
  Trophy,
  Compass
} from 'lucide-react';

// --- Types ---
type SceneId = 'town' | 'forest' | 'beach';

interface Item {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
}

interface NPC {
  id: string;
  name: string;
  avatar: string;
  position: number; // 0 to 100 percentage of screen width
  dialogue: string[];
  quest?: {
    requiredItemId?: string;
    rewardItemId?: string;
    completionText: string;
    isCompleted: boolean;
  };
}

interface Scene {
  id: SceneId;
  name: string;
  background: string;
  npcs: NPC[];
  items: (Item & { position: number })[];
  connections: {
    left?: SceneId;
    right?: SceneId;
  };
}

// --- Constants ---
const SCENES: Record<SceneId, Scene> = {
  town: {
    id: 'town',
    name: '阳光小镇',
    background: 'bg-sky-100',
    npcs: [
      {
        id: 'mayor',
        name: '波普镇长',
        avatar: '🎩',
        position: 30,
        dialogue: [
          "欢迎来到阳光小镇！",
          "我在森林里弄丢了我的黄金罗盘。",
          "你能帮我找回来吗？"
        ],
        quest: {
          requiredItemId: 'compass',
          rewardItemId: 'medal',
          completionText: "你找到了！你真是个英雄！收下这枚荣誉勋章吧。",
          isCompleted: false
        }
      }
    ],
    items: [],
    connections: {
      right: 'forest'
    }
  },
  forest: {
    id: 'forest',
    name: '神秘森林',
    background: 'bg-emerald-50',
    npcs: [
      {
        id: 'druid',
        name: '橡树长老',
        avatar: '🧙‍♂️',
        position: 70,
        dialogue: [
          "这片森林幽深且充满秘密。",
          "小心你的脚步，旅行者。"
        ]
      }
    ],
    items: [
      {
        id: 'compass',
        name: '黄金罗盘',
        icon: <Compass className="w-6 h-6 text-amber-500" />,
        description: '属于镇长的闪亮罗盘。',
        position: 40
      }
    ],
    connections: {
      left: 'town',
      right: 'beach'
    }
  },
  beach: {
    id: 'beach',
    name: '水晶海岸',
    background: 'bg-blue-50',
    npcs: [
      {
        id: 'surfer',
        name: '阿凯',
        avatar: '🏄',
        position: 50,
        dialogue: [
          "今天的浪头太棒了！",
          "你见过镇长的勋章吗？那可是个传奇。"
        ]
      }
    ],
    items: [],
    connections: {
      left: 'forest'
    }
  }
};

export default function App() {
  // --- State ---
  const [currentSceneId, setCurrentSceneId] = useState<SceneId>('town');
  const [playerPosition, setPlayerPosition] = useState(10); // 0 to 100
  const [inventory, setInventory] = useState<Item[]>([]);
  const [activeDialogue, setActiveDialogue] = useState<{ npc: NPC; index: number } | null>(null);
  const [completedQuests, setCompletedQuests] = useState<string[]>([]);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [characterColor, setCharacterColor] = useState('bg-indigo-500');

  const scene = SCENES[currentSceneId];

  // --- Handlers ---
  const movePlayer = (targetPos: number) => {
    // Clamp position
    const newPos = Math.max(0, Math.min(100, targetPos));
    setPlayerPosition(newPos);
    setActiveDialogue(null);

    // Check for scene transitions
    if (newPos <= 2 && scene.connections.left) {
      setCurrentSceneId(scene.connections.left);
      setPlayerPosition(95);
    } else if (newPos >= 98 && scene.connections.right) {
      setCurrentSceneId(scene.connections.right);
      setPlayerPosition(5);
    }
  };

  const handleInteraction = (npc: NPC) => {
    // Check if quest can be completed
    if (npc.quest && !completedQuests.includes(npc.id)) {
      const hasRequiredItem = inventory.some(item => item.id === npc.quest?.requiredItemId);
      if (hasRequiredItem) {
        // Complete quest
        setCompletedQuests([...completedQuests, npc.id]);
        if (npc.quest.rewardItemId) {
          const reward: Item = {
            id: 'medal',
            name: '英雄勋章',
            icon: <Trophy className="w-6 h-6 text-yellow-500" />,
            description: '拯救阳光小镇的荣誉证明。'
          };
          setInventory([...inventory.filter(i => i.id !== npc.quest?.requiredItemId), reward]);
        }
        setActiveDialogue({ npc, index: -1 }); // Special index for completion text
        return;
      }
    }
    setActiveDialogue({ npc, index: 0 });
  };

  const collectItem = (item: Item) => {
    setInventory([...inventory, item]);
    // Remove item from scene (local state for this session)
    // In a real app, we'd manage scene items in state
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeDialogue) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') movePlayer(playerPosition - 5);
      if (e.key === 'ArrowRight' || e.key === 'd') movePlayer(playerPosition + 5);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerPosition, activeDialogue, currentSceneId]);

  return (
    <div className={`relative w-full h-screen overflow-hidden font-sans ${scene.background} transition-colors duration-700`}>
      {/* --- HUD / UI --- */}
      <div className="absolute top-6 left-6 z-50 flex items-center gap-4">
        <div className="bg-white/90 backdrop-blur-md p-3 rounded-2xl shadow-lg border border-white/20 flex items-center gap-3">
          <div className={`w-10 h-10 ${characterColor} rounded-full flex items-center justify-center text-white shadow-inner`}>
            <User size={20} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">探险家</h2>
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{scene.name}</p>
          </div>
        </div>
      </div>

      <div className="absolute top-6 right-6 z-50 flex gap-3">
        <button 
          onClick={() => setIsInventoryOpen(true)}
          className="bg-white/90 backdrop-blur-md p-3 rounded-2xl shadow-lg border border-white/20 hover:scale-105 transition-transform active:scale-95 cursor-pointer"
        >
          <Backpack className="text-slate-700" size={24} />
          {inventory.length > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-orange-500 text-white text-[10px] flex items-center justify-center rounded-full font-bold border-2 border-white">
              {inventory.length}
            </span>
          )}
        </button>
        <button className="bg-white/90 backdrop-blur-md p-3 rounded-2xl shadow-lg border border-white/20 hover:scale-105 transition-transform active:scale-95 cursor-pointer">
          <Settings className="text-slate-700" size={24} />
        </button>
      </div>

      {/* --- World Content --- */}
      <div className="relative w-full h-full flex flex-col justify-end pb-32">
        {/* Decorative Elements based on scene */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {currentSceneId === 'town' && (
            <>
              <div className="absolute bottom-40 left-[10%] w-32 h-48 bg-white/40 rounded-t-full border-x-4 border-t-4 border-white/20" />
              <div className="absolute bottom-40 left-[60%] w-40 h-64 bg-white/40 rounded-t-full border-x-4 border-t-4 border-white/20" />
            </>
          )}
          {currentSceneId === 'forest' && (
            <div className="absolute inset-0 flex justify-around items-end pb-32 opacity-20">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="w-24 h-64 bg-emerald-800 rounded-t-full" />
              ))}
            </div>
          )}
          {currentSceneId === 'beach' && (
            <div className="absolute bottom-32 left-0 w-full h-20 bg-blue-200/50 animate-pulse" />
          )}
        </div>

        {/* Ground */}
        <div className="absolute bottom-0 w-full h-32 bg-slate-800/10 border-t-2 border-slate-800/5" />

        {/* NPCs */}
        {scene.npcs.map((npc) => (
          <div 
            key={npc.id}
            className="absolute bottom-32 flex flex-col items-center cursor-pointer group z-20"
            style={{ left: `${npc.position}%` }}
            onClick={(e) => {
              e.stopPropagation();
              handleInteraction(npc);
            }}
          >
            <div className="mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-white px-3 py-1 rounded-full shadow-md text-xs font-bold text-slate-700">
              与 {npc.name} 交谈
            </div>
            <div className="text-5xl filter drop-shadow-lg transform group-hover:scale-110 transition-transform">
              {npc.avatar}
            </div>
          </div>
        ))}

        {/* Items on ground */}
        {scene.items.map((item) => (
          !inventory.some(i => i.id === item.id) && (
            <motion.div 
              key={item.id}
              initial={{ y: 0 }}
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="absolute bottom-36 cursor-pointer p-2 bg-white/80 rounded-full shadow-lg border border-white z-20"
              style={{ left: `${item.position}%` }}
              onClick={(e) => {
                e.stopPropagation();
                collectItem(item);
              }}
            >
              {item.icon}
            </motion.div>
          )
        ))}

        {/* Player Character */}
        <motion.div 
          className="absolute bottom-32 flex flex-col items-center z-40"
          animate={{ left: `${playerPosition}%` }}
          transition={{ type: 'spring', stiffness: 100, damping: 20 }}
        >
          <div className="relative">
            <div className={`w-16 h-20 ${characterColor} rounded-2xl shadow-xl border-4 border-white/30 flex flex-col items-center justify-center overflow-hidden`}>
              {/* Face */}
              <div className="flex gap-2 mt-2">
                <div className="w-2 h-2 bg-slate-900 rounded-full" />
                <div className="w-2 h-2 bg-slate-900 rounded-full" />
              </div>
              <div className="w-4 h-1 bg-slate-900/20 rounded-full mt-2" />
            </div>
            {/* Feet */}
            <div className="flex justify-around w-full mt-[-4px]">
              <div className="w-5 h-3 bg-slate-800 rounded-full" />
              <div className="w-5 h-3 bg-slate-800 rounded-full" />
            </div>
          </div>
        </motion.div>

        {/* Click to move overlay */}
        <div 
          className="absolute inset-0 z-10 cursor-crosshair"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const percentage = (x / rect.width) * 100;
            movePlayer(percentage);
          }}
        />
      </div>

      {/* --- Dialogue System --- */}
      <AnimatePresence>
        {activeDialogue && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2 w-full max-w-2xl z-50 px-6"
          >
            <div className="bg-white rounded-3xl shadow-2xl border-4 border-slate-100 p-6 flex gap-6 items-start">
              <div className="text-6xl bg-slate-50 p-4 rounded-2xl">
                {activeDialogue.npc.avatar}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-black text-slate-800 mb-1">{activeDialogue.npc.name}</h3>
                <p className="text-slate-600 leading-relaxed font-medium">
                  {activeDialogue.index === -1 
                    ? activeDialogue.npc.quest?.completionText 
                    : activeDialogue.npc.dialogue[activeDialogue.index]}
                </p>
                <div className="mt-4 flex justify-end">
                  {activeDialogue.index !== -1 && activeDialogue.index < activeDialogue.npc.dialogue.length - 1 ? (
                    <button 
                      onClick={() => setActiveDialogue({ ...activeDialogue, index: activeDialogue.index + 1 })}
                      className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-indigo-700 transition-colors flex items-center gap-2"
                    >
                      继续 <ChevronRight size={18} />
                    </button>
                  ) : (
                    <button 
                      onClick={() => setActiveDialogue(null)}
                      className="bg-slate-800 text-white px-6 py-2 rounded-xl font-bold hover:bg-slate-900 transition-colors"
                    >
                      关闭
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- Inventory Modal --- */}
      <AnimatePresence>
        {isInventoryOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white w-full max-w-md rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <Backpack className="text-indigo-600" size={28} />
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">背包</h2>
                </div>
                <button 
                  onClick={() => setIsInventoryOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-8">
                {inventory.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Compass className="text-slate-300" size={40} />
                    </div>
                    <p className="text-slate-400 font-medium">你的背包是空的。</p>
                    <p className="text-slate-400 text-sm">探索世界来寻找物品！</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    {inventory.map((item) => (
                      <div key={item.id} className="bg-slate-50 p-4 rounded-3xl border-2 border-transparent hover:border-indigo-100 transition-all group">
                        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm mb-3 group-hover:scale-110 transition-transform">
                          {item.icon}
                        </div>
                        <h4 className="font-bold text-slate-800 text-sm">{item.name}</h4>
                        <p className="text-[10px] text-slate-500 mt-1 leading-tight">{item.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-8 bg-slate-50/50">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">自定义探险家</h3>
                <div className="flex gap-3">
                  {['bg-indigo-500', 'bg-rose-500', 'bg-emerald-500', 'bg-amber-500'].map((color) => (
                    <button 
                      key={color}
                      onClick={() => setCharacterColor(color)}
                      className={`w-10 h-10 ${color} rounded-xl border-4 ${characterColor === color ? 'border-white ring-2 ring-indigo-600' : 'border-white shadow-sm'}`}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- Scene Navigation Hints --- */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-4 z-20">
        {scene.connections.left && (
          <div className="flex items-center gap-2 text-slate-400 font-bold text-xs bg-white/50 px-4 py-2 rounded-full backdrop-blur-sm">
            <ChevronLeft size={16} /> {SCENES[scene.connections.left].name}
          </div>
        )}
        <div className="w-1 h-1 bg-slate-300 rounded-full self-center" />
        {scene.connections.right && (
          <div className="flex items-center gap-2 text-slate-400 font-bold text-xs bg-white/50 px-4 py-2 rounded-full backdrop-blur-sm">
            {SCENES[scene.connections.right].name} <ChevronRight size={16} />
          </div>
        )}
      </div>

      {/* --- Quest Progress Toast --- */}
      <AnimatePresence>
        {completedQuests.length > 0 && (
          <motion.div 
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="absolute top-24 right-6 z-50 bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 border-2 border-emerald-400/50"
          >
            <CheckCircle2 size={20} />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">任务完成</p>
              <p className="font-black text-sm">阳光小镇的英雄</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
