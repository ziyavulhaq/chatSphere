import React from 'react';

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-[#E2E8F0]/75 ${className}`} />;
}

export function ChatListSkeleton() {
  return (
    <div className="space-y-3 p-3">
      {[...Array(6)].map((_, idx) => (
        <div key={idx} className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]/60">
          <Skeleton className="w-11 h-11 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function FeedSkeleton() {
  return (
    <div className="space-y-5">
      {[...Array(3)].map((_, idx) => (
        <div key={idx} className="rounded-3xl bg-[#FFFFFF] border border-[#E2E8F0] p-5 space-y-4">
          <div className="flex items-center gap-3">
            <Skeleton className="w-10 h-10 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-2.5 w-24" />
            </div>
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ))}
    </div>
  );
}
