import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    optimizePackageImports: ['lucide-react', 'date-fns', 'lodash-es', 'ramda', 'antd', 'react-bootstrap', 'ahooks', '@ant-design/icons', '@headlessui/react', '@headlessui-float/react', '@heroicons/react/20/solid', '@heroicons/react/24/solid', '@heroicons/react/24/outline', '@visx/visx', '@tremor/react', 'rxjs', '@mui/material', '@mui/icons-material', 'recharts', 'react-use', 'effect', '@effect/schema', '@effect/platform', '@effect/platform-node', '@effect/platform-browser', '@effect/platform-bun', '@effect/sql', '@effect/sql-mssql', '@effect/sql-mysql2', '@effect/sql-pg', '@effect/sql-sqlite-node', '@effect/sql-sqlite-bun', '@effect/sql-sqlite-wasm', '@effect/sql-sqlite-react-native', '@effect/rpc', '@effect/rpc-http', '@effect/typeclass', '@effect/experimental', '@effect/opentelemetry', '@material-ui/core', '@material-ui/icons', '@tabler/icons-react', 'mui-core', 'react-icons/ai', 'react-icons/bi', 'react-icons/bs', 'react-icons/cg', 'react-icons/ci', 'react-icons/di', 'react-icons/fa', 'react-icons/fa6', 'react-icons/fc', 'react-icons/fi', 'react-icons/gi', 'react-icons/go', 'react-icons/gr', 'react-icons/hi', 'react-icons/hi2', 'react-icons/im', 'react-icons/io', 'react-icons/io5', 'react-icons/lia', 'react-icons/lib', 'react-icons/lu', 'react-icons/md', 'react-icons/pi', 'react-icons/ri', 'react-icons/rx', 'react-icons/si', 'react-icons/sl', 'react-icons/tb', 'react-icons/tfi', 'react-icons/ti', 'react-icons/vsc', 'react-icons/wi'],
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/dashboard',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
