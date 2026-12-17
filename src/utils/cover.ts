const covers = import.meta.glob<{ default: ImageMetadata }>('../assets/covers/*.avif', { eager: true });

export function coverUrl(name?: string) {
  if (name?.startsWith('/')) return name;
  return (covers[`../assets/covers/${name}.avif`] ?? covers['../assets/covers/bamboo.avif']).default.src;
}
