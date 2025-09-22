import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Camera, MapPin, Send, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const ReportIssue = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    category: "",
    description: "",
    location: "",
    photo: null as File | null
  });
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (formData.photo) {
      const objectUrl = URL.createObjectURL(formData.photo);
      setPhotoPreviewUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    } else {
      setPhotoPreviewUrl(null);
    }
  }, [formData.photo]);

  // Must match DB CHECK constraint in migrations: ('pothole','streetlight','garbage','water','traffic','other')
  const categories = [
    { value: "pothole", label: "Pothole" },
    { value: "streetlight", label: "Streetlight" },
    { value: "garbage", label: "Garbage" },
    { value: "water", label: "Water" },
    { value: "traffic", label: "Traffic" },
    { value: "other", label: "Other" }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to report an issue.",
        variant: "destructive"
      });
      return;
    }

    if (!formData.category || !formData.description || !formData.location) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Parse location coordinates if provided
      let locationAddress = formData.location;
      let locationLat = null;
      let locationLng = null;

      // Check if location is in coordinate format (lat, lng)
      const coordMatch = formData.location.match(/^(-?\d+\.?\d*),\s*(-?\d+\.?\d*)$/);
      if (coordMatch) {
        locationLat = parseFloat(coordMatch[1]);
        locationLng = parseFloat(coordMatch[2]);
        locationAddress = `Coordinates: ${formData.location}`;
      }

      // Normalize/validate category against DB constraint
      const allowedCategories = ["pothole","streetlight","garbage","water","traffic","other"] as const;
      let categoryForInsert = formData.category;
      if (!allowedCategories.includes(categoryForInsert as any)) {
        categoryForInsert = 'other';
      }

      // Upload photo if provided
      let photoUrl = null;
      if (formData.photo) {
        try {
          const fileExt = formData.photo.name.split('.').pop();
          const fileName = `${user.id}-${Date.now()}.${fileExt}`;
          const filePath = `issue-photos/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from('issue-photos')
            .upload(filePath, formData.photo);

          if (uploadError) {
            console.error('Error uploading photo:', uploadError);
            // Don't show error toast for storage issues, just continue without photo
          } else {
            // Store the storage file path (more reliable for private buckets). We'll sign it when viewing.
            photoUrl = filePath;
          }
        } catch (error) {
          console.error('Error uploading photo:', error);
          // Continue without photo if upload fails
        }
      }

      // Insert issue into database
      const { data, error } = await supabase
        .from('issues')
        .insert({
          user_id: user.id,
          title: `${formData.category ? formData.category.charAt(0).toUpperCase() + formData.category.slice(1) : 'Civic'} Issue`,
          category: categoryForInsert,
          description: formData.description,
          location_address: locationAddress,
          location_lat: locationLat,
          location_lng: locationLng,
          photo_url: photoUrl,
          status: 'submitted',
          priority: 'medium'
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      toast({
        title: "Issue Reported Successfully!",
        description: `Your report has been submitted with ID #${data.id}. You can track it in the Track Issues section.`,
      });

      // Dispatch custom event to refresh issues list
      window.dispatchEvent(new CustomEvent('issueReported'));

      // Reset form
      setFormData({
        category: "",
        description: "",
        location: "",
        photo: null
      });
      setPhotoPreviewUrl(null);

    } catch (error: any) {
      console.error('Error submitting issue:', error);
      const msg = error?.message || 'There was an error submitting your issue. Please try again.';
      toast({
        title: "Submission Failed",
        description: msg,
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Optional size guard: 10MB
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please upload an image up to 10MB.",
          variant: "destructive",
        });
        return;
      }
      setFormData({ ...formData, photo: file });
    }
  };

  const detectLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setFormData({ 
            ...formData, 
            location: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}` 
          });
          toast({
            title: "Location Detected",
            description: "Your current location has been automatically filled in.",
          });
        },
        () => {
          toast({
            title: "Location Error",
            description: "Unable to detect your location. Please enter it manually.",
            variant: "destructive"
          });
        }
      );
    }
  };

  return (
    <div className="min-h-screen bg-muted/20 py-8">
      <div className="container mx-auto px-4 max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4">Report a Civic Issue</h1>
          <p className="text-lg text-muted-foreground">
            Help improve your community by reporting issues that need attention.
          </p>
        </div>

        <Card className="card-premium">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="w-6 h-6 text-primary" />
              Issue Details
            </CardTitle>
            <CardDescription>
              Please provide as much detail as possible to help us resolve the issue quickly.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Category Selection */}
              <div className="space-y-2">
                <Label htmlFor="category">Issue Category</Label>
                <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an issue category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Photo Upload */}
              <div className="space-y-2">
                <Label htmlFor="photo">Upload Photo</Label>
                <div
                  className="border-2 border-dashed border-input-border rounded-lg p-6 text-center cursor-pointer"
                  onClick={() => document.getElementById('photo')?.click()}
                >
                  <input
                    id="photo"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <div className="flex flex-col items-center gap-3">
                    <Upload className="w-12 h-12 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {formData.photo ? formData.photo.name : "Click to upload a photo"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PNG, JPG, GIF up to 10MB
                      </p>
                    </div>
                    {photoPreviewUrl && (
                      <div className="mt-3 w-full">
                        <div className="aspect-video overflow-hidden rounded-lg border border-border bg-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photoPreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Location */}
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <div className="flex gap-2">
                  <Input
                    id="location"
                    placeholder="Enter address or coordinates"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="flex-1"
                  />
                  <Button type="button" variant="outline" onClick={detectLocation}>
                    <MapPin className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Click the map icon to use your current location
                </p>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Please describe the issue in detail. Include any relevant information that would help municipal staff understand and resolve the problem."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="min-h-32"
                />
              </div>

              {/* Submit Button */}
              <Button type="submit" className="w-full btn-hero" disabled={isSubmitting}>
                <Send className="w-5 h-5 mr-2" />
                {isSubmitting ? "Submitting..." : "Submit Report"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="mt-6 bg-primary-light border-primary/20">
          <CardContent className="p-6">
            <h3 className="font-semibold text-primary mb-2">What happens next?</h3>
            <ul className="text-sm text-primary/80 space-y-1">
              <li>• Your report will be reviewed within 24 hours</li>
              <li>• You'll receive a confirmation email with a tracking ID</li>
              <li>• Municipal staff will be assigned to resolve the issue</li>
              <li>• You can track progress on the Track Issues page</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReportIssue;