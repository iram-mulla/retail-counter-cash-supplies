import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Stabilize monorepo tracing (multiple lockfiles exist in this repo) and
  // make Amplify/CI builds deterministic when the app root is frontend/.
  outputFileTracingRoot: path.join(__dirname, '..'),
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
