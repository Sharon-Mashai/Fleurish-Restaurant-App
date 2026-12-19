const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? "";

const apiOrigin = apiBaseUrl.replace(/\/api\/?$/, "");

export const resolveImageUrl = (
  imageUrl: string | null | undefined,
): string | null => {
  if (!imageUrl) {
    return null;
  }

  if (/^https?:\/\//i.test(imageUrl)) {
    return imageUrl;
  }

  return `${apiOrigin}${imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`}`;
};