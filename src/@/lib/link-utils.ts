export interface ExistingLink {
  id: number;
  url: string;
  name: string;
  description?: string | null;
  collection?: {
    id?: number;
    ownerId?: number;
    name: string;
  };
  tags?: {
    id?: number;
    name: string;
  }[];
}

export interface CollectionOption {
  id: number;
  ownerId: number;
  name: string;
  parentId?: number | null;
}

/**
 * Resolves the "Unorganized" choice of the collection picker to the real
 * collection Linkwarden keeps under that name. Updates must carry its numeric
 * id and ownerId; only a brand-new link can be saved with the name alone.
 */
export function resolveUnorganizedCollection(
  collections: CollectionOption[] | undefined,
  ownerId?: number
): { id?: number; ownerId?: number; name: string } {
  const candidates = (collections ?? []).filter(
    (collection) =>
      collection.name === 'Unorganized' && collection.parentId == null
  );
  const match =
    candidates.find((collection) => collection.ownerId === ownerId) ??
    candidates[0];

  return match
    ? { id: match.id, ownerId: match.ownerId, name: match.name }
    : { name: 'Unorganized' };
}

export function getLinkUrlIdentity(url: string): string {
  return url.trim().replace(/\/+$/, '').replace('://www.', '://');
}

export function findExactLinkByUrl(
  links: ExistingLink[],
  url: string
): ExistingLink | null {
  const identity = getLinkUrlIdentity(url);

  return (
    links.find((link) => getLinkUrlIdentity(link.url) === identity) ?? null
  );
}
