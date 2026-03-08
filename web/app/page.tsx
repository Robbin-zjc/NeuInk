'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

// --- 1. 数据配置区 ---

const PAPERS_DATA = [
  { id: 'p1', title: 'Attention Is All You Need', author: 'Vaswani et al. (2017)', type: 'NLP', desc: 'Transformer的诞生，大模型的基石。' },
  { id: 'p2', title: 'Deep Residual Learning', author: 'He et al. (2015)', type: 'CV', desc: 'ResNet：让网络层数突破1000层。' },
  { id: 'p3', title: 'ImageNet (AlexNet)', author: 'Krizhevsky (2012)', type: 'CV', desc: '深度学习爆发的奇点。' },
  { id: 'p4', title: 'Computing Machinery', author: 'A. M. Turing (1950)', type: 'ORIGIN', desc: '机器能思考吗？图灵测试的提出。' },
  { id: 'p5', title: 'A Mathematical Theory', author: 'C.E. Shannon (1948)', type: 'INFO', desc: '信息论圣经，比特的定义。' },
  { id: 'p6', title: 'Generative Adversarial Nets', author: 'Goodfellow (2014)', type: 'GAN', desc: '左右互搏，生成对抗网络。' },
  { id: 'p7', title: 'BERT: Pre-training', author: 'Devlin et al. (2018)', type: 'NLP', desc: '双向Transformer，刷新11项纪录。' },
  { id: 'p8', title: 'AlphaGo', author: 'Silver et al. (2016)', type: 'RL', desc: '强化学习击败人类围棋冠军。' },
  { id: 'p9', title: 'YOLO: You Only Look Once', author: 'Redmon (2015)', type: 'CV', desc: '实时目标检测的里程碑。' },
  { id: 'p10', title: 'Adam Optimizer', author: 'Kingma & Ba (2014)', type: 'OPT', desc: '炼丹师最常用的优化器。' },
  { id: 'p11', title: 'Dropout', author: 'Srivastava (2014)', type: 'REG', desc: '简单粗暴但有效的防过拟合手段。' },
  { id: 'p12', title: 'LSTM Networks', author: 'Hochreiter (1997)', type: 'RNN', desc: '解决了RNN梯度消失的远古神作。' },
  { id: 'p13', title: 'Neocognitron', author: 'Fukushima (1980)', type: 'ORIGIN', desc: '卷积神经网络的雏形。' },
  { id: 'p14', title: 'Perceptrons', author: 'Minsky (1969)', type: 'AI_WINTER', desc: '指出感知机缺陷，导致第一次AI寒冬。' },
  { id: 'p15', title: 'Playing Atari with DRL', author: 'Mnih et al. (2013)', type: 'RL', desc: 'DeepMind 的成名之作。' },
  { id: 'p16', title: 'U-Net', author: 'Ronneberger (2015)', type: 'MED', desc: '医学图像分割的霸主。' },
  { id: 'p17', title: 'GPT-3: Few-Shot Learners', author: 'Brown et al. (2020)', type: 'LLM', desc: '大参数量的暴力美学，涌现现象。' },
  { id: 'p18', title: 'Word2Vec', author: 'Mikolov (2013)', type: 'NLP', desc: '词向量的经典之作。' },
  { id: 'p19', title: 'Mask R-CNN', author: 'He et al. (2017)', type: 'CV', desc: '实例分割的通用框架。' },
  { id: 'p20', title: 'Diffusion Models', author: 'Ho et al. (2020)', type: 'GEN', desc: '击败GAN，开启AI绘画时代。' },
];

const INITIAL_DANMAKU = [
  "导师在群里@你了", "这篇论文Idea被占了！", "正在Rebuttal...", "显存溢出 CUDA OOM",
  "什么时候毕业？", "这周组会你讲", "延毕警告", "头发越来越少了", "代码跑通了！(假的)",
  "Reviewer 2 说你缺乏创新", "我要去大厂搬砖", "学术垃圾生产中", "我想睡觉...", "咖啡续命",
  "NEUINK 实验室招人吗？", "这该死的 deadline", "求求你别报错了", "玄学调参", "又是通宵的一天"
];

const SCREEN_QUOTES = [
  "SYSTEM_READY...", "LOADING_HOPE...", "ERROR: SLEEP_NOT_FOUND",
  "COFFEE_LEVEL: CRITICAL", "SUBMITTING...", "NEUINK"
];

