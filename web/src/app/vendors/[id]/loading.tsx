export default function Loading() {
  return (
    <div className="container-page py-6 md:py-10" aria-busy="true" aria-label="Loading profile">
      <div className="mt-14 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="h-44 animate-pulse rounded-3xl bg-mint" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-gray-100" />)}
          </div>
          <div className="h-40 animate-pulse rounded-2xl bg-gray-100" />
        </div>
        <div className="h-[560px] animate-pulse rounded-3xl bg-gray-100" />
      </div>
    </div>
  );
}
