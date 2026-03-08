// 存储相关配置
export const STORAGE_CONFIG = {
  // 七牛云域名，实际使用时应该从环境变量中获取
  QINIU_DOMAIN: process.env.NEXT_PUBLIC_QINIU_DOMAIN || 'cdn.example.com',
  
  // API基础路径
  API_BASE_PATH: process.env.NEXT_PUBLIC_API_BASE_PATH || '/api',
  
  // 文件访问路径前缀
  FILE_ACCESS_PREFIX: process.env.NEXT_PUBLIC_FILE_ACCESS_PREFIX || '/api/files',
};

// 获取完整的图片URL
export const getImageUrl = (imgPath: string, paperId: string): string => {
  if (!imgPath) return '';
  
  // 如果已经是完整URL，直接返回
  if (imgPath.startsWith('http')) {
    return imgPath;
  }
  
  // 如果是相对路径，构建完整URL
  if (imgPath.startsWith('images/')) {
    return `https://${STORAGE_CONFIG.QINIU_DOMAIN}/neuink/${paperId}/${imgPath}`;
  }
  
  // 其他情况，使用文件访问前缀
  return `${STORAGE_CONFIG.FILE_ACCESS_PREFIX}/${imgPath}`;
};