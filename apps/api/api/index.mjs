// Vercel function entry: loads the esbuild bundle produced by the build command (see vercel.json / serverless/app.mjs).
// Bundling is required because @nestjs/throttler is CJS and require()s ESM-only @nestjs/common, which
// the Vercel Node runtime wrapper rejects (ERR_REQUIRE_ESM).
export default async function handler(req, res) {
  const { default: app } = await import('../bundle/app.mjs');
  return app(req, res);
}
