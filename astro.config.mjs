import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://syydaniel.github.io',
  trailingSlash: 'ignore',
  // The next page is fetched when a link is pointed at, so changing pages feels immediate.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  vite: { ssr: { noExternal: ['three', 'maplibre-gl'] } }
});
