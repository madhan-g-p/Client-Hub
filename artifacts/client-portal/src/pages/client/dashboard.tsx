import { Link } from "wouter";
import { useListProjects, useListProjectPayments } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/auth-context";
import { FolderOpen, Clock, DollarSign, AlertCircle } from "lucide-react";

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

const SERVICE_LABELS: Record<string, string> = {
  logo_design: "Logo Design",
  brand_identity: "Brand Identity",
  web_design: "Web Design",
  print_design: "Print Design",
  illustration: "Illustration",
  social_media: "Social Media",
  other: "Other",
};

export default function ClientDashboard() {
  const { user } = useAuth();
  const { data: projects, isLoading } = useListProjects();

  const active = (projects ?? []).filter(p => p.status === "in_progress" || p.status === "discovery");
  const inReview = (projects ?? []).filter(p => p.status === "review");
  const recent = (projects ?? []).slice(0, 5);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-serif">Welcome back, {user?.name?.split(" ")[0]}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Here's an overview of your projects and payments.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Projects</p>
                {isLoading ? <Skeleton className="h-8 w-10 mt-1" /> : (
                  <p className="text-3xl font-bold mt-1">{active.length}</p>
                )}
              </div>
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <FolderOpen className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Awaiting Review</p>
                {isLoading ? <Skeleton className="h-8 w-10 mt-1" /> : (
                  <p className="text-3xl font-bold mt-1">{inReview.length}</p>
                )}
              </div>
              <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
                <Clock className="h-5 w-5 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-semibold">Recent Projects</CardTitle>
          <Link href="/client/projects" className="text-xs text-primary hover:underline">
            View all
          </Link>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">{[1,2,3].map(i=><Skeleton key={i} className="h-12 w-full"/>)}</div>
          ) : recent.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No projects yet. Your designer will set them up for you.
            </p>
          ) : (
            <div className="divide-y">
              {recent.map(p => (
                <Link
                  key={p.id}
                  href={`/client/projects/${p.id}`}
                  className="flex items-center justify-between py-3 hover:bg-muted/30 -mx-2 px-2 rounded transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {SERVICE_LABELS[p.serviceType] ?? p.serviceType}
                      {p.deadline ? ` · Due ${new Date(p.deadline).toLocaleDateString()}` : ""}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ml-3 flex-shrink-0 ${STATUS_COLORS[p.status] ?? ""}`}>
                    {STATUS_LABELS[p.status] ?? p.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
