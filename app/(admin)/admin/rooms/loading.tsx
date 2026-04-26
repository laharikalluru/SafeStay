export default function Loading() {
  return (
    <div className="min-h-screen">
      <div className="h-16 border-b bg-background animate-pulse" />
      <div className="p-4 lg:p-6 space-y-4">
        <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
          {Array.from({ length: 24 }).map((_, i) => (
            <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
