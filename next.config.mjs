/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  rules: [
    {
      test: /\.svg$/,
      use: ["@svgr/webpack"]
    }
  ]
}

export default nextConfig
