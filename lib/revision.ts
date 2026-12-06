export const intervals = [1, 3, 7, 14, 30];
export function nextReview(stage: number, rating: "Again" | "Hard" | "Good") {
  const index = Math.max(0, Math.min(5, stage));
  if (rating === "Again") return { stage: 0, days: 0, status: "Learning" };
  if (rating === "Hard") return { stage: index, days: 1, status: "Learning" };
  return {
    stage: Math.min(5, index + 1),
    days: intervals[Math.min(index, 4)],
    status: index === 5 ? "Mastered" : "Learning",
  };
}
