/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // member truck / thread photos are shrunk in the browser to <= 3 MB
    serverActions: { bodySizeLimit: '4mb' },
  },
  // Listing pages used to live at /marketplace/<id>
  async redirects() {
    return [{ source: '/marketplace/:id', destination: '/truck/:id', permanent: true }]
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
