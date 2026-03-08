import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 你的其它配置写在这里

  // 如无特殊需要，可以继续关闭浏览器端的 source map
  // 主要影响生产环境调试，不会影响本地开发
  productionBrowserSourceMaps: false,

  // 配置图片域名
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '5000',
        pathname: '/storage/**',
      },
      // 添加 jsdelivr CDN 支持
      {
        protocol: 'https',
        hostname: 'cdn.jsdelivr.net',
        pathname: '/npm/pdfjs-dist/**',
      },
    ],
  },


  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:5000/api/:path*",
      },
      {
        source: "/storage/:path*",
        destination: "http://localhost:5000/storage/:path*",
      },
    ];
  },
};

export default nextConfig;
