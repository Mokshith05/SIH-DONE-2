import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, FileText, TrendingUp, Shield, Users, Clock } from "lucide-react";
import heroImage from "@/assets/hero-city.jpg";
import { useAuth } from "@/hooks/useAuth";

const Home = () => {
  const { isAdmin } = useAuth();

  const features = [
    {
      icon: FileText,
      title: "Report Issues",
      description: "Easily report civic issues with photos, location, and detailed descriptions.",
      link: "/report"
    },
    {
      icon: MapPin,
      title: "Track Progress",
      description: "Monitor the status of your reports and see real-time updates on the map.",
      link: "/track"
    },
    {
      icon: Shield,
      title: "Admin Dashboard",
      description: "Municipal staff can manage, assign, and resolve issues efficiently.",
      link: "/admin"
    }
  ].filter((f) => !(isAdmin && f.link === "/report"));

  const stats = [
    { label: "Issues Resolved", value: "2,847", icon: TrendingUp },
    { label: "Active Citizens", value: "12,439", icon: Users },
    { label: "Avg Response Time", value: "2.3 days", icon: Clock }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[600px] flex items-center justify-center overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${heroImage})` }}
        />
        <div className="absolute inset-0 bg-gradient-overlay" />
        
        <div className="relative z-10 text-center text-white px-4 max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 animate-fade-in">
            Empowering Citizens.<br />
            <span className="text-blue-200">Improving Cities.</span>
          </h1>
          <p className="text-xl md:text-2xl mb-8 text-blue-100 animate-slide-up max-w-2xl mx-auto">
            Report civic issues, track their resolution, and help build stronger communities through transparent civic engagement.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-scale-in">
            {!isAdmin && (
              <Link to="/report">
                <Button size="lg" className="btn-hero text-lg px-8 py-4">
                  <FileText className="w-5 h-5 mr-2" />
                  Report an Issue
                </Button>
              </Link>
            )}
            <Link to="/track">
              <Button size="lg" variant="outline" className="btn-outline-hero text-lg px-8 py-4 border-white text-white hover:bg-white hover:text-primary">
                <MapPin className="w-5 h-5 mr-2" />
                Track Issues
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <div key={index} className="text-center animate-fade-in">
                  <div className="w-16 h-16 bg-gradient-hero rounded-full flex items-center justify-center mx-auto mb-4 shadow-medium">
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <div className="text-3xl font-bold text-primary mb-2">{stat.value}</div>
                  <div className="text-muted-foreground font-medium">{stat.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-foreground mb-4">How It Works</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Our platform connects citizens with their local government for faster, more transparent issue resolution.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Link key={index} to={feature.link} className="group">
                  <Card className="card-premium h-full group-hover:shadow-strong group-hover:-translate-y-1 transition-all duration-300">
                    <CardContent className="p-8 text-center">
                      <div className="w-20 h-20 bg-gradient-hero rounded-xl flex items-center justify-center mx-auto mb-6 shadow-medium group-hover:shadow-strong transition-all duration-300">
                        <Icon className="w-10 h-10 text-white" />
                      </div>
                      <h3 className="text-2xl font-bold text-foreground mb-4">{feature.title}</h3>
                      <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-hero text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-6">Ready to Make a Difference?</h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Join thousands of citizens working together to improve their communities. Report your first issue today.
          </p>
          {!isAdmin && (
            <Link to="/report">
              <Button size="lg" variant="secondary" className="text-lg px-8 py-4 hover:shadow-strong transition-all duration-300">
                <FileText className="w-5 h-5 mr-2" />
                Get Started Now
              </Button>
            </Link>
          )}
        </div>
      </section>
    </div>
  );
};

export default Home;