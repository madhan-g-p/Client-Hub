import { Link } from "wouter";
import { useGetDashboardSummary, useGetRecentActivity } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { FolderOpen, Users, DollarSign, TrendingUp, ArrowRight } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  discovery: "bg-blue-100 text-blue-800",
  in_progress: "bg-orange-100 text-orange-800",
  review: "bg-yellow-100 text-yellow-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-gray-100 text-gray-700",
};

const STATUS_LABELS: Record<string, string> = {
  discovery: "Discovery",
  in_progress: "In Progress",
  review: "Review",
  completed: "Completed",
  cancelled: "Cancelled",
};

function StatCard({
  title,
  value,
  icon: Icon,
  loading,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  loading?: boolean;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-20 mt-1" />
            ) : (
              <p className="text-3xl font-bold mt-1">{value}</p>
            )}
          </div>
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Icon className="h-6 w-6 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-serif">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Welcome back — here's what's happening at your studio.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Projects"
          value={summary?.totalProjects ?? 0}
          icon={FolderOpen}
          loading={summaryLoading}
        />
        <StatCard
          title="Total Clients"
          value={summary?.totalClients ?? 0}
          icon={Users}
          loading={summaryLoading}
        />
        <StatCard
          title="Total Revenue"
          value={summaryLoading ? "..." : `$${(summary?.totalRevenue ?? 0).toLocaleString()}`}
          icon={DollarSign}
          loading={summaryLoading}
        />
        <StatCard
          title="New This Week"
          value={summary?.newThisWeek ?? 0}
          icon={TrendingUp}
          loading={summaryLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base font-semibold">Recent Projects</CardTitle>
              <Link
                href="/admin/projects"
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : !summary?.recentProjects?.length ? (
                <p className="text-sm text-muted-foreground text-center py-6">
                  No projects yet. Create your first project.
                </p>
              ) : (
                <div className="divide-y">
                  {summary.recentProjects.map((p) => (
                    <Link
                      key={p.id}
                      href={`/admin/projects/${p.id}`}
                      className="flex items-center justify-between py-3 hover:bg-muted/30 -mx-2 px-2 rounded transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{p.title}</p>
                        <p className="text-xs text-muted-foreground">{p.clientName}</p>
                      </div>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ml-3 flex-shrink-0 ${STATUS_COLORS[p.status] ?? "bg-gray-100 text-gray-700"}`}
                      >
                        {STATUS_LABELS[p.status] ?? p.status}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {activityLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : !activity?.length ? (
                <p className="text-sm text-muted-foreground text-center py-6">
                  No recent activity.
                </p>
              ) : (
                <div className="space-y-3">
                  {activity.map((event) => (
                    <div key={event.id} className="text-sm">
                      <p className="font-medium text-foreground leading-tight">
                        {event.description}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {event.actorName} &middot;{" "}
                        {new Date(event.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {summary?.byStatus && (
            <Card className="mt-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Projects by Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {Object.entries(summary.byStatus).map(([status, count]) => (
                  <div key={status} className="flex items-center justify-between">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[status] ?? "bg-gray-100 text-gray-700"}`}
                    >
                      {STATUS_LABELS[status] ?? status}
                    </span>
                    <span className="text-sm font-semibold">{count as number}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
