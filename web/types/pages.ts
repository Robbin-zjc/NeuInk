import {
  HomeIcon,
  BookOpenIcon,
  BookmarkIcon,
  UserIcon,
  SettingsIcon,
  UsersIcon,
  FileTextIcon
} from 'lucide-react';

// 页面类型枚举 - 对应路由路径
export enum PageType {
  HOME = 'home',
  PUBLIC_LIBRARY = 'public-papers',
  PERSONAL_LIBRARY = 'my-papers',
  PROFILE = 'profile',
  SETTINGS = 'settings',
  USER_MANAGEMENT = 'user-management',
  PUBLIC_PAPER_DETAIL = 'public-paper-detail',
  USER_PAPER_DETAIL = 'user-paper-detail',
  PUBLIC_PAPER_PARSE_REVIEW = 'public-paper-parse-review',
  USER_PAPER_PARSE_REVIEW = 'user-paper-parse-review',
}

// 页面配置接口
export interface PageConfig {
  id: PageType;
  title: string;
  icon: any; // Lucide React 图标组件
  path: string;
}

// 页面配置常量
export const PAGE_CONFIGS: Record<PageType, PageConfig> = {
  [PageType.HOME]: {
    id: PageType.HOME,
    title: '首页',
    icon: HomeIcon,
    path: '/',
  },
  [PageType.PUBLIC_LIBRARY]: {
    id: PageType.PUBLIC_LIBRARY,
    title: '公共论文库',
    icon: BookOpenIcon,
    path: '/public-papers',
  },
  [PageType.PERSONAL_LIBRARY]: {
    id: PageType.PERSONAL_LIBRARY,
    title: '个人论文库',
    icon: BookmarkIcon,
    path: '/my-papers',
  },
  [PageType.PROFILE]: {
    id: PageType.PROFILE,
    title: '个人信息',
    icon: UserIcon,
    path: '/profile',
  },
  [PageType.SETTINGS]: {
    id: PageType.SETTINGS,
    title: '设置',
    icon: SettingsIcon,
    path: '/settings',
  },
  [PageType.USER_MANAGEMENT]: {
    id: PageType.USER_MANAGEMENT,
    title: '用户管理',
    icon: UsersIcon,
    path: '/user-management',
  },
  [PageType.PUBLIC_PAPER_DETAIL]: {
    id: PageType.PUBLIC_PAPER_DETAIL,
    title: '公共论文详情',
    icon: FileTextIcon,
    path: '/public-papers/[id]', // 动态路由
  },
  [PageType.USER_PAPER_DETAIL]: {
    id: PageType.USER_PAPER_DETAIL,
    title: '个人论文详情',
    icon: FileTextIcon,
    path: '/my-papers/[id]', // 动态路由
  },
  [PageType.PUBLIC_PAPER_PARSE_REVIEW]: {
    id: PageType.PUBLIC_PAPER_PARSE_REVIEW,
    title: '公共论文解析审核',
    icon: FileTextIcon,
    path: '/public-papers/[id]/parse-review', // 动态路由
  },
  [PageType.USER_PAPER_PARSE_REVIEW]: {
    id: PageType.USER_PAPER_PARSE_REVIEW,
    title: '个人论文解析审核',
    icon: FileTextIcon,
    path: '/my-papers/[id]/parse-review', // 动态路由
  },
};

// 获取页面配置的辅助函数
export const getPageConfig = (pageType: PageType): PageConfig => {
  return PAGE_CONFIGS[pageType];
};

// 获取所有页面配置的数组
export const getAllPageConfigs = (): PageConfig[] => {
  return Object.values(PAGE_CONFIGS);
};

// 路径到页面类型的映射
export const PATH_TO_PAGE_TYPE: Record<string, PageType> = Object.fromEntries(
  Object.values(PAGE_CONFIGS).map(config => [config.path, config.id])
);