const FORTUNES = [
  "上上签：直接接收 (Accept)", "上签：小修 (Minor Revision)", "中平：审稿人心情不错",
  "下签：大修 (Major Revision)", "下下签：拒稿 (Reject)", "隐藏款：最佳论文奖",
  "建议：立刻去睡觉", "运势：今日宜写Bug", "神谕：再跑一次实验试试"
];

// ====== 吃什么池子 ======
const FOOD_POOLS: Array<{ category: string; items: string[] }> = [
  { category: '食堂', items: ['番茄鸡蛋面', '牛肉拉面', '麻辣香锅', '黄焖鸡米饭', '铁板饭', '水饺', '砂锅米线', '咖喱鸡饭'] },
  { category: '外卖', items: ['炸鸡+可乐', '轻食沙拉', '螺蛳粉', '麻辣烫', '寿司', '披萨', '烤肉拌饭', '煎饼果子'] },
  { category: '小西门', items: ['烤冷面', '肉夹馍', '烤鱿鱼', '臭豆腐', '炒酸奶', '鸡蛋灌饼', '章鱼小丸子', '奶茶+炸串'] },
  { category: '具体美食', items: ['酸菜鱼', '水煮牛肉', '麻婆豆腐', '宫保鸡丁', '回锅肉', '鱼香肉丝', '咖喱肥牛', '青椒肉丝盖饭'] },
];

const ADVISOR_QUOTES = [
  '“你这个实验不显著，先把图画好看点。”',
  '“写得像人话一点。”',
  '“再跑一组 ablation，今晚之前给我。”',
  '“你这叫 baseline 吗？这叫摆烂。”',
  '“不要解释，先给结果。”',
  '“相关工作不是堆引用，是讲故事。”',
  '“你是不是又改超参没记？”',
  '“你这不是创新，是改名。”',
  '“别急，先把问题定义清楚。”',
  '“你这曲线怎么这么平？像人生。”',
];

const REEL_KEYWORDS = [
  '多模态对齐', '领域泛化', '长上下文', '小样本学习', '鲁棒性', '可解释性',
  '生成式建模', '对比学习', '知识蒸馏', '因果推断', '图神经网络', '强化学习',
];

const REEL_METHODS = [
  '对比学习', '自监督预训练', '检索增强', '扩散模型', '贝叶斯优化', '元学习',
  '稀疏注意力', 'LoRA 微调', '不变性约束', '对抗训练', '一致性正则', '多任务学习',
];

const REEL_JOURNALS = ['NeurIPS', 'ICLR', 'ICML', 'ACL', 'CVPR', 'ECCV', 'AAAI', 'IJCAI'];

const DOI_POOL = [
  '10.48550/arXiv.1706.03762',
  '10.48550/arXiv.1810.04805',
  '10.48550/arXiv.2005.14165',
  '10.48550/arXiv.1312.5602',
  '10.48550/arXiv.1406.2661',
  '10.48550/arXiv.1609.04747',
  '10.48550/arXiv.1506.01497',
  '10.48550/arXiv.1412.6980',
  '10.48550/arXiv.2006.11239',
  '10.1038/nature14539',
];

// --- 2. 组件区 ---

const DanmakuLayer = ({ customList }: { customList: string[] }) => {
  const allDanmaku = [...INITIAL_DANMAKU, ...customList];

  return (
    <div className="fixed top-0 left-0 w-full h-full pointer-events-none z-[9999] overflow-hidden">
      {allDanmaku.map((text, i) => {
        const seed = text.charCodeAt(0) + i;
        const top = `${(seed * 7) % 75}%`;
        const duration = `${30 + (seed % 15)}s`;
        const delay = `${seed % 10}s`;

        const textLength = text.length;
        let fontSize = '20px';
        if (textLength <= 8) fontSize = seed % 2 === 0 ? '24px' : '32px';
        else if (textLength <= 12) fontSize = '20px';
        else fontSize = '16px';

        return (
          <div
            key={`${i}-${text}`}
            className="absolute whitespace-nowrap font-sans font-black danmaku-item pointer-events-auto cursor-help select-none"
            style={{
              top,
              left: '100%',
              fontSize,
              animationName: 'scrollLeft',
              animationDuration: duration,
              animationTimingFunction: 'linear',
              animationIterationCount: 'infinite',
              animationDelay: delay,
              color: '#ffffff',
              filter: 'drop-shadow(2px 2px 0px rgba(0,0,0,0.9))',
              whiteSpace: 'nowrap',
            }}
            title="弹幕：碰一下就会暂停"
          >
            {text}
          </div>
        );
      })}
    </div>
  );
};

