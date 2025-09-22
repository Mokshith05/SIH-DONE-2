import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Search, Calendar, Filter, CheckCircle, Clock, AlertCircle, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Tables } from "@/integrations/supabase/types";

type Issue = Tables<'issues'>;

const TrackIssues = () => {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    fetchIssues();
    
    // Listen for new issue reports
    const handleIssueReported = () => {
      fetchIssues();
    };
    
    window.addEventListener('issueReported', handleIssueReported);
    
    return () => {
      window.removeEventListener('issueReported', handleIssueReported);
    };
  }, []);

  const fetchIssues = async () => {
    try {
      setLoading(true);
      
      // First try to get all issues (for admins)
      let { data, error } = await supabase
        .from('issues')
        .select('*')
        .order('created_at', { ascending: false });

      // If that fails due to RLS, try to get only user's issues
      if (error && user) {
        const { data: userData, error: userError } = await supabase
          .from('issues')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        
        if (userError) {
          console.error('Error fetching user issues:', userError);
          return;
        }
        data = userData;
      } else if (error) {
        console.error('Error fetching issues:', error);
        return;
      }

      setIssues(data || []);
    } catch (error) {
      console.error('Error fetching issues:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string | null) => {
    switch (status) {
      case "resolved":
        return <CheckCircle className="w-4 h-4" />;
      case "in-progress":
      case "in_progress":
        return <Clock className="w-4 h-4" />;
      case "submitted":
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case "resolved":
        return <Badge className="status-resolved">Resolved</Badge>;
      case "in-progress":
      case "in_progress":
        return <Badge className="status-progress">In Progress</Badge>;
      case "submitted":
        return <Badge className="status-submitted">Submitted</Badge>;
      default:
        return <Badge variant="secondary">{status || "Unknown"}</Badge>;
    }
  };

  const filteredIssues = issues.filter(issue => {
    const matchesSearch = issue.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (issue.location_address || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                         issue.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || issue.status === statusFilter || (statusFilter === 'in-progress' && issue.status === 'in_progress');
    const matchesCategory = categoryFilter === "all" || issue.category.toLowerCase() === categoryFilter;
    
    return matchesSearch && matchesStatus && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-muted/20 py-8">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4">Track Your Issues</h1>
          <p className="text-lg text-muted-foreground">
            Monitor the progress of your reported civic issues and see community reports.
          </p>
          <Button 
            onClick={fetchIssues} 
            variant="outline" 
            className="mt-4"
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh Issues
          </Button>
        </div>

        {/* Filters */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filter Issues
            </CardTitle>
            <CardDescription>
              Use the filters below to find specific issues or browse by category and status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by ID, description, or location"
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
                <label className="text-sm font-medium">Category</label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="pothole">Pothole</SelectItem>
                    <SelectItem value="streetlight">Streetlight</SelectItem>
                    <SelectItem value="garbage">Garbage</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Issues List */}
        <div className="space-y-6">
          {loading ? (
            <Card className="text-center py-12">
              <CardContent>
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <Clock className="w-8 h-8 text-muted-foreground animate-spin" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2">Loading Issues...</h3>
                <p className="text-muted-foreground">
                  Please wait while we fetch the latest issues.
                </p>
              </CardContent>
            </Card>
          ) : filteredIssues.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2">No Issues Found</h3>
                <p className="text-muted-foreground">
                  {issues.length === 0 
                    ? "No issues have been reported yet. Be the first to report an issue!"
                    : "Try adjusting your search criteria or report a new issue."
                  }
                </p>
                <Button className="mt-4" asChild>
                  <a href="/report">Report New Issue</a>
                </Button>
              </CardContent>
            </Card>
          ) : (
            filteredIssues.map((issue) => (
              <Card key={issue.id} className="card-premium">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-hero rounded-lg flex items-center justify-center">
                        {getStatusIcon(issue.status)}
                      </div>
                      <div>
                        <CardTitle className="text-lg">Issue #{issue.id}</CardTitle>
                        <CardDescription className="flex items-center gap-4 mt-1">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {issue.location_address || "Location not specified"}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(issue.created_at).toLocaleDateString()}
                          </span>
                        </CardDescription>
                      </div>
                    </div>
                    {getStatusBadge(issue.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium text-foreground mb-1">Category: {issue.category}</h4>
                      <p className="text-muted-foreground">{issue.description}</p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-foreground">Department:</span>
                        <p className="text-muted-foreground">{issue.assigned_department || "Not assigned"}</p>
                      </div>
                      <div>
                        <span className="font-medium text-foreground">Submitted:</span>
                        <p className="text-muted-foreground">
                          {new Date(issue.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium text-foreground">
                          {issue.status === "resolved" ? "Resolved:" : "Expected Resolution:"}
                        </span>
                        <p className="text-muted-foreground">
                          {issue.updated_at && issue.status === "resolved"
                            ? new Date(issue.updated_at).toLocaleDateString()
                            : "TBD"
                          }
                        </p>
                      </div>
                    </div>

                    {/* Progress Tracker */}
                    <div className="border-t border-border pt-4">
                      <div className="flex items-center justify-between relative">
                        <div className="absolute top-2 left-0 right-0 h-0.5 bg-muted"></div>
                        <div 
                          className="absolute top-2 left-0 h-0.5 bg-primary transition-all duration-500"
                          style={{ 
                            width: issue.status === "submitted" ? "33%" : 
                                   issue.status === "in-progress" ? "66%" : 
                                   issue.status === "resolved" ? "100%" : "33%" 
                          }}
                        ></div>
                        
                        {["Submitted", "In Progress", "Resolved"].map((step, index) => {
                          const isActive = 
                            (index === 0) ||
                            (index === 1 && (issue.status === "in-progress" || issue.status === "resolved")) ||
                            (index === 2 && issue.status === "resolved");
                          
                          return (
                            <div key={step} className="flex flex-col items-center relative">
                              <div className={`w-4 h-4 rounded-full border-2 ${
                                isActive 
                                  ? "bg-primary border-primary" 
                                  : "bg-background border-muted"
                              }`}></div>
                              <span className={`text-xs mt-2 ${
                                isActive ? "text-primary font-medium" : "text-muted-foreground"
                              }`}>
                                {step}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Map Placeholder */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              Issues Map View
            </CardTitle>
            <CardDescription>
              Interactive map showing all reported issues in your area (coming soon).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-96 bg-muted rounded-lg flex items-center justify-center">
              <div className="text-center">
                <MapPin className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">Map View Coming Soon</h3>
                <p className="text-muted-foreground">
                  Interactive map with color-coded issue markers will be available soon.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TrackIssues;