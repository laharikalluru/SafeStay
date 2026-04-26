export default function Loading() {
  return (
    <div className="min-h-screen">
      <div className="h-16 border-b bg-background animate-pulse" />
      <div className="p-4 lg:p-6 space-y-4">
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="h-64 rounded-xl bg-muted animate-pulse" />
          <div className="h-64 rounded-xl bg-muted animate-pulse" />
        </div>
        <div className="h-64 rounded-xl bg-muted animate-pulse" />
      </div>
    </div>
  );
}
