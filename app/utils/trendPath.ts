export const toSlug = (name: string): string =>
  name
    .replace(/\+\+/g, 'plusplus')
    .replace(/#/g, 'sharp')
    .replace(/\./g, '-')
    .replace(/\s+/g, '-')
    .toLowerCase()

export const trendPath = (name: string): string => `/trends/${toSlug(name)}`

export const decodeTrendName = (slug: string): string => {
  return slug
}
