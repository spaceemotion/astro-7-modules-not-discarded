import type { UnresolvedImageTransform } from "astro";


type AssetReference = string | UnresolvedImageTransform;
export type AssetReferenceMap = Record<string, AssetReference | (() => AssetReference)>;

const resolveAssets = async <const T extends AssetReferenceMap>(
  assets: T,
): Promise<Record<keyof T, string>> => {
  // Only resolve and build during build

  if (import.meta.env.SSR) {
    // Use an async import so we don't get the server stuff on the client
    const { getImage } = await import('astro:assets');

    const keys = Object.keys(assets) as (keyof T)[];

    // Resolve all assets
    const values = await Promise.all(
      keys.map(async (key) => {
        const resolver = assets[key];
        const asset = typeof resolver === 'function'
          ? resolver()
          : resolver;

        if (typeof asset === 'string') {
          return asset;
        }

        if (typeof asset === 'object') {
          const transform = { ...asset } as UnresolvedImageTransform;

          const image = await getImage({
            inferSize: 'inferSize' in transform ? transform.inferSize : true,
            quality: 'quality' in transform ? transform.quality : 70,
            format: 'webp',
            ...transform,
          });

          return image.src;
        }

        console.error(`Invalid asset: ${String(key)}`);

        return '';
      })
    );

    // Zip keys and values
    const resolved = keys.reduce((acc, key, index) => {
      acc[key] = values[index]!;

      return acc;
    }, {} as Record<keyof T, string>);

    return resolved;
  }

  return {} as Record<keyof T, string>;
}

export default await resolveAssets({
  image: () => ({ src: import('./sander-traa-NwgnUajOL7Q-unsplash.jpg'), width: 800, quality: 88}),
});
