import { Link } from "wouter";
import { useListProjects, useListProjectPayments } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ExternalLink, DollarSign } from "lucide-react";

const PAYMENT_STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  paid: "bg-green-100 text-green-800",
  cancelled: "bg-gray-100 text-gray-700",
};

function ProjectPaymentSection({ projectId, projectTitle }: { projectId: number; projectTitle: string }) {
  const { data: payments, isLoading } = useListProjectPayments(projectId);

  if (isLoading) return <Skeleton className="h-24 w-full rounded-lg" />;
  if (!payments?.length) return null;

  const totalPaid = payments.filter(p => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const totalPending = payments.filter(p => p.status === "pending").reduce((s, p) => s + p.amount, 0);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center justify-between">
          <Link href={`/client/projects/${projectId}`} className="hover:text-primary hover:underline">
            {projectTitle}
          </Link>
          <div className="flex items-center gap-3 text-xs font-normal">
            <span className="text-green-600">${totalPaid.toLocaleString()} paid</span>
            {totalPending > 0 && (
              <span className="text-orange-600">${totalPending.toLocaleString()} due</span>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="divide-y">
          {payments.map(p => (
            <div key={p.id} className="flex items-center justify-between py-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="text-sm font-medium">${p.amount.toLocaleString()}</p>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${PAYMENT_STATUS_COLORS[p.status] ?? ""}`}>
                    {p.status}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{p.description} · {p.projectStage}</p>
              </div>
              {p.stripePaymentLinkUrl && p.status === "pending" && (
                <a href={p.stripePaymentLinkUrl} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" className="ml-3 h-7 text-xs">
                    <ExternalLink className="h-3 w-3 mr-1" />
                    Pay Now
                  </Button>
                </a>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ClientPayments() {
  const { data: projects, isLoading } = useListProjects();

  const totalProjects = (projects ?? []).length;

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold font-serif">Payments</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          All payment records across your projects
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-lg" />)}
        </div>
      ) : !totalProjects ? (
        <div className="text-center py-16 text-muted-foreground">
          <DollarSign className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No payment records</p>
          <p className="text-sm mt-1">Payments will appear here once your designer creates invoices.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {(projects ?? []).map(p => (
            <ProjectPaymentSection key={p.id} projectId={p.id} projectTitle={p.title} />
          ))}
        </div>
      )}
    </div>
  );
}
