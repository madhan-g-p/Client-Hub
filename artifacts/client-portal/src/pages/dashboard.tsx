import { useGetDashboardSummary, useGetRecentActivity } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Link } from "wouter"
import { formatCurrency, formatDate, getStatusColor, formatStatus } from "@/lib/utils"
import { Activity, Clock, DollarSign, FolderGit2, CheckCircle2, MessageSquare, FileText, ArrowRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary()
  const { data: activity, isLoading: isLoadingActivity } = useGetRecentActivity()

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold tracking-tight mb-2">Welcome back, Jane.</h1>
        <p className="text-muted-foreground">Here's what's happening with your design requests.</p>
      </div>

      {isLoadingSummary ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-primary/5 border-primary/10">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Projects</CardTitle>
              <FolderGit2 className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{summary.byStatus.in_progress + summary.byStatus.review}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {summary.newThisWeek} new this week
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pending Review</CardTitle>
              <Clock className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{summary.byStatus.review}</div>
              <p className="text-xs text-muted-foreground mt-1">Awaiting your feedback</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{summary.byStatus.completed}</div>
              <p className="text-xs text-muted-foreground mt-1">Finished requests</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Investment</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{formatCurrency(summary.totalRevenue)}</div>
              <p className="text-xs text-muted-foreground mt-1">Across {summary.totalProjects} projects</p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold font-serif">Recent Projects</h2>
            <Link href="/projects" className="text-sm font-medium text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          
          <div className="grid gap-4">
            {isLoadingSummary ? (
              [...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)
            ) : summary?.recentProjects && summary.recentProjects.length > 0 ? (
              summary.recentProjects.map(project => (
                <Link key={project.id} href={`/projects/${project.id}`}>
                  <Card className="hover:border-primary/50 transition-colors cursor-pointer group">
                    <CardContent className="p-5 flex items-center justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-medium group-hover:text-primary transition-colors">{project.title}</h3>
                          <Badge variant="outline" className={getStatusColor(project.status)}>
                            {formatStatus(project.status)}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-1">{project.description}</p>
                      </div>
                      <div className="text-right text-sm text-muted-foreground">
                        <div>{formatDate(project.updatedAt)}</div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))
            ) : (
              <Card className="p-8 text-center text-muted-foreground bg-muted/30">
                <p>No projects yet. Ready to start something new?</p>
                <Link href="/projects/new" className="text-primary font-medium mt-2 inline-block hover:underline">
                  Submit a request
                </Link>
              </Card>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-semibold font-serif">Recent Activity</h2>
          
          <Card>
            <CardContent className="p-0">
              {isLoadingActivity ? (
                <div className="p-6 space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex gap-4">
                      <Skeleton className="h-8 w-8 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : activity && activity.length > 0 ? (
                <div className="divide-y">
                  {activity.map(event => (
                    <div key={event.id} className="p-5 flex gap-4 items-start">
                      <div className={`mt-0.5 p-2 rounded-full ${
                        event.type === 'message_sent' ? 'bg-blue-100 text-blue-600' :
                        event.type === 'file_uploaded' ? 'bg-purple-100 text-purple-600' :
                        event.type === 'status_changed' ? 'bg-green-100 text-green-600' :
                        'bg-orange-100 text-orange-600'
                      }`}>
                        {event.type === 'message_sent' ? <MessageSquare className="h-4 w-4" /> :
                         event.type === 'file_uploaded' ? <FileText className="h-4 w-4" /> :
                         event.type === 'status_changed' ? <Activity className="h-4 w-4" /> :
                         <FolderGit2 className="h-4 w-4" />}
                      </div>
                      <div>
                        <p className="text-sm">
                          <span className="font-medium">{event.actorName}</span>
                          {" "}
                          <span className="text-muted-foreground">{event.description}</span>
                          {" "}
                          <Link href={`/projects/${event.projectId}`} className="font-medium hover:text-primary transition-colors">
                            {event.projectTitle}
                          </Link>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">{formatDate(event.createdAt)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  No recent activity.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
