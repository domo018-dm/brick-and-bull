/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // member truck / thread photos are shrunk in the browser to <= 3 MB
    serverActions: { bodySizeLimit: '4mb' },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
}

export default nextConfig
