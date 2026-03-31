/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'noydxchnegqjzyjrefxf.supabase.co',
      },
    ],
  },
}

export default nextConfig