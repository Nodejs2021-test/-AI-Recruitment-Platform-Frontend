export const MAX_STARS = 5;
const POINTS_PER_STAR = 2; // ratings are stored out of 10

export const toStars = (rating?: number | null) => (rating ? Math.min(MAX_STARS, Math.max(1, Math.round(rating / POINTS_PER_STAR))) : 0);
export const toRating = (stars: number) => stars * POINTS_PER_STAR;
