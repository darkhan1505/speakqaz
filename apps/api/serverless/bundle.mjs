// Bundles the serverless entry into a single ESM file (see api/index.mjs for why).
import { build } from 'esbuild';

await build({
  entryPoints: ['serverless/app.mjs'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  outfile: 'bundle/app.mjs',
  logLevel: 'warning',
  external: ['pg-native', '@nestjs/microservices', '@nestjs/websockets', '@nestjs/platform-socket.io',
    'class-transformer/storage', '@fastify/static', '@fastify/view', '@nestjs/platform-fastify', 'fastify'],
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
