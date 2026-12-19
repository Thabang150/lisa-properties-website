/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.prop24.com',
      },
      {
        protocol: 'https',
        hostname: 'www.property24.com',
      },
      {
        protocol: 'https',
        hostname: 'lisa-properties-api.onrender.com',
      },
    ],
  },
}

module.exports = nextConfig
