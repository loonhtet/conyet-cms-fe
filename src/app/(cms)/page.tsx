import { MonthOrders } from "./_sections/month-orders";
import { PendingOrders } from "./_sections/pending-orders";
import { RevenueStats } from "./_sections/revenue-stats";

export default function HomePage() {
  return (
    <div className="max-w-5xl space-y-8">
      <h1 className="font-heading text-3xl font-bold tracking-tight">Welcome</h1>

      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <RevenueStats />
        </div>
        <MonthOrders />
      </div>
      <PendingOrders />
    </div>
  );
}
