export default function Loading() {
  return (
    <div className="min-h-screen">
      <div className="h-16 border-b bg-background animate-pulse" />
      <div className="p-4 lg:p-6 space-y-2">
        <div className="h-10 rounded-lg bg-muted animate-pulse max-w-md" />
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
          <div key={i} className="h-12 rounded-lg bg-muted animate-pulse" />
        ))}
      </div>
    </div>
  );
}
