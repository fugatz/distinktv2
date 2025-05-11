import React from 'react';
import { WizardStepProps } from './wizard-layout';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getInitials } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Video, MapPin, Globe, Award, Calendar, Briefcase } from 'lucide-react';

export const PreviewStep: React.FC<WizardStepProps> = ({ 
  profile
}) => {
  const isComplete = (field: string | undefined) => !!field && field.trim() !== '';

  const formatCategory = (category: string) => {
    return category.replace('_', ' ').replace(/\\b\\w/g, (l) => l.toUpperCase());
  };
  
  const completionChecklist = [
    { name: 'Basic Info', isComplete: isComplete(profile.name) && isComplete(profile.location) && isComplete(profile.bio) },
    { name: 'Profile Image', isComplete: isComplete(profile.profileImageUrl) },
    { name: 'Reel', isComplete: isComplete(profile.reelUrl) },
    { name: 'Portfolio', isComplete: profile.portfolio && profile.portfolio.length > 0 },
    { name: 'Extended Bio', isComplete: isComplete(profile.extendedBio) },
    { name: 'Tags', isComplete: profile.tags && profile.tags.length > 0 },
    { name: 'Contact Info', isComplete: isComplete(profile.contactInfo) },
  ];
  
  const completionPercentage = Math.round(
    (completionChecklist.filter(item => item.isComplete).length / completionChecklist.length) * 100
  );
  
  return (
    <div className="space-y-6">
      {/* Profile Completion */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile Completion: {completionPercentage}%</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="w-full bg-muted rounded-full h-2.5">
            <div
              className="bg-primary h-2.5 rounded-full"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-3 mt-4">
            {completionChecklist.map((item, i) => (
              <div key={i} className="flex items-center">
                <div className={`w-4 h-4 rounded-full mr-2 ${item.isComplete ? 'bg-green-500' : 'bg-muted-foreground/40'}`} />
                <span className={item.isComplete ? 'text-sm' : 'text-sm text-muted-foreground'}>
                  {item.name}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      
      {/* Missing Items Alert */}
      {completionPercentage < 100 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Missing Information</AlertTitle>
          <AlertDescription>
            Your profile is incomplete. Please go back to previous steps to complete all required information.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Profile Header */}
      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-shrink-0">
          <Avatar className="w-32 h-32 border-2 border-muted">
            <AvatarImage src={profile.profileImageUrl} alt={profile.name} />
            <AvatarFallback className="text-2xl">{profile.name ? getInitials(profile.name) : "?"}</AvatarFallback>
          </Avatar>
        </div>
        
        <div className="flex-grow space-y-3">
          <h2 className="text-2xl font-bold">{profile.name || "Your Name"}</h2>
          
          <div className="flex flex-wrap gap-2">
            {profile.location && (
              <Badge variant="outline" className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {profile.location}
              </Badge>
            )}
            
            {profile.website && (
              <Badge variant="outline" className="flex items-center gap-1">
                <Globe className="h-3 w-3" />
                Website
              </Badge>
            )}
            
            {profile.experienceLevel && (
              <Badge variant="outline" className="flex items-center gap-1">
                <Briefcase className="h-3 w-3" />
                {profile.experienceLevel.replace('_', ' ')}
              </Badge>
            )}
          </div>
          
          <p className="text-muted-foreground">
            {profile.bio || "Your bio will appear here. Add a compelling summary of your work and style."}
          </p>
          
          {profile.tags && profile.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-2">
              {profile.tags.slice(0, 8).map(tag => (
                <Badge key={tag.id} variant="secondary" className="text-xs">
                  {tag.name}
                </Badge>
              ))}
              {profile.tags.length > 8 && (
                <Badge variant="outline" className="text-xs">
                  +{profile.tags.length - 8} more
                </Badge>
              )}
            </div>
          )}
        </div>
      </div>
      
      <Separator />
      
      {/* Reel */}
      {profile.reelUrl && (
        <div className="space-y-3">
          <h3 className="text-lg font-medium flex items-center gap-2">
            <Video className="h-5 w-5" />
            Director's Reel
          </h3>
          
          <div className="aspect-video bg-muted rounded-md overflow-hidden relative">
            {profile.reelThumbnailUrl ? (
              <img 
                src={profile.reelThumbnailUrl} 
                alt="Reel thumbnail" 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <Video className="h-10 w-10 text-muted-foreground" />
              </div>
            )}
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
                  <Video className="h-6 w-6 text-primary-foreground" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Portfolio Preview */}
      {profile.portfolio && profile.portfolio.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Featured Work</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {profile.portfolio.slice(0, 3).map((item, index) => (
              <Card key={index} className="overflow-hidden">
                <div className="aspect-video bg-muted">
                  {item.thumbnailUrl ? (
                    <img 
                      src={item.thumbnailUrl} 
                      alt={item.title} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Video className="h-10 w-10 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <CardContent className="p-3">
                  <div className="font-medium truncate">{item.title}</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                    <span>{formatCategory(item.category)}</span>
                    {item.year && (
                      <>
                        <span>•</span>
                        <span className="flex items-center">
                          <Calendar className="h-3 w-3 mr-1" />
                          {item.year}
                        </span>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          {profile.portfolio.length > 3 && (
            <div className="text-sm text-muted-foreground text-center">
              +{profile.portfolio.length - 3} more projects
            </div>
          )}
        </div>
      )}
      
      <Separator />
      
      {/* Extended Bio & Professional Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h3 className="text-lg font-medium">About</h3>
          <p className="text-sm">
            {profile.extendedBio || "Your extended bio will appear here. Add more details about your journey and approach."}
          </p>
          
          {profile.pressContent && (
            <div className="mt-4">
              <h4 className="text-sm font-medium mb-2">Press & Publications</h4>
              <p className="text-sm text-muted-foreground">{profile.pressContent}</p>
            </div>
          )}
        </div>
        
        <div className="space-y-4">
          {profile.awards && profile.awards.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <Award className="h-4 w-4" />
                Awards & Recognition
              </h4>
              <ul className="text-sm space-y-1">
                {profile.awards.slice(0, 5).map((award, index) => (
                  <li key={index} className="flex justify-between">
                    <span>{award.name}</span>
                    <span className="text-muted-foreground">{award.year}</span>
                  </li>
                ))}
                {profile.awards.length > 5 && (
                  <li className="text-muted-foreground text-xs">
                    +{profile.awards.length - 5} more awards
                  </li>
                )}
              </ul>
            </div>
          )}
          
          {profile.clients && profile.clients.length > 0 && (
            <div className="space-y-2 mt-6">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <Briefcase className="h-4 w-4" />
                Notable Clients
              </h4>
              <div className="flex flex-wrap gap-1">
                {profile.clients.slice(0, 10).map((client, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {client}
                  </Badge>
                ))}
                {profile.clients.length > 10 && (
                  <Badge variant="outline" className="text-xs">
                    +{profile.clients.length - 10} more
                  </Badge>
                )}
              </div>
            </div>
          )}
          
          {(profile.musicPreferences?.length > 0 || profile.visualReferences?.length > 0) && (
            <div className="space-y-2 mt-6">
              <h4 className="text-sm font-medium">Creative Influences</h4>
              
              {profile.musicPreferences?.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Music:</p>
                  <div className="flex flex-wrap gap-1">
                    {profile.musicPreferences.map((music, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {music}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              {profile.visualReferences?.length > 0 && (
                <div className="space-y-1 mt-2">
                  <p className="text-xs text-muted-foreground">Visual:</p>
                  <div className="flex flex-wrap gap-1">
                    {profile.visualReferences.map((visual, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {visual}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};