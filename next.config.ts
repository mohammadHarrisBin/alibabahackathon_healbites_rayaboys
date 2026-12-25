/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['healbitesv1.oss-ap-southeast-1.aliyuncs.com'],
  },
  // Phone photos are often 3-8 MB. The default 1 MB server action limit
  // rejected them with "Body exceeded 1 MB limit".
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
}

module.exports = nextConfig
