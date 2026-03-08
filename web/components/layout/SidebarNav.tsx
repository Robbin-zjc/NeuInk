'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronUpIcon,
  LogInIcon,
  LogOutIcon,
  HomeIcon,
  LibraryIcon,
  FolderIcon,
  Settings2Icon,
  BookmarkIcon,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { getAllPageConfigs, PageType } from '@/types/pages';
import { UserRole } from '@/features/users/domain/models';
import { cn } from '@/lib/utils';
// =======================
// Skeuo Theme Tokens (Light)
// =======================

// 背景：浅色皮革/纸质 + 内凹阴影
const LeatherTexture =
  "bg-[#f6f4ef] bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')] shadow-[inset_-6px_0_18px_rgba(0,0,0,0.08)] border-r border-[#e6e0d6]";

// 小纸张纹理（用于激活态）
const PaperTexture = "bg-[url('https://www.transparenttextures.com/patterns/paper.png')]";

// 木纹/卡纸纹理（用于卡片）
const CardboardTexture = "bg-[url('https://www.transparenttextures.com/patterns/cardboard.png')]";

// “金属铭牌”质感 - 改成浅金属/香槟金
const MetalPlate =
  "bg-[#f2efe8] border border-[#e1d9cc] shadow-[0_6px_16px_rgba(0,0,0,0.10),inset_0_1px_1px_rgba(255,255,255,0.65)] relative overflow-hidden";

// =======================
// Small helpers
// =======================

type NavVariant = 'desk' | 'drawer' | 'shelf' | 'tool' | 'default';

function getVariantByPageType(pageType: PageType): NavVariant {
  switch (pageType) {
    case PageType.HOME:
      return 'desk';
    case PageType.PERSONAL_LIBRARY:
      return 'drawer';
    case PageType.PUBLIC_LIBRARY:
      return 'shelf';
    case PageType.SETTINGS:
      return 'tool';
    default:
      return 'default';
  }
}

function getFallbackIconByVariant(variant: NavVariant) {
  switch (variant) {
    case 'desk':
      return HomeIcon;
    case 'drawer':
      return FolderIcon;
    case 'shelf':
      return LibraryIcon;
    case 'tool':
      return Settings2Icon;
    default:
      return BookmarkIcon;
  }
}

// 拟物音效 Hook
function useSkeuoSounds() {
  const clickRef = useRef<HTMLAudioElement | null>(null);
  const slideRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    clickRef.current = null;
    slideRef.current = null;
  }, []);

  const playClick = () => {
    try {
      clickRef.current?.currentTime && (clickRef.current.currentTime = 0);
      void clickRef.current?.play();
    } catch {
      // ignore
    }
  };

  const playSlide = () => {
    try {
      slideRef.current?.currentTime && (slideRef.current.currentTime = 0);
      void slideRef.current?.play();
    } catch {
      // ignore
    }
  };

  return { playClick, playSlide };
}

// =======================
// Skeuomorphic Nav Item
// =======================

const SkeuoNavItem = ({
  isActive,
  onClick,
  icon: IconProp,
  label,
  variant,
  accentColor,
}: {
  isActive: boolean;
  onClick: () => void;
  icon?: any;
  label: string;
  variant: NavVariant;
  accentColor: string;
}) => {
  const Icon = IconProp ?? getFallbackIconByVariant(variant);

  return (
    <button
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'group relative w-full h-14 mb-3 flex items-center px-4 transition-all duration-200 ease-out select-none',
        'rounded-lg overflow-hidden',
        // 统一边框
        'border border-black/40',
        
        // --- 样式逻辑 ---
        isActive
          ? cn(
              // 选中态：模拟“嵌入式”纸张
              'bg-[#e8e6e1] translate-y-px',
              'shadow-[inset_0_2px_6px_rgba(0,0,0,0.4),0_1px_0_rgba(255,255,255,0.1)]'
            )
            : cn(
              // 未选中态：浅色浮起卡片
              'bg-[#ffffff]/80 hover:bg-[#ffffff]',
              'shadow-[0_6px_14px_rgba(0,0,0,0.10),inset_0_1px_0_rgba(255,255,255,0.9)]',
              'hover:-translate-y-px hover:shadow-[0_10px_18px_rgba(0,0,0,0.12)]',
              'active:translate-y-px active:shadow-[inset_0_2px_6px_rgba(0,0,0,0.12)]'
            ),
            
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]/60 focus-visible:ring-offset-0'
      )}
    >
      {/* 左侧分类色条 */}
      <div
        className={cn(
          'absolute left-0 top-0 bottom-0 w-1.5 transition-colors',
          isActive ? accentColor : 'bg-[#555] group-hover:bg-[#777]'
        )}
      />

      {/* 纸张纹理（仅选中时可见） */}
      {isActive && <div className={cn('absolute inset-0 opacity-[0.08] pointer-events-none', PaperTexture)} />}

      {/* 内容容器 */}
      <div className="relative z-10 flex items-center w-full min-w-0">
        {/* 图标容器 */}
        <div
          className={cn(
            'mr-3 p-1.5 rounded-full shrink-0 transition-colors duration-200',
            isActive 
              ? 'text-[#2b2b2b] bg-[#d1cfca] shadow-[inset_0_1px_2px_rgba(0,0,0,0.2)]'
              : 'text-[#6b6b6b] bg-[#f0ede6] shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)] group-hover:text-[#1a1a1a]'
            )}
        >
          <Icon className="h-4 w-4" />
        </div>

        {/* 标题文字 */}
        <span
          className={cn(
            'font-medium tracking-wide text-sm truncate transition-colors',
            isActive
              ? 'text-[#1a1a1a] drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]'
              : 'text-[#3a3a3a] drop-shadow-[0_1px_0_rgba(255,255,255,0.65)] group-hover:text-[#111]'
            )}
        >
          {label}
        </span>

        {/* 选中态：右侧微型指示灯 */}
        {isActive && (
          <div className="ml-auto flex items-center justify-center">
            <div className="w-3 h-3 rounded-full bg-[#d1cfca] shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] flex items-center justify-center">
              <div className={cn("w-1.5 h-1.5 rounded-full shadow-[0_0_4px_rgba(255,255,255,0.8)]", accentColor.replace('bg-', 'bg-'))} />
            </div>
          </div>
        )}
      </div>

      {/* 顶部高光 */}
      {!isActive && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-black/5 opacity-60" />

      )}
    </button>
  );
};

