import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  MapPin, 
  TrendingUp, 
  Users, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  Filter,
  Search,
  BarChart3,
  Calendar
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/integrations/supabase/types";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

// Mock data for admin dashboard
const mockStats = {
  totalIssues: 156,
  pendingIssues: 23,
  inProgressIssues: 45,
  resolvedIssues: 88,
  avgResolutionTime: "2.3 days",
  activeCitizens: 1247
};

const mockIssues = [
  {
    id: "2024-023",
    category: "Pothole",
    description: "Large pothole causing traffic issues",
    location: "Main Street & 5th Ave",
    priority: "high",
    status: "submitted",
    submittedDate: "2024-01-20",
    department: "unassigned",
    citizenReports: 5
  },
  {
    id: "2024-022",
    category: "Streetlight",
    description: "Multiple streetlights out on residential street",
    location: "Oak Street, Block 300",
    priority: "medium",
    status: "in-progress",
    submittedDate: "2024-01-19",
    department: "Electrical Services",
    citizenReports: 3
  },
  {
    id: "2024-021",
    category: "Garbage",
    description: "Missed garbage collection for 3 days",
    location: "Pine Street Neighborhood",
    priority: "medium",
    status: "in-progress",
    submittedDate: "2024-01-18",
    department: "Sanitation",
    citizenReports: 8
  }
];