const WoodenFish = ({ isHitting, toggleHit }: { isHitting: boolean; toggleHit: () => void }) => {
  const [showMerit, setShowMerit] = useState(false);
  const [hammerPosition, setHammerPosition] = useState({ rotate: 0, translateX: 0, translateY: 0 });
  const [fishScale, setFishScale] = useState(1);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // 初始化音频
  useEffect(() => {
    audioRef.current = new Audio('https://fish.leixf.cn/assets/video/sound.mp3');
    audioRef.current.volume = 0.5;
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleClick = () => {
    toggleHit();
    
    // 播放声音
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(e => console.error('Audio play failed:', e));
    }
    
    // 触发木槌敲击动画
    setHammerPosition({ rotate: -30, translateX: -5, translateY: 5 });
    
    // 触发木鱼缩放动画
    setFishScale(0.9);
    
    setTimeout(() => {
      setHammerPosition({ rotate: 0, translateX: 0, translateY: 0 });
      setFishScale(1.05);
    }, 100);
    
    setTimeout(() => {
      setFishScale(1);
    }, 200);
    
    // 显示功德+1
    setShowMerit(true);
    setTimeout(() => setShowMerit(false), 1000);
  };

  return (
    <div className="relative flex flex-col items-center group cursor-pointer select-none" onClick={handleClick}>
      {/* 功德+1 文字效果 */}
      {showMerit && (
        <div
          className="absolute -top-8 left-1/2 transform -translate-x-1/2 text-yellow-400 font-bold text-lg z-20"
          style={{
            animation: 'floatUp 1s ease-out forwards'
          }}
        >
          功德+1
        </div>
      )}
      
      {/* 木槌 */}
      <div
        className="absolute -top-6 -right-8 w-12 h-12 origin-bottom transition-transform duration-100 z-10"
        style={{
          transform: `rotate(${hammerPosition.rotate}deg) translateX(${hammerPosition.translateX - 20}px) translateY(${hammerPosition.translateY + 5}px)`,
        }}
      >
        <img
          src="https://fish.leixf.cn/assets/images/hammer.png"
          alt="木槌"
          className="w-full h-full object-contain drop-shadow-md"
        />
      </div>
      
      {/* 木鱼主体 */}
      <div
        className="relative w-20 h-20 transition-transform duration-100"
        style={{
          transform: `scale(${fishScale})`
        }}
      >
        <img
          src="https://fish.leixf.cn/assets/images/muyu.webp"
          alt="木鱼"
          className="w-full h-full object-contain drop-shadow-lg"
        />
      </div>
      
      {/* 底座 */}
      <div className="w-24 h-6 bg-gradient-to-b from-amber-800 to-amber-900 rounded-b-lg flex items-center justify-center shadow-md relative z-0 mt-1">
        <span className="text-[10px] text-yellow-200 font-serif">电子木鱼</span>
      </div>
      
      {/* 添加浮动动画的样式 */}
      <style jsx>{`
        @keyframes floatUp {
          0% {
            opacity: 1;
            transform: translate(-50%, 0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -30px) scale(1.5);
          }
        }
      `}</style>
    </div>
  );
};

type SlotMode = 'paper' | 'advisor' | 'food' | 'fortune';

function pickN<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  while (out.length < n && copy.length) {
    const i = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(i, 1)[0]);
  }
  return out;
}

function genAbstract200(keyword: string, method: string, venue: string) {
  const s1 = `本文围绕“${keyword}”提出一种基于${method}的统一框架，旨在缓解现有方法在分布偏移与标注稀缺场景下的性能退化。`;
  const s2 = `我们从表示学习与优化稳定性两方面给出动机：通过结构化约束提升可迁移特征，并引入轻量正则抑制训练振荡。`;
  const s3 = `在多个公开基准上，我们的方法在主要指标上取得一致提升，并在消融实验中验证关键模块的有效性。`;
  const s4 = `此外，我们提供误差分析与可视化，展示模型在困难样本上的改进模式。最终结果表明该方法具备良好的通用性，适合投稿${venue}。`;
  const text = (s1 + s2 + s3 + s4).replace(/\s+/g, '');
  return text.length > 230 ? text.slice(0, 230) + '…' : text;
}