// =======================
// User ID Card (借书证/工牌)
// =======================

const UserIdCard = ({
  user,
  onClick,
  onLogin,
}: {
  user: any;
  onClick?: () => void;
  onLogin?: () => void;
}) => {
  if (!user) {
    return (
      <button
        onClick={onLogin}
        className={cn(
          'w-full h-16 rounded-md flex items-center justify-center space-x-2 transition-transform',
          'active:scale-95',
          'bg-[#e8e6e1] border border-[#d1cfca]',
          'shadow-[0_3px_10px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.9)]'
        )}
      >
        <div className="p-1.5 bg-[#d9534f] rounded-full text-white shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)]">
          <LogInIcon className="h-4 w-4" />
        </div>
        <span className="text-[#2b2b2b] font-black text-sm tracking-wider drop-shadow-[0_1px_0_rgba(255,255,255,1)]">
          LOGIN / 登录
        </span>
      </button>
    );
  }

  return (
    <div
      onClick={onClick}
      className={cn(
        'relative w-full p-2 rounded-lg cursor-pointer transition-transform active:scale-[0.985] select-none',
        'bg-[#f0f0f0] border border-[#cfcfcf]',
        'shadow-[0_6px_14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,1)]',
        CardboardTexture
      )}
    >
      <div className="absolute top-1 left-1/2 -translate-x-1/2 w-10 h-2 bg-[#1f1f1f] rounded-full shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)] opacity-15" />
      <div className="pointer-events-none absolute inset-0 rounded-lg bg-linear-to-br from-white/18 via-transparent to-transparent opacity-70" />

      <div className="flex items-center mt-1 relative">
        <div className="relative shrink-0">
          <div className="h-10 w-10 bg-white p-0.5 shadow-[0_1px_4px_rgba(0,0,0,0.35)] -rotate-3">
            <Avatar className="h-full w-full rounded-none">
              <AvatarImage src={user.profile.avatar_url} />
              <AvatarFallback className="rounded-none bg-[#ddd] text-[#555]">
                {user.username?.[0]}
              </AvatarFallback>
            </Avatar>
          </div>
          <div className="absolute -top-1 left-2 w-5 h-2 bg-[#ffffff80] -rotate-6 backdrop-blur-[1px] shadow-sm" />
        </div>

        <div className="flex-1 min-w-0 ml-3">
          <p className="text-sm font-black text-[#2b2b2b] font-serif tracking-tight truncate">
            {user.profile.nickname || user.username}
          </p>
          <div className="flex items-center mt-0.5">
            <span className="text-[10px] uppercase bg-[#2b2b2b] text-[#f0f0f0] px-1.5 py-0.5 rounded-[2px] font-mono shadow-sm">
              {user.role === UserRole.SYSTEM_ADMIN ? 'ADMIN' : 'READER'}
            </span>
            <span className="ml-2 text-[10px] text-[#6b6b6b] font-mono truncate">
              {user?.profile?.email || ''}
            </span>
          </div>
        </div>
        <ChevronUpIcon className="ml-auto h-4 w-4 text-[#777]" />
      </div>
    </div>
  );
};

// =======================
// Sidebar
// =======================

