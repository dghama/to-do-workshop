type TodayProgressProps = {
  completed: number;
  total: number;
};

export function TodayProgress({ completed, total }: TodayProgressProps) {
  const remaining = total - completed;
  const percentage = Math.round((completed / total) * 100);
  const progressText = `${percentage}% complete. ${completed} completed, ${remaining} remaining.`;

  return (
    <section className="today-progress" aria-labelledby="today-progress-heading">
      <h2 id="today-progress-heading">Progress</h2>
      <p>{progressText}</p>
      <progress
        aria-label="Today's task completion"
        aria-valuetext={progressText}
        max={100}
        value={percentage}
      />
    </section>
  );
}