// ====== 合并版老虎机：抽签 + 吃什么 + 导师语录 + 论文三滚轮 ======
const MegaSlot = ({ onDanmaku }: { onDanmaku?: (text: string) => void }) => {
  const [mode, setMode] = useState<SlotMode>('food');
  const [isSpinning, setIsSpinning] = useState(false);

  const [r1, setR1] = useState('—');
  const [r2, setR2] = useState('—');
  const [r3, setR3] = useState('—');

  const [output, setOutput] = useState('选择“抽什么”，然后拉一下。');
  const [dois, setDois] = useState<string[]>([]);
  const lastPaperDoisRef = useRef<string[]>([]);

  const foodCats = useMemo(() => FOOD_POOLS.map(p => p.category), []);
  const foodTaste = useMemo(() => ['清淡', '重口', '微辣', '爆辣', '甜口', '碳水爆炸', '高蛋白', '随机玄学'], []);

  useEffect(() => {
    setIsSpinning(false);
    setDois([]);
    lastPaperDoisRef.current = [];
    setR1('—'); setR2('—'); setR3('—');

    if (mode === 'food') setOutput('模式：今天吃什么（食堂/外卖/小西门/具体美食）');
    if (mode === 'fortune') setOutput('模式：抽签（人生也需要一点随机）');
    if (mode === 'advisor') setOutput('模式：导师语录（抗压训练）');
    if (mode === 'paper') setOutput('模式：关键词×方法×期刊（写不出 intro 就拉一下）');
  }, [mode]);

  const spin = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setDois([]);
    lastPaperDoisRef.current = [];

    // ===== 抽签 =====
    if (mode === 'fortune') {
      let tick = 0;
      const timer = setInterval(() => {
        tick++;
        const f = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
        setR1('抽'); setR2('签'); setR3('中');
        setOutput(f);
        if (tick > 16) {
          clearInterval(timer);
          setIsSpinning(false);
          const finalF = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
          setOutput(finalF);
          onDanmaku?.(`🧧 抽签：${finalF.slice(0, 12)}...`);
        }
      }, 80);
      return;
    }

    // ===== 今天吃什么 =====
    if (mode === 'food') {
      let tick = 0;
      const timer = setInterval(() => {
        tick++;
        const cat = foodCats[Math.floor(Math.random() * foodCats.length)];
        const items = FOOD_POOLS.find(p => p.category === cat)?.items ?? [];
        const item = items[Math.floor(Math.random() * Math.max(1, items.length))] ?? '空气';
        const taste = foodTaste[Math.floor(Math.random() * foodTaste.length)];
        setR1(cat); setR2(item); setR3(taste);
        setOutput(`🍜 ${cat} · ${item}（${taste}）`);
        if (tick > 22) {
          clearInterval(timer);
          setIsSpinning(false);
          const cat2 = foodCats[Math.floor(Math.random() * foodCats.length)];
          const items2 = FOOD_POOLS.find(p => p.category === cat2)?.items ?? [];
          const item2 = items2[Math.floor(Math.random() * Math.max(1, items2.length))] ?? '空气';
          const taste2 = foodTaste[Math.floor(Math.random() * foodTaste.length)];
          setR1(cat2); setR2(item2); setR3(taste2);
          const final = `🍜 今天吃：${cat2} · ${item2}（${taste2}）`;
          setOutput(final);
          onDanmaku?.(final);
        }
      }, 70);
      return;
    }

    // ===== 导师语录 =====
    if (mode === 'advisor') {
      let tick = 0;
      const timer = setInterval(() => {
        tick++;
        const q = ADVISOR_QUOTES[Math.floor(Math.random() * ADVISOR_QUOTES.length)];
        setR1('导'); setR2('师'); setR3('语');
        setOutput(q);
        if (tick > 18) {
          clearInterval(timer);
          setIsSpinning(false);
          const finalQ = ADVISOR_QUOTES[Math.floor(Math.random() * ADVISOR_QUOTES.length)];
          setOutput(finalQ);
          onDanmaku?.(`🧑‍🏫 ${finalQ.slice(0, 14)}...`);
        }
      }, 70);
      return;
    }

    // ===== 论文三滚轮 =====
    let tick = 0;
    const timer = setInterval(() => {
      tick++;
      const a = REEL_KEYWORDS[Math.floor(Math.random() * REEL_KEYWORDS.length)];
      const b = REEL_METHODS[Math.floor(Math.random() * REEL_METHODS.length)];
      const c = REEL_JOURNALS[Math.floor(Math.random() * REEL_JOURNALS.length)];
      setR1(a); setR2(b); setR3(c);

      if (tick > 26) {
        clearInterval(timer);
        const A = REEL_KEYWORDS[Math.floor(Math.random() * REEL_KEYWORDS.length)];
        const B = REEL_METHODS[Math.floor(Math.random() * REEL_METHODS.length)];
        const C = REEL_JOURNALS[Math.floor(Math.random() * REEL_JOURNALS.length)];
        setR1(A); setR2(B); setR3(C);

        const abs = genAbstract200(A, B, C);
        const pickedDois = pickN(DOI_POOL, 3);
        setDois(pickedDois);
        lastPaperDoisRef.current = pickedDois;

        setOutput(
          `【组合】${A} + ${B} + ${C}\n\n` +
          `【ABSTRACT ~200字】\n${abs}\n\n` +
          `【DOI x3】\n- ${pickedDois[0]}\n- ${pickedDois[1]}\n- ${pickedDois[2]}`
        );

        setIsSpinning(false);
        onDanmaku?.(`🎰 论文组合：${A}+${B}+${C}`);
      }
    }, 60);
  };

  const feelingLucky = () => {
    // 不提供 Sci-Hub 跳转；改为 doi.org（合法）
    const first = lastPaperDoisRef.current?.[0];
    if (!first) return;
    window.open(`https://doi.org/${encodeURIComponent(first)}`, '_blank', 'noopener,noreferrer');
  };

  const ModeButton = ({ m, label }: { m: SlotMode; label: string }) => {
    const active = mode === m;
    return (
      <button
        onClick={() => setMode(m)}
        className={`text-[10px] px-2 py-1 rounded border ${active ? 'bg-green-900 border-green-700 text-green-100' : 'bg-[#111] border-[#333] text-gray-300 hover:bg-[#1a1a1a]'
          }`}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="flex-1 min-h-0 bg-gradient-to-b from-[#4a0404] to-[#2a0202] p-4 rounded-lg border-2 border-[#5a1414] shadow-2xl relative flex flex-col overflow-hidden">
      <div className="absolute top-2 left-2 w-2 h-2 bg-[#111] rounded-full shadow-[inset_0_0_2px_gray]"></div>
      <div className="absolute top-2 right-2 w-2 h-2 bg-[#111] rounded-full shadow-[inset_0_0_2px_gray]"></div>

      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-xs text-gray-200 font-black">SLOT·WHAT_TO_DRAW</div>
          <div className="text-[10px] text-gray-300">一个老虎机，切换抽什么：抽签 / 吃什么 / 导师语录 / 论文组合</div>
        </div>
      </div>

      {/* mode switch */}
      <div className="flex flex-wrap gap-2 mb-3">
        <ModeButton m="food" label="今天吃什么" />
        <ModeButton m="fortune" label="抽签" />
        <ModeButton m="advisor" label="导师语录" />
        <ModeButton m="paper" label="论文组合" />
      </div>

      {/* reels */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <div className="bg-black border border-gray-700 rounded p-2 text-center">
          <div className="text-[9px] text-gray-500 mb-1">REEL_1</div>
          <div className="text-sm font-black text-yellow-400">{r1}</div>
        </div>
        <div className="bg-black border border-gray-700 rounded p-2 text-center">
          <div className="text-[9px] text-gray-500 mb-1">REEL_2</div>
          <div className="text-sm font-black text-yellow-400">{r2}</div>
        </div>
        <div className="bg-black border border-gray-700 rounded p-2 text-center">
          <div className="text-[9px] text-gray-500 mb-1">REEL_3</div>
          <div className="text-sm font-black text-yellow-400">{r3}</div>
        </div>
      </div>

      {/* actions */}
      <div className="flex gap-2 mb-3">
        <button
          onClick={spin}
          disabled={isSpinning}
          className="flex-1 bg-[#ccaa00] hover:bg-[#eebb00] text-[#4a0404] font-black py-3 rounded border-b-4 border-[#886600] active:border-b-0 active:translate-y-1 transition-all disabled:opacity-60"
        >
          {isSpinning ? '...' : '拉 一 下'}
        </button>

        <button
          onClick={feelingLucky}
          disabled={mode !== 'paper' || dois.length === 0}
          className="px-3 bg-[#2d1b6b] hover:bg-[#3a2388] text-white text-xs font-bold rounded border border-black/60 disabled:opacity-40"
          title="合法入口：打开 doi.org（仅论文组合模式有用）"
        >
          I’m feeling lucky
        </button>
      </div>

      {/* output (不让右侧滚动，所以这里限制高度，最多显示；内容尽量短) */}
      <div className="flex-1 min-h-0 bg-black/50 border border-gray-700 rounded p-3 overflow-hidden">
        <div className="text-[10px] text-gray-400 mb-1">OUTPUT</div>
        <pre className="text-[11px] text-gray-200 whitespace-pre-wrap leading-relaxed overflow-hidden">
          {output}
        </pre>
        {mode === 'paper' && (
          <div className="text-[10px] text-gray-400 mt-2">
            注：不提供 Sci-Hub 跳转；lucky 打开 doi.org。
          </div>
        )}
      </div>
    </div>
  );
};

// --- 3. 主页面 ---

export default function NeuinkPage() {
  const [activePaper, setActivePaper] = useState<typeof PAPERS_DATA[0] | null>(null);
  const [monitorText, setMonitorText] = useState("NEUINK");
  const [sanity, setSanity] = useState(100);
  const [isHitting, setIsHitting] = useState(false);
  const [showAuthorCard, setShowAuthorCard] = useState(false);
  const [danmakuInput, setDanmakuInput] = useState("");
  const [userDanmaku, setUserDanmaku] = useState<string[]>([]);
  const [paperPositions, setPaperPositions] = useState<{ top: string; left: string; rotate: string }[]>([]);

  useEffect(() => {
    const positions = PAPERS_DATA.map(() => {
      const randomX = (Math.random() + Math.random()) / 2;
      const randomY = (Math.random() + Math.random() + Math.random()) / 3;
      const left = `${15 + randomX * 60}%`;
      const top = `${10 + randomY * 70}%`;
      const rotate = `${Math.random() * 60 - 30}deg`;
      return { top, left, rotate };
    });
    setPaperPositions(positions);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setMonitorText(() => {
        if (Math.random() > 0.7) return "NEUINK";
        return SCREEN_QUOTES[Math.floor(Math.random() * SCREEN_QUOTES.length)];
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSanity((prev) => Math.max(0, prev - (isHitting ? 0.02 : 0.1)));
    }, 100);
    return () => clearInterval(timer);
  }, [isHitting]);

  const sendDanmaku = () => {
    if (!danmakuInput.trim()) return;
    setUserDanmaku((prev) => [...prev, danmakuInput]);
    setDanmakuInput("");
  };

  const pushDanmaku = (text: string) => {
    setUserDanmaku((prev) => [...prev, text].slice(-40));
  };

  return (
    <div className="h-full bg-[#0d0d0d] text-gray-200 font-mono overflow-hidden relative selection:bg-red-900 selection:text-white">
      <style jsx global>{`
        @keyframes scrollLeft {
          from { transform: translateX(100vw); }
          to { transform: translateX(-100vw); }
        }
        .danmaku-item:hover {
          animation-play-state: paused !important;
          z-index: 10000;
          color: #4ade80 !important;
          filter: drop-shadow(0 0 5px #4ade80) !important;
        }
        @keyframes smoke {
          0% { transform: translateY(0) scale(1); opacity: 0.5; }
          100% { transform: translateY(-40px) scale(2); opacity: 0; }
        }
        @keyframes paperExpand {
          0% { opacity: 0; transform: scale(0.1) rotate(10deg); }
          60% { opacity: 1; transform: scale(1.02) rotate(-2deg); }
          100% { opacity: 1; transform: scale(1) rotate(0deg); }
        }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      <div
        className="fixed inset-0 opacity-[0.05] pointer-events-none z-0 mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/200/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}
      />

      <DanmakuLayer customList={userDanmaku} />

      {/* 关键：右侧不滚动 + 上下对齐：去掉右侧 pt/pb/overflow-y-auto；两列都 h-full min-h-0 */}
      <main className="relative z-10 container mx-auto h-full p-2 md:p-6 flex flex-col md:flex-row gap-6 min-h-0 items-stretch">
        {/* 左侧 */}
        <div className="flex-1 h-full min-h-0 bg-[#181818] rounded-xl border-2 border-[#2a2a2a] shadow-inner overflow-hidden flex flex-col group">
          <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-black rounded-full opacity-20 blur-3xl pointer-events-none"></div>

          <div className="flex-1 relative overflow-y-auto overflow-x-hidden scrollbar-hide cursor-grab active:cursor-grabbing min-h-0">
            <div className="w-full h-[1200px] relative min-h-full">
              {paperPositions.length > 0 &&
                PAPERS_DATA.map((paper, index) => {
                  const pos = paperPositions[index];
                  return (
                    <div
                      key={paper.id}
                      onClick={() => setActivePaper(paper)}
                      style={{
                        top: pos.top,
                        left: pos.left,
                        transform: `translate(-50%, -50%) rotate(${pos.rotate})`,
                      }}
                      className={`
                        absolute w-[200px] h-[280px] p-5 flex flex-col
                        bg-[#f4f1ea] text-gray-900 shadow-md 
                        transition-all duration-300 ease-out origin-center
                        hover:z-50 hover:scale-125 hover:rotate-0 hover:shadow-[0_20px_50px_rgba(0,0,0,0.8)]
                        cursor-pointer border border-[#dcdcdc]
                      `}
                    >
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-10 bg-white/60 shadow-sm rotate-2"></div>
                      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')] opacity-50 pointer-events-none"></div>

                      <div className="relative z-10 h-full flex flex-col">
                        <div className="text-[9px] font-bold text-gray-400 mb-2 border-b border-gray-300 pb-1 flex justify-between">
                          <span>{paper.type}</span>
                          <span>#{index + 1}</span>
                        </div>
                        <h3 className="font-serif font-black text-lg leading-tight mb-2 line-clamp-3 text-[#222]">
                          {paper.title}
                        </h3>
                        <p className="text-[10px] italic text-gray-600 mb-2">{paper.author}</p>
                        <div className="mt-auto space-y-2 opacity-20">
                          {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="h-1 bg-black rounded w-full"></div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* 右侧：不滚动、上下对齐 */}
        <div className="w-full md:w-[380px] h-full min-h-0 flex flex-col gap-5 shrink-0 overflow-hidden">
          {/* 复古电脑 */}
          <div className="relative bg-[#222] p-4 rounded-lg border-t-2 border-l-2 border-[#444] border-b-4 border-r-4 border-black shadow-xl">
            <div
              onClick={() => setShowAuthorCard(true)}
              className="absolute -right-3 top-8 w-20 h-20 bg-[#ffeb3b] shadow-md rotate-3 hover:rotate-0 transition-transform cursor-pointer z-20 flex items-center justify-center border-b border-r border-[#e0c000]"
            >
              <div className="text-center">
                <p className="text-black font-bold text-[10px] leading-tight">
                  联系作者<br />Sugr
                </p>
                <div className="w-full h-px bg-black/10 my-1"></div>
                <p className="text-[8px] text-black">CLICK ME</p>
              </div>
            </div>

            <div className="relative h-36 bg-[#080808] rounded border-[3px] border-[#333] shadow-[inset_0_0_20px_black] flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] pointer-events-none z-10 opacity-30"></div>
              <div className="text-green-500 font-mono text-center px-4">
                <div className="text-xl font-bold drop-shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse">
                  {monitorText}
                </div>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between px-1">
              <span className="text-[10px] text-gray-600 font-bold">NEUINK_TERMINAL</span>
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></div>
                <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full"></div>
              </div>
            </div>
          </div>

          {/* SAN + 香炉 + 弹幕 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#1a1a1a] p-3 rounded border border-[#333] col-span-2">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>SANITY_GAUGE</span>
                <span className={sanity < 30 ? 'text-red-500 animate-bounce' : 'text-green-500'}>
                  {Math.floor(sanity)}%
                </span>
              </div>
              <div className="h-3 w-full bg-black rounded-full overflow-hidden border border-gray-600">
                <div
                  className={`h-full transition-all duration-300 ${sanity < 30 ? 'bg-red-600' : sanity < 70 ? 'bg-yellow-500' : 'bg-green-600'}`}
                  style={{ width: `${sanity}%` }}
                />
              </div>
              <button
                onClick={() => setSanity((s) => Math.min(s + 20, 100))}
                className="mt-2 w-full text-[10px] bg-[#333] hover:bg-[#444] text-white py-2 rounded border-b-2 border-black active:translate-y-px active:border-b-0"
              >
                DRINK_COFFEE
              </button>
            </div>

            <div className="bg-[#1a1a1a] p-2 rounded border border-[#333] flex flex-col items-center justify-center">
              <WoodenFish isHitting={isHitting} toggleHit={() => setIsHitting(!isHitting)} />
            </div>

            <div className="bg-[#1a1a1a] p-2 rounded border border-[#333] flex flex-col gap-2">
              <input
                type="text"
                maxLength={15}
                placeholder="发送弹幕..."
                value={danmakuInput}
                onChange={(e) => setDanmakuInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendDanmaku()}
                className="w-full bg-black text-white text-[10px] p-2 border border-gray-700 outline-none focus:border-green-500 rounded"
              />
              <button
                onClick={sendDanmaku}
                className="w-full bg-blue-900 hover:bg-blue-800 text-[10px] text-white py-1 rounded font-bold transition-colors"
              >
                SEND_MSG
              </button>
            </div>
          </div>

          {/* 合并后的老虎机：占满剩余高度（右侧不滚动） */}
          <MegaSlot onDanmaku={pushDanmaku} />
        </div>
      </main>

      {/* === 模态框区 === */}
      {activePaper && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-[fadeIn_0.3s]">
          <div className="bg-[#fcfbf9] text-gray-900 w-full max-w-4xl h-[90vh] rounded-sm shadow-2xl overflow-hidden flex flex-col relative animate-[paperExpand_0.4s_cubic-bezier(0.19,1,0.22,1)_forwards]">
            <div className="absolute inset-0 opacity-20 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')]"></div>

            <button
              onClick={() => setActivePaper(null)}
              className="absolute top-6 right-6 z-20 w-10 h-10 rounded-full bg-gray-200 hover:bg-red-500 hover:text-white text-gray-600 flex items-center justify-center transition-all font-bold text-lg shadow-md"
            >
              ✕
            </button>

            <div className="flex-1 overflow-y-auto p-10 md:p-16">
              <div className="max-w-3xl mx-auto">
                <div className="text-center mb-10 border-b-2 border-black pb-6">
                  <div className="inline-block border border-black px-2 py-0.5 text-xs font-bold mb-4 tracking-widest uppercase">
                    NEUINK CONFIDENTIAL // {activePaper.type}
                  </div>
                  <h2 className="text-4xl md:text-6xl font-black mb-4 leading-none tracking-tighter">
                    {activePaper.title}
                  </h2>
                  <p className="font-serif italic text-xl text-gray-500">{activePaper.author}</p>
                </div>

                <div className="prose prose-lg mx-auto text-gray-800 font-serif leading-loose">
                  <p className="font-bold text-xl mb-2">[ABSTRACT]</p>
                  <p className="bg-[#f0f0f0] p-6 rounded border-l-4 border-black italic mb-8 relative">
                    <span className="absolute -top-4 -left-2 text-6xl text-gray-300 font-black">“</span>
                    {activePaper.desc}
                  </p>
                  <div className="my-8 flex justify-center">
                    <div className="w-32 h-1 bg-black rounded"></div>
                  </div>
                  <p>
                    Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam,
                    quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
                  </p>
                </div>
              </div>
            </div>

            <div className="h-4 bg-[repeating-linear-gradient(45deg,#000,#000_10px,#fff_10px,#fff_20px)] opacity-10"></div>
          </div>
        </div>
      )}

      {showAuthorCard && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowAuthorCard(false)}
        >
          <div
            className="bg-white p-8 w-80 transform rotate-2 shadow-[0_0_50px_rgba(255,255,255,0.2)] relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-20 h-8 bg-red-500/30 rotate-[-2deg]"></div>
            <h2 className="text-3xl font-black text-gray-900 mb-1">Sugr</h2>
            <p className="text-sm text-gray-500 font-mono mb-6">Full Stack Developer</p>
            <div className="space-y-4 font-mono text-sm border-t-2 border-gray-200 pt-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">PHONE</span>
                <span className="font-bold bg-gray-100 px-2">15714149025</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">STATUS</span>
                <span className="text-green-600 font-bold animate-pulse">● ONLINE</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
