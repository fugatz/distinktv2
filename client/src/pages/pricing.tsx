import React, { useState } from "react";
import { Check, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth";
import { Helmet } from 'react-helmet';

type FeatureItem = {
  text: string;
  included: boolean;
  tooltip?: string;
};

type PricingTier = {
  name: string;
  price: string;
  description: string;
  features: FeatureItem[];
  buttonText: string;
  buttonVariant?: "default" | "outline";
  highlight?: boolean;
  badge?: string;
};

// Client pricing tiers
const clientTiers: PricingTier[] = [
  {
    name: "Discovery Access",
    price: "Free",
    description: "Perfect for exploring what Distinkt.co can offer your production needs.",
    features: [
      { text: "AI-powered Creative Partner matching", included: true, tooltip: "Our AI matches Creative Partners to your project brief based on style, experience, and past work" },
      { text: "Curated staff picks", included: true, tooltip: "Handpicked Creative Partner recommendations tailored to your specific production needs" },
      { text: "Basic talent database access", included: true },
      { text: "Self-service Creative Partner selection", included: true },
      { text: "Standard contract templates", included: true },
      { text: "Agency staff support", included: false },
      { text: "Advanced filtering", included: false },
      { text: "Priority Creative Partner introductions", included: false },
      { text: "Contract negotiation assistance", included: false },
      { text: "Dedicated project manager", included: false },
    ],
    buttonText: "Get Started",
    buttonVariant: "outline",
  },
  {
    name: "Professional Package",
    price: "$2,000",
    description: "Enhanced access and support for professional production teams.",
    features: [
      { text: "AI-powered Creative Partner matching", included: true },
      { text: "Curated staff picks", included: true },
      { text: "Full database access with advanced filtering", included: true, tooltip: "Access our complete database with detailed filtering options for finding the perfect Creative Partner" },
      { text: "Priority introduction to top Creative Partners", included: true, tooltip: "Jump the queue and get introduced to in-demand Creative Partners first" },
      { text: "Contract negotiation assistance", included: true },
      { text: "Regular support from agency representatives", included: true },
      { text: "Monthly industry insights report", included: true, tooltip: "Exclusive reports on industry trends, Creative Partner availability, and market conditions" },
      { text: "Dedicated project manager", included: false },
      { text: "Strategic talent planning", included: false },
      { text: "Production partnership opportunities", included: false },
    ],
    buttonText: "Start Free Trial",
    highlight: true,
    badge: "Popular",
  },
  {
    name: "Production Partner",
    price: "Custom",
    description: "Full-service support for high-volume production companies.",
    features: [
      { text: "AI-powered Creative Partner matching", included: true },
      { text: "Curated staff picks", included: true },
      { text: "Full database access with advanced filtering", included: true },
      { text: "Dedicated project manager for 4+ productions annually", included: true, tooltip: "A single point of contact dedicated to your productions throughout the year" },
      { text: "Strategic talent planning", included: true, tooltip: "Planning for your annual production schedule with top talent reserved in advance" },
      { text: "Production partnership opportunities", included: true },
      { text: "Expert briefings on global production trends", included: true },
      { text: "Location scouting recommendations", included: true },
      { text: "Quarterly industry forecast reports", included: true },
      { text: "First access to emerging directors", included: true, tooltip: "Be the first to work with rising talent before they break into the mainstream" },
    ],
    buttonText: "Contact Sales",
    buttonVariant: "outline",
  },
];

// Director pricing tiers
const directorTiers: PricingTier[] = [
  {
    name: "Standard Representation",
    price: "10% Commission",
    description: "Our standard representation package for directors.",
    features: [
      { text: "AI-powered project matching", included: true, tooltip: "Get matched with projects that align with your style, experience, and interests" },
      { text: "Dedicated profile page", included: true },
      { text: "Project opportunity notifications", included: true },
      { text: "Portfolio showcase", included: true },
      { text: "Standard contract negotiation", included: true },
      { text: "Professional client introductions", included: true, tooltip: "We handle all communications and introductions with potential clients" },
      { text: "Treatment submission support", included: true },
      { text: "Client feedback management", included: true },
      { text: "Career development guidance", included: true },
      { text: "Enhanced promotion to clients", included: true, tooltip: "Your work is highlighted in curated selections to premium clients" },
    ],
    buttonText: "Apply Now",
    highlight: true,
    badge: "Standard Rate",
  },
  {
    name: "Premium Partnership",
    price: "10% Commission",
    description: "Additional benefits for directors with established track records.",
    features: [
      { text: "All Standard Representation features", included: true },
      { text: "Featured placement in searches", included: true, tooltip: "Priority positioning when clients search for directors with your specialties" },
      { text: "Advanced project pipeline access", included: true },
      { text: "Exclusive industry networking events", included: true },
      { text: "Enhanced treatment development support", included: true },
      { text: "Production team recommendations", included: true },
      { text: "Strategic career planning sessions", included: true, tooltip: "Quarterly sessions to review your portfolio and plan your career trajectory" },
      { text: "Custom showreel development", included: true },
      { text: "Press and awards submission support", included: true },
    ],
    buttonText: "Apply Now",
    buttonVariant: "outline",
  },
];

// Feature comparison component
const PricingTiers = ({ tiers }: { tiers: PricingTier[] }) => (
  <div className="mt-16 grid gap-8 lg:grid-cols-3 max-w-7xl mx-auto px-4">
    {tiers.map((tier) => (
      <Card
        key={tier.name}
        className={`flex flex-col justify-between ${
          tier.highlight
            ? "border-primary/50 shadow-lg shadow-primary/10 relative"
            : ""
        }`}
      >
        {tier.badge && (
          <div className="absolute -top-3 right-4">
            <Badge
              variant="default"
              className="text-white font-medium px-4 py-1"
            >
              {tier.badge}
            </Badge>
          </div>
        )}
        <div>
          <CardHeader className="pb-2">
            <h3 className="text-xl font-semibold">{tier.name}</h3>
            <div className="mt-1 flex items-baseline gap-x-1">
              <span className="text-3xl sm:text-4xl font-bold tracking-tight">
                {tier.price}
              </span>
              {tier.price !== "Free" && tier.price !== "Custom" && !tier.price.includes("Commission") && (
                <span className="text-base text-muted-foreground">/month</span>
              )}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {tier.description}
            </p>
          </CardHeader>
          <CardContent className="mt-2">
            <ul className="space-y-3">
              {tier.features.map((feature, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm"
                >
                  <div className="flex-shrink-0">
                    {feature.included ? (
                      <Check className="h-5 w-5 text-green-500" />
                    ) : (
                      <div className="h-5 w-5 rounded-full border border-muted flex items-center justify-center">
                        <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground"></div>
                      </div>
                    )}
                  </div>
                  <span
                    className={
                      feature.included
                        ? ""
                        : "text-muted-foreground line-through"
                    }
                  >
                    {feature.text}
                    {feature.tooltip && feature.included && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3.5 w-3.5 inline-block ml-1 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="w-60 text-xs">{feature.tooltip}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </div>
        <CardFooter className="pt-6">
          <Button
            variant={tier.buttonVariant || "default"}
            className={`w-full ${tier.highlight ? "bg-primary hover:bg-primary/90" : ""}`}
          >
            {tier.buttonText}
          </Button>
        </CardFooter>
      </Card>
    ))}
  </div>
);

// Director commission structure component
const DirectorCommissionStructure = () => (
  <div className="mt-24 bg-muted rounded-lg p-8 max-w-4xl mx-auto">
    <h2 className="text-2xl font-bold">Commission Structure for Directors</h2>
    <div className="mt-6 space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Standard Commission Rate</h3>
        <p className="mt-2 text-muted-foreground">
          Flat 10% commission rate across all tiers (industry standard for certified talent agencies)
        </p>
      </div>
      
      <div>
        <h3 className="text-lg font-semibold">Additional Production Partnership Services</h3>
        <ul className="mt-2 space-y-2 text-muted-foreground">
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            Creative development support
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            Production coordination services
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            Post-production network access
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            Distribution channel facilitation
          </li>
        </ul>
      </div>
    </div>
  </div>
);

// Client benefits component
const ClientBenefits = () => (
  <div className="mt-24 bg-muted rounded-lg p-8 max-w-4xl mx-auto">
    <h2 className="text-2xl font-bold">Benefits for Clients</h2>
    <div className="mt-6 space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Access to Exceptional Talent</h3>
        <p className="mt-2 text-muted-foreground">
          All plans include access to our exclusive network of vetted, professional directors - from rising stars to award-winning veterans.
        </p>
      </div>
      
      <div>
        <h3 className="text-lg font-semibold">Guaranteed Quality Assurance</h3>
        <ul className="mt-2 space-y-2 text-muted-foreground">
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            Thorough vetting of all represented directors
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            Quality-assured work portfolio
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            Professional-level communication standards
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            Contractual delivery guarantees
          </li>
        </ul>
      </div>
    </div>
  </div>
);

// Contact section
const ContactSection = () => (
  <div className="mt-16 text-center">
    <h2 className="text-2xl font-bold">Have Questions?</h2>
    <p className="mt-2 text-muted-foreground">
      Our team is ready to assist you in choosing the right plan
    </p>
    <Button variant="outline" className="mt-4">
      Contact Us
    </Button>
  </div>
);

const Pricing = () => {
  // Determine initial tab based on user role
  const { user } = useAuth();
  const initialTab = user?.role === "director" ? "director" : "client";
  const [activeTab, setActiveTab] = useState(initialTab);

  return (
    <>
      <Helmet>
        <title>Pricing | Distinkt.co</title>
      </Helmet>
      
      <div className="min-h-screen bg-[#6a8d8d]">
        <div className="py-12 sm:py-16">
          <div className="text-center max-w-4xl mx-auto px-6">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-black">
              Pricing Plans
            </h1>
            <p className="mt-6 text-xl text-black max-w-2xl mx-auto">
              Choose the perfect plan for your needs on the Distinkt.co platform.
            </p>

            <div className="mt-8">
              <Tabs
                defaultValue={activeTab}
                className="w-full max-w-md mx-auto"
                onValueChange={setActiveTab}
              >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="client">For Clients</TabsTrigger>
                <TabsTrigger value="director">For Directors</TabsTrigger>
              </TabsList>
              
              <TabsContent value="client" className="mt-6 text-left">
                <p className="text-base text-muted-foreground">
                  Select from our range of client plans designed to connect you with the perfect directors for your production needs.
                </p>
              </TabsContent>
              
              <TabsContent value="director" className="mt-6 text-left">
                <p className="text-base text-muted-foreground">
                  Join our roster of exceptional directors and benefit from our industry-standard representation model.
                </p>
              </TabsContent>
              </Tabs>
            </div>
          </div>

          {activeTab === "client" ? (
          <>
            <PricingTiers tiers={clientTiers} />
            <ClientBenefits />
          </>
        ) : (
          <>
            <PricingTiers tiers={directorTiers} />
            <DirectorCommissionStructure />
          </>
        )}

        <ContactSection />
        </div>
      </div>
    </>
  );
};

export default Pricing;