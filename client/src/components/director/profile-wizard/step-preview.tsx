import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getInitials } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Play, MapPin, Award, Link as LinkIcon, Globe, Mail, Phone, FileText } from "lucide-react";
import { BasicInfoFormValues } from "./step-basic-info";
import { PortfolioFormValues } from "./step-portfolio";
import { ProfessionalFormValues } from "./step-professional";
import { TagsFormValues } from "./step-tags";

// Combine all form values
interface CombinedFormValues {
  basicInfo: BasicInfoFormValues;
  portfolio: PortfolioFormValues;
  professional: ProfessionalFormValues;
  tags: TagsFormValues;
}

interface PreviewStepProps {
  formValues: CombinedFormValues;
  photoUrl?: string;
}

export function PreviewStep({ formValues, photoUrl }: PreviewStepProps) {
  // Fetch all tags to display selected ones
  const { data: allTags = [] } = useQuery<{id: number, name: string, category: string}[]>({
    queryKey: ['/api/tags'],
  });

  // Get selected tag names
  const selectedTagNames = formValues.tags.tags
    .map(tagId => {
      const tag = allTags.find(tag => tag.id === tagId);
      return tag ? tag.name : "";
    })
    .filter(name => name !== "");

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Preview Your Profile</h3>
        <p className="text-sm text-muted-foreground mt-1">
          This is how your profile will appear to clients.
        </p>
      </div>

      <div className="bg-white border rounded-lg overflow-hidden shadow-sm">
        {/* Profile Header */}
        <div className="px-6 py-6 flex flex-col md:flex-row md:items-center">
          <div className="flex items-center space-x-5 flex-grow">
            <Avatar className="h-20 w-20 rounded-md border">
              <AvatarImage src={photoUrl} alt={formValues.basicInfo.name} />
              <AvatarFallback className="text-xl">
                {getInitials(formValues.basicInfo.name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold">{formValues.basicInfo.name}</h1>
              <div className="flex items-center text-muted-foreground mt-1">
                <MapPin className="h-4 w-4 mr-1" />
                <span>{formValues.basicInfo.location}</span>
              </div>
              {formValues.basicInfo.website && (
                <div className="flex items-center text-muted-foreground mt-1">
                  <Globe className="h-4 w-4 mr-1" />
                  <span>{formValues.basicInfo.website}</span>
                </div>
              )}
            </div>
          </div>
          <div className="mt-4 md:mt-0 flex space-x-3">
            <Button variant="outline">
              <Mail className="h-4 w-4 mr-2" />
              Contact
            </Button>
            <Button>
              View Full Profile
            </Button>
          </div>
        </div>

        {/* Featured Reel (if provided) */}
        {formValues.portfolio.reelUrl && (
          <div className="aspect-video bg-gray-100 flex items-center justify-center relative">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="rounded-full bg-primary/90 h-16 w-16 flex items-center justify-center">
                <Play className="h-8 w-8 text-white ml-1" />
              </div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-6">
              <h3 className="text-white text-lg font-medium">Featured Showreel</h3>
            </div>
          </div>
        )}

        {/* Short Bio Section */}
        <div className="p-6 border-b">
          <h2 className="text-lg font-semibold mb-2">About</h2>
          <p className="text-muted-foreground">{formValues.basicInfo.bio}</p>
        </div>

        {/* Portfolio Preview */}
        <div className="p-6 border-b">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Portfolio</h2>
            <span className="text-sm text-muted-foreground">{formValues.portfolio.items.length} Items</span>
          </div>
          
          {formValues.portfolio.items.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {formValues.portfolio.items.slice(0, 3).map((item, index) => (
                <Card key={index} className="overflow-hidden">
                  <div className="aspect-video bg-gray-100 flex items-center justify-center relative">
                    <Play className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <CardContent className="p-3">
                    <h3 className="font-medium truncate">{item.title}</h3>
                    <div className="flex text-xs text-muted-foreground mt-1">
                      <span className="mr-2">{item.category}</span>
                      {item.client && <span>Client: {item.client}</span>}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {formValues.portfolio.items.length > 3 && (
                <Card className="border-dashed flex items-center justify-center">
                  <CardContent className="p-4 text-center">
                    <div className="text-muted-foreground">+{formValues.portfolio.items.length - 3} more items</div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <div className="text-center py-6 text-muted-foreground">
              Add portfolio items to showcase your work.
            </div>
          )}
        </div>

        {/* Tags Preview */}
        <div className="p-6 border-b">
          <h2 className="text-lg font-semibold mb-4">Tags & Expertise</h2>
          {selectedTagNames.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {selectedTagNames.map((tag, index) => (
                <Badge key={index} variant="secondary">{tag}</Badge>
              ))}
            </div>
          ) : (
            <div className="text-muted-foreground">No tags selected.</div>
          )}
        </div>

        {/* Professional Details */}
        <div className="p-6 border-b">
          <h2 className="text-lg font-semibold mb-4">Professional Details</h2>
          
          <div className="space-y-4">
            {/* Awards */}
            {formValues.professional.awards && formValues.professional.awards.length > 0 && (
              <div>
                <h3 className="text-md font-medium flex items-center mb-2">
                  <Award className="h-4 w-4 mr-2" />
                  Awards & Recognition
                </h3>
                <div className="flex flex-wrap gap-2">
                  {formValues.professional.awards.map((award, index) => (
                    <Badge key={index} variant="outline">{award}</Badge>
                  ))}
                </div>
              </div>
            )}
            
            {/* Experience */}
            {formValues.professional.yearsExperience && (
              <div>
                <h3 className="text-md font-medium mb-1">Experience</h3>
                <p className="text-muted-foreground">
                  {formValues.professional.yearsExperience} years of directing experience
                </p>
              </div>
            )}
            
            {/* Travel Willingness */}
            {formValues.professional.travelWillingness && (
              <div>
                <Badge variant="outline" className="bg-green-50">Available for Travel</Badge>
              </div>
            )}
            
            {/* Press Content */}
            {formValues.professional.pressContent && (
              <div>
                <h3 className="text-md font-medium flex items-center mb-2">
                  <FileText className="h-4 w-4 mr-2" />
                  Press & Media
                </h3>
                <blockquote className="pl-4 border-l-2 border-muted-foreground/30 italic text-muted-foreground">
                  {formValues.professional.pressContent}
                </blockquote>
              </div>
            )}
            
            {/* Contact Info */}
            {formValues.professional.contactInfo && (
              <div>
                <h3 className="text-md font-medium flex items-center mb-2">
                  <Phone className="h-4 w-4 mr-2" />
                  Contact Information
                </h3>
                <p className="text-muted-foreground">{formValues.professional.contactInfo}</p>
              </div>
            )}
          </div>
        </div>

        {/* Extended Bio */}
        <div className="p-6">
          <h2 className="text-lg font-semibold mb-2">About {formValues.basicInfo.name}</h2>
          <div className="text-muted-foreground prose prose-sm max-w-none">
            {formValues.professional.extendedBio.split('\n').map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </div>
      </div>

      <div className="text-center text-sm text-muted-foreground">
        This is a preview of how your profile will appear. Click "Complete" to save your changes.
      </div>
    </div>
  );
}