const AdminDashboard = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [issues, setIssues] = useState<Tables<'issues'>[]>([]);
  const [loading, setLoading] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Tables<'issues'> | null>(null);
  const [notesDraft, setNotesDraft] = useState<string>("");
  const [signedPhotoUrl, setSignedPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    const generateSignedUrl = async () => {
      try {
        setSignedPhotoUrl(null);
        if (!selectedIssue?.photo_url) return;
        const pathOrUrl = selectedIssue.photo_url as string;
        if (pathOrUrl.startsWith('issue-photos/')) {
          const { data, error } = await supabase
            .storage
            .from('issue-photos')
            .createSignedUrl(pathOrUrl, 60 * 10); // 10 minutes
          if (error) throw error;
          setSignedPhotoUrl(data.signedUrl);
        } else {
          setSignedPhotoUrl(pathOrUrl);
        }
      } catch (err) {
        console.error('Failed to generate signed URL', err);
      }
    };
    generateSignedUrl();
  }, [selectedIssue]);

  useEffect(() => {
    loadIssues();
  }, []);

  const loadIssues = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('issues')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setIssues(data || []);
    } catch (err: any) {
      console.error(err);
      toast({ variant: 'destructive', title: 'Failed to load issues', description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "high":
        return <Badge variant="destructive">High Priority</Badge>;
      case "medium":
        return <Badge className="bg-warning text-warning-foreground">Medium Priority</Badge>;
      case "low":
        return <Badge variant="secondary">Low Priority</Badge>;
      default:
        return <Badge variant="secondary">{priority}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "resolved":
        return <Badge className="status-resolved">Resolved</Badge>;
      case "in-progress":
      case "in_progress":
        return <Badge className="status-progress">In Progress</Badge>;
      case "submitted":
        return <Badge className="status-submitted">Submitted</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const handleAssignDepartment = async (issueId: string, department: string) => {
    try {
      const { error } = await supabase
        .from('issues')
        .update({ assigned_department: department })
        .eq('id', issueId);
      if (error) throw error;
      setIssues(prev => prev.map(i => i.id === issueId ? { ...i, assigned_department: department } : i));
      toast({ title: 'Department assigned' });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Assignment failed', description: err.message });
    }
  };

  const handleUpdateStatus = async (issueId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('issues')
        .update({ status: newStatus as any })
        .eq('id', issueId);
      if (error) throw error;
      setIssues(prev => prev.map(i => i.id === issueId ? { ...i, status: newStatus as any } : i));
      toast({ title: 'Status updated' });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Update failed', description: err.message });
    }
  };

  return (
    <div className="min-h-screen bg-muted/20 py-8">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4">Admin Dashboard</h1>
          <p className="text-lg text-muted-foreground">
            Municipal staff portal for managing civic issue reports and resolution.
          </p>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="issues">Manage Issues</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="map">Map View</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card className="card-premium">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Issues</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">{mockStats.totalIssues}</div>
                  <p className="text-xs text-muted-foreground">+12% from last month</p>
                </CardContent>
              </Card>

              <Card className="card-premium">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending Issues</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-warning" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-warning">{mockStats.pendingIssues}</div>
                  <p className="text-xs text-muted-foreground">Requires immediate attention</p>
                </CardContent>
              </Card>

              <Card className="card-premium">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Resolution Time</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-success">{mockStats.avgResolutionTime}</div>
                  <p className="text-xs text-muted-foreground">Average response time</p>
                </CardContent>
              </Card>

              <Card className="card-premium">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">In Progress</CardTitle>
                  <TrendingUp className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">{mockStats.inProgressIssues}</div>
                  <p className="text-xs text-muted-foreground">Currently being resolved</p>
                </CardContent>
              </Card>

              <Card className="card-premium">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Resolved Issues</CardTitle>
                  <CheckCircle className="h-4 w-4 text-success" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-success">{mockStats.resolvedIssues}</div>
                  <p className="text-xs text-muted-foreground">Successfully completed</p>
                </CardContent>
              </Card>

              <Card className="card-premium">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Citizens</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">{mockStats.activeCitizens}</div>
                  <p className="text-xs text-muted-foreground">Engaged community members</p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card className="card-premium">
              <CardHeader>
                <CardTitle>Recent High-Priority Issues</CardTitle>
                <CardDescription>Issues that require immediate attention</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockIssues.filter(issue => issue.priority === "high").map((issue) => (
                    <div key={issue.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-medium">Issue #{issue.id}</h4>
                          {getPriorityBadge(issue.priority)}
                          {getStatusBadge(issue.status)}
                        </div>
                        <p className="text-sm text-muted-foreground mb-1">{issue.description}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {issue.location} • {issue.citizenReports} citizen reports
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          Assign
                        </Button>
                        <Button size="sm">
                          Update
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Issues Management Tab */}
          <TabsContent value="issues" className="space-y-6">
            {/* Filters */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Filter className="w-5 h-5" />
                  Filter & Search Issues
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Search</label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        placeholder="Search issues..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Status</label>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="submitted">Submitted</SelectItem>
                        <SelectItem value="in-progress">In Progress</SelectItem>
                        <SelectItem value="resolved">Resolved</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Priority</label>
                    <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Priorities</SelectItem>
                        <SelectItem value="high">High Priority</SelectItem>
                        <SelectItem value="medium">Medium Priority</SelectItem>
                        <SelectItem value="low">Low Priority</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Department</label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="All Departments" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Departments</SelectItem>
                        <SelectItem value="public-works">Public Works</SelectItem>
                        <SelectItem value="sanitation">Sanitation</SelectItem>
                        <SelectItem value="electrical">Electrical Services</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Issues List */}
            <div className="space-y-4">
              {loading && (
                <Card className="card-premium"><CardContent className="p-6">Loading issues...</CardContent></Card>
              )}
              {!loading && issues.map((issue) => (
                <Card key={issue.id} className="card-premium">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold">Issue #{issue.id}</h3>
                          {getPriorityBadge(issue.priority || 'medium')}
                          {getStatusBadge(issue.status || 'submitted')}
                        </div>
                        <p className="text-muted-foreground mb-2">{issue.description}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {issue.location_address || 'Location not specified'}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(issue.created_at).toLocaleDateString()}
                          </span>
                          {issue.assigned_department && (
                            <span>Dept: {issue.assigned_department}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Assign Department</label>
                        <Select 
                          value={issue.assigned_department || ''}
                          onValueChange={(value) => handleAssignDepartment(issue.id, value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="public-works">Public Works</SelectItem>
                            <SelectItem value="sanitation">Sanitation</SelectItem>
                            <SelectItem value="electrical">Electrical Services</SelectItem>
                            <SelectItem value="parks">Parks & Recreation</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Update Status</label>
                        <Select 
                          value={issue.status || 'submitted'}
                          onValueChange={(value) => handleUpdateStatus(issue.id, value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="submitted">Submitted</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Actions</label>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => { setSelectedIssue(issue); setDetailsOpen(true); }}>
                            View Details
                          </Button>
                          <Button size="sm">
                            Add Note
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {!loading && issues.length === 0 && (
                <Card className="card-premium"><CardContent className="p-6">No issues yet.</CardContent></Card>
              )}
            </div>

            {/* Details Dialog */}
            <Dialog open={detailsOpen} onOpenChange={(open) => { setDetailsOpen(open); if (!open) setSelectedIssue(null); }}>
              <DialogContent className="max-w-3xl">
                <DialogHeader>
                  <DialogTitle>Issue Details {selectedIssue ? `#${selectedIssue.id}` : ""}</DialogTitle>
                  <DialogDescription>
                    View the submitted photo and metadata for this issue.
                  </DialogDescription>
                </DialogHeader>

                {selectedIssue && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <div className="aspect-video overflow-hidden rounded-lg border border-border bg-muted flex items-center justify-center">
                        {selectedIssue.photo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={signedPhotoUrl || ''}
                            alt="Issue photo"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-sm text-muted-foreground p-4 text-center">
                            No photo was attached to this report.
                          </div>
                        )}
                      </div>
                      {selectedIssue.photo_url && (
                        <div className="mt-2">
                          <a href={signedPhotoUrl || undefined} target="_blank" rel="noreferrer" className="text-sm underline">
                            Open full image in new tab
                          </a>
                          <div className="mt-2 flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => {
                              try {
                                const a = document.createElement('a');
                                const url = signedPhotoUrl || '';
                                if (!url) return;
                                a.href = url;
                                a.download = `issue-${selectedIssue.id}.jpg`;
                                a.click();
                              } catch {}
                            }}>Download Image</Button>
                            <Button variant="outline" size="sm" onClick={async () => {
                              try {
                                const url = signedPhotoUrl || '';
                                if (!url) return;
                                await navigator.clipboard.writeText(url);
                                toast({ title: 'Image link copied' });
                              } catch (err: any) {
                                toast({ variant: 'destructive', title: 'Copy failed' });
                              }
                            }}>Copy Link</Button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 text-sm">
                      <div>
                        <span className="font-medium">Description:</span>
                        <p className="text-muted-foreground mt-1">{selectedIssue.description}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <span className="font-medium">Category:</span>
                          <p className="text-muted-foreground">{selectedIssue.category}</p>
                        </div>
                        <div>
                          <span className="font-medium">Priority:</span>
                          <p className="text-muted-foreground">{selectedIssue.priority}</p>
                        </div>
                        <div>
                          <span className="font-medium">Status:</span>
                          <p className="text-muted-foreground">{selectedIssue.status}</p>
                        </div>
                        <div>
                          <span className="font-medium">Department:</span>
                          <p className="text-muted-foreground">{selectedIssue.assigned_department || 'Unassigned'}</p>
                        </div>
                      </div>
                      <div>
                        <span className="font-medium">Location:</span>
                        <p className="text-muted-foreground">{selectedIssue.location_address || 'Not specified'}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <span className="font-medium">Submitted:</span>
                          <p className="text-muted-foreground">{new Date(selectedIssue.created_at).toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="font-medium">Last Updated:</span>
                          <p className="text-muted-foreground">{new Date(selectedIssue.updated_at).toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <span className="font-medium">Admin Notes:</span>
                        <Textarea
                          value={notesDraft}
                          onChange={(e) => setNotesDraft(e.target.value)}
                          placeholder="Write internal remarks for coordination..."
                        />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={async () => {
                            if (!selectedIssue) return;
                            try {
                              const { error } = await supabase
                                .from('issues')
                                .update({ admin_notes: notesDraft })
                                .eq('id', selectedIssue.id);
                              if (error) throw error;
                              setIssues(prev => prev.map(i => i.id === selectedIssue.id ? { ...i, admin_notes: notesDraft } : i));
                              setSelectedIssue({ ...selectedIssue, admin_notes: notesDraft });
                              toast({ title: 'Notes saved' });
                            } catch (err: any) {
                              toast({ variant: 'destructive', title: 'Save failed', description: err.message });
                            }
                          }}>Save Notes</Button>
                          <Button variant="outline" size="sm" onClick={() => setNotesDraft(selectedIssue?.admin_notes || "")}>Reset</Button>
                          <Button variant="outline" size="sm" onClick={() => {
                            if (!selectedIssue) return;
                            const exportObj = {
                              id: selectedIssue.id,
                              category: selectedIssue.category,
                              description: selectedIssue.description,
                              location_address: selectedIssue.location_address,
                              priority: selectedIssue.priority,
                              status: selectedIssue.status,
                              assigned_department: selectedIssue.assigned_department,
                              admin_notes: notesDraft,
                              created_at: selectedIssue.created_at,
                              updated_at: selectedIssue.updated_at,
                              photo_url: selectedIssue.photo_url,
                            };
                            const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `issue-${selectedIssue.id}.json`;
                            a.click();
                            URL.revokeObjectURL(url);
                          }}>Export JSON</Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="card-premium">
                <CardHeader>
                  <CardTitle>Issue Resolution Trends</CardTitle>
                  <CardDescription>Monthly resolution statistics</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64 bg-muted rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <BarChart3 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">Chart visualization coming soon</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="card-premium">
                <CardHeader>
                  <CardTitle>Department Performance</CardTitle>
                  <CardDescription>Average resolution time by department</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64 bg-muted rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <TrendingUp className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">Performance metrics coming soon</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Map View Tab */}
          <TabsContent value="map" className="space-y-6">
            <Card className="card-premium">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Interactive Issues Map
                </CardTitle>
                <CardDescription>
                  View all reported issues plotted on an interactive map with filtering capabilities.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-96 bg-muted rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">Interactive Map Coming Soon</h3>
                    <p className="text-muted-foreground max-w-md">
                      Full-featured map with color-coded issue markers, filtering, and real-time updates will be available soon.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;