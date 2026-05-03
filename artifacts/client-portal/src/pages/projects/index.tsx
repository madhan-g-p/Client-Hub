import { useState } from "react"
import { useListProjects } from "@workspace/api-client-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Link } from "wouter"
import { Search, Filter, Calendar, DollarSign, Tag } from "lucide-react"
import { formatCurrency, formatDate, getStatusColor, formatStatus } from "@/lib/utils"

export default function Projects() {
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")

  const { data: projects, isLoading } = useListProjects({
    status: statusFilter !== "all" ? statusFilter as any : undefined,
    clientName: searchQuery || undefined
  })

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-bold tracking-tight">Projects</h1>
          <p className="text-muted-foreground mt-1">Manage and track your design requests.</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center bg-card p-4 rounded-lg border shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search projects..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 w-full bg-muted/50"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="review">Review</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          [...Array(5)].map((_, i) => <Skeleton key={i} className="h-32 w-full" />)
        ) : projects && projects.length > 0 ? (
          projects.map(project => (
            <Link key={project.id} href={`/projects/${project.id}`}>
              <Card className="hover:border-primary/40 hover:shadow-md transition-all cursor-pointer group overflow-hidden">
                <CardContent className="p-0">
                  <div className="p-6 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="text-lg font-semibold group-hover:text-primary transition-colors">{project.title}</h3>
                        <Badge variant="outline" className={getStatusColor(project.status)}>
                          {formatStatus(project.status)}
                        </Badge>
                        <Badge variant="secondary" className="capitalize">
                          {project.priority} priority
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 max-w-3xl">
                        {project.description}
                      </p>
                    </div>
                    
                    <div className="flex flex-wrap md:flex-col gap-4 md:gap-2 text-sm text-muted-foreground shrink-0 md:items-end">
                      <div className="flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5" />
                        <span className="capitalize">{project.serviceType.replace('_', ' ')}</span>
                      </div>
                      {project.budget && (
                        <div className="flex items-center gap-1.5">
                          <DollarSign className="h-3.5 w-3.5" />
                          <span>{formatCurrency(project.budget)}</span>
                        </div>
                      )}
                      {project.deadline && (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{formatDate(project.deadline)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        ) : (
          <div className="text-center py-20 px-4 border rounded-lg bg-card border-dashed">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Search className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-1">No projects found</h3>
            <p className="text-muted-foreground max-w-sm mx-auto mb-6">
              We couldn't find any projects matching your current filters.
            </p>
            <Link href="/projects/new" className="text-primary font-medium hover:underline">
              Start a new project
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