const SidebarNav: React.FC = () => {
  const router = useRouter();
  const { openTab, getActiveTab, setTabLoading } = useApp();
  const { user, logout } = useAuth();
  const { openLoginModal } = useLoginModal();
  const { playClick, playSlide } = useSkeuoSounds();

  const allMenuItems = getAllPageConfigs();

  const menuItems = useMemo(() => {
    return allMenuItems.filter((item) => {
      if (item.id === PageType.PROFILE) return false;
      if (item.id === PageType.USER_MANAGEMENT) return user && user.role === UserRole.SYSTEM_ADMIN;
      if (item.id === PageType.PUBLIC_PAPER_DETAIL || item.id === PageType.USER_PAPER_DETAIL) return false;
      if (item.id === PageType.PUBLIC_PAPER_PARSE_REVIEW || item.id === PageType.USER_PAPER_PARSE_REVIEW) return false;
      return true;
    });
  }, [allMenuItems, user]);

  const activeTab = getActiveTab();

  const handleMenuClick = (pageType: PageType, path: string) => {
    const variant = getVariantByPageType(pageType);
    if (variant === 'drawer' || variant === 'shelf') playSlide();
    else playClick();

    setTabLoading(pageType);
    openTab(pageType);
    router.push(path);
  };

  const handleLoginClick = () => {
    playClick();
    openLoginModal({ onSuccess: () => {} });
  };

  const handleLogout = () => {
    playClick();
    logout();
  };

  const accentByVariant: Record<NavVariant, string> = {
    desk: 'bg-[#d4af37]', // 金色
    drawer: 'bg-[#d9534f]', // 红色
    shelf: 'bg-[#5cb85c]', // 绿色
    tool: 'bg-[#5bc0de]', // 蓝色
    default: 'bg-[#888]',
  };

  return (
    <div className={cn('flex flex-col h-full w-full', LeatherTexture)}>
      {/* Header: NEUINK 品牌铭牌 */}
      <SidebarHeader className="pt-6 pb-4 px-4 z-20">
        <div className={cn('relative rounded-md p-4 flex items-center justify-center', MetalPlate)}>
          
          {/* 螺丝钉：四角固定，增加工业真实感 */}
          {['tl', 'tr', 'bl', 'br'].map((pos) => (
            <div
              key={pos}
              className={cn(
                'absolute w-1.5 h-1.5 rounded-full bg-[#2a2a2a]',
                'shadow-[inset_0_1px_1px_rgba(0,0,0,1),0_1px_0_rgba(255,255,255,0.1)]',
                pos === 'tl' && 'top-1.5 left-1.5',
                pos === 'tr' && 'top-1.5 right-1.5',
                pos === 'bl' && 'bottom-1.5 left-1.5',
                pos === 'br' && 'bottom-1.5 right-1.5'
              )}
            >
              {/* 螺丝十字纹路 */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-px bg-black" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-full w-px bg-black" />
            </div>
          ))}

          {/* NEUINK 品牌名：金色衬线体，仿佛蚀刻在金属板上 */}
          <h1 className="relative z-10 text-2xl font-black tracking-[0.2em] text-[#2b2b2b] font-serif drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
  NEUINK
</h1>


          {/* 金属拉丝/高光效果层 */}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-tr from-transparent via-white/5 to-transparent opacity-40" />
        </div>
      </SidebarHeader>

      {/* Content: 菜单列表 */}
      <SidebarContent className="px-3 py-2 scrollbar-none">
        <SidebarMenu>
          {menuItems.map((item) => {
            const variant = getVariantByPageType(item.id);
            const accent = accentByVariant[variant];

            return (
              <SidebarMenuItem key={item.id}>
                <SkeuoNavItem
                  isActive={activeTab === item.id}
                  onClick={() => handleMenuClick(item.id, item.path)}
                  icon={item.icon}
                  label={item.title}
                  variant={variant}
                  accentColor={accent}
                />
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>

      {/* Footer: 卡槽区域 */}
      <SidebarFooter className="p-4 bg-[#f3f0ea] shadow-[inset_0_6px_14px_rgba(0,0,0,0.08)] border-t border-[#e6e0d6]"
      >
        <div className="mb-3 h-2 w-full rounded-full bg-[#e9e4da] border border-black/5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)] opacity-90" />


        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div>
                <UserIdCard user={user} />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              className={cn(
                'w-56 p-1 rounded-sm',
                'bg-[#f0f0f0] border-2 border-[#cfcfcf]',
                'shadow-[0_12px_28px_rgba(0,0,0,0.55)]',
                CardboardTexture
              )}
            >
              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer focus:bg-[#d9534f] focus:text-white rounded-sm font-medium text-[#2b2b2b]"
              >
                <LogOutIcon className="mr-2 h-4 w-4" />
                <span>退出借阅 (Logout)</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <UserIdCard user={null} onLogin={handleLoginClick} />
        )}

        <div className="mt-4 h-6 w-full rounded-md bg-linear-to-t from-black/35 to-transparent opacity-60" />
      </SidebarFooter>
    </div>
  );
};

export default SidebarNav;