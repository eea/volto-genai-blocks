import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
process.env.TZ = 'UTC';

// The nearest folder owning a Volto checkout: this repository when developed
// standalone, or the frontend project when this add-on is cloned in its
// packages/ folder.
const findProjectRoot = (dir) => {
  if (fs.existsSync(path.join(dir, 'core/packages/volto'))) return dir;
  const parent = path.dirname(dir);
  return parent === dir ? __dirname : findProjectRoot(parent);
};
const projectRoot = findProjectRoot(__dirname);
const voltoRoot = fs.existsSync(path.join(projectRoot, 'core/packages/volto'))
  ? path.join(projectRoot, 'core/packages/volto')
  : path.dirname(
      fileURLToPath(import.meta.resolve('@plone/volto/package.json')),
    );
const requireFromVolto = createRequire(path.join(voltoRoot, 'package.json'));
const corePackage = (name, folder) =>
  fs.existsSync(path.join(projectRoot, 'core/packages', folder))
    ? path.join(projectRoot, 'core/packages', folder)
    : path.dirname(requireFromVolto.resolve(`${name}/package.json`));

const baseConfig = (
  await import(pathToFileURL(path.join(voltoRoot, 'vitest.config.mjs')).href)
).default;
// Volto 19 ships a vitest-specific globals setup; older tags only have the jest one.
const globalsSetup = [
  'test-setup-globals-vitest.js',
  'test-setup-globals.js',
].map((name) => path.join(voltoRoot, name)).find(fs.existsSync);
const setupFiles = [
  globalsSetup,
  path.join(voltoRoot, 'test-setup-config.jsx'),
  path.join(voltoRoot, 'test-addons-loader.js'),
  path.join(__dirname, 'vitest.setup.jsx'),
].filter(Boolean);
const addonPackage = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'),
);

export default defineConfig({
  plugins: baseConfig.plugins ?? [],
  define: {
    __CLIENT__: true,
    __DEVELOPMENT__: false,
    __SERVER__: false,
    __TEST__: true,
  },
  resolve: {
    alias: {
      ...(baseConfig.resolve?.alias ?? {}),
      '@plone/volto': path.join(voltoRoot, 'src'),
      '@plone/volto-slate': path.join(
        corePackage('@plone/volto-slate', 'volto-slate'),
        'src',
      ),
      '@plone/components': path.join(
        corePackage('@plone/components', 'components'),
        'src',
      ),
      '@plone/registry': path.join(corePackage('@plone/registry', 'registry'), 'src'),
      'load-volto-addons': path.join(voltoRoot, 'test-addons-loader.js'),
      '@root': path.join(voltoRoot, 'src'),
      '@package': path.join(__dirname, 'src'),
      [addonPackage.name]: path.join(__dirname, 'src'),
    },
  },
  server: {
    // Volto's setup files live outside this add-on when developed in a project.
    fs: { allow: [projectRoot, __dirname] },
  },
  test: {
    root: __dirname,
    globals: true,
    environment: 'jsdom',
    setupFiles,
    include: ['src/**/*.{test,spec}.{js,jsx,ts,tsx}'],
    passWithNoTests: true,
    server: { deps: { inline: [/@eeacms/, /@plone/] } },
    snapshotFormat: baseConfig.test?.snapshotFormat ?? {
      printBasicPrototype: false,
    },
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'lcov', 'html', 'cobertura'],
      reportsDirectory: process.env.COVERAGE_DIR ?? 'coverage',
      include: ['src/**/*.{js,jsx,ts,tsx}'],
      exclude: [
        'src/**/*.{test,spec}.{js,jsx,ts,tsx}',
        'src/**/__mocks__/**',
        'src/**/*.d.ts',
        'src/**/index.{js,jsx,ts,tsx}',
      ],
    },
  },
});
