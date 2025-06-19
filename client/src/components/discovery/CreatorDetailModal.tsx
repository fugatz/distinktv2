import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  MapPin,
  Users,
  Eye,
  Heart,
  Star,
  ExternalLink,
  Mail,
  Calendar,
  DollarSign,
  TrendingUp,
  Award,
  Play
} from 'lucide-react';
import { getInitials, formatCurrency, formatDate } from '@/lib/utils';

interface CreatorDetailModalProps {
  creator: {
    id: number;
    displayName: string;
    bio?: string;
    shortBio?: string;
    location?: string;
    profileImageUrl?: string;
    experienceLevel: 'micro' | 'emerging' | 'established' | 'top_tier';
    creatorType: 'content_creator' | 'influencer' | 'hybrid';
    primaryPlatform?: string;
    contentNiche?: string[];
    languagesSpoken?: string[];
    socialAccounts?: Array<{
      platform: string;
      username: string;
      followersCount: number;
      verified: boolean;
      profileUrl?: string;
    }>;
    packages?: Array<{
      id: number;
      name: string;
      type: string;
      description: string;
      price: number;
      deliverables: string[];
    }>;
    portfolioItems?: Array<{
      id: number;
      title: string;
      description?: string;
      thumbnailUrl?: string;
      platform: string;
      contentType: string;
      views?: number;
      engagement?: number;
      url?: string;
    }>;
    engagementRate?: number;
    averageViews?: number;
    brandCollaborations?: number;
    contentStyles?: string[];
    specializations?: string[];
  };
  isOpen: boolean;
  onClose: () => void;
  onContact?: (creatorId: number) => void;
  onRequestQuote?: (creatorId: number, packageId?: number) => void;
}

const experienceLevelColors = {
  micro: 'bg-green-100 text-green-800',
  emerging: 'bg-blue-100 text-blue-800',
  established: 'bg-purple-100 text-purple-800',
  top_tier: 'bg-gold-100 text-gold-800'
};

const experienceLevelLabels = {
  micro: 'Micro Creator',
  emerging: 'Emerging Creator',
  established: 'Established Creator',
  top_tier: 'Top Tier Creator'
};

const creatorTypeLabels = {
  content_creator: 'Content Creator',
  influencer: 'Influencer',
  hybrid: 'Creator & Influencer'
};

export function CreatorDetailModal({
  creator,
  isOpen,
  onClose,
  onContact,
  onRequestQuote
}: CreatorDetailModalProps) {
  const totalFollowers = creator.socialAccounts?.reduce((sum, account) => sum + account.followersCount, 0) || 0;
  const isVerified = creator.socialAccounts?.some(account => account.verified);
  const primarySocial = creator.socialAccounts?.[0];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="sr-only">Creator Profile</DialogTitle>
        </DialogHeader>

        {/* Header Section */}
        <div className="relative p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
          <div className="flex items-start space-x-4">
            <div className="relative">
              <Avatar className="h-20 w-20 border-4 border-white shadow-lg">
                <AvatarImage src={creator.profileImageUrl} alt={creator.displayName} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xl">
                  {getInitials(creator.displayName)}
                </AvatarFallback>
              </Avatar>
              {isVerified && (
                <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-1">
                  <Star className="h-4 w-4 text-white fill-current" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">
                  {creator.displayName}
                </h1>
                <Badge className={`${experienceLevelColors[creator.experienceLevel]}`}>
                  {experienceLevelLabels[creator.experienceLevel]}
                </Badge>
                <Badge variant="outline">
                  {creatorTypeLabels[creator.creatorType]}
                </Badge>
              </div>

              {creator.location && (
                <div className="flex items-center text-gray-600 mb-2">
                  <MapPin className="h-4 w-4 mr-1" />
                  {creator.location}
                </div>
              )}

              {creator.shortBio && (
                <p className="text-gray-700 mb-3">{creator.shortBio}</p>
              )}

              {/* Key Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="flex items-center justify-center text-gray-600 mb-1">
                    <Users className="h-4 w-4 mr-1" />
                  </div>
                  <div className="font-bold text-lg">
                    {totalFollowers >= 1000000 
                      ? `${(totalFollowers / 1000000).toFixed(1)}M`
                      : totalFollowers >= 1000 
                      ? `${(totalFollowers / 1000).toFixed(1)}K`
                      : totalFollowers.toLocaleString()
                    }
                  </div>
                  <div className="text-xs text-gray-500">Followers</div>
                </div>

                {creator.engagementRate && (
                  <div className="text-center">
                    <div className="flex items-center justify-center text-gray-600 mb-1">
                      <Heart className="h-4 w-4 mr-1" />
                    </div>
                    <div className="font-bold text-lg">
                      {(creator.engagementRate * 100).toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-500">Engagement</div>
                  </div>
                )}

                {creator.averageViews && (
                  <div className="text-center">
                    <div className="flex items-center justify-center text-gray-600 mb-1">
                      <Eye className="h-4 w-4 mr-1" />
                    </div>
                    <div className="font-bold text-lg">
                      {creator.averageViews >= 1000000 
                        ? `${(creator.averageViews / 1000000).toFixed(1)}M`
                        : creator.averageViews >= 1000 
                        ? `${(creator.averageViews / 1000).toFixed(1)}K`
                        : creator.averageViews.toLocaleString()
                      }
                    </div>
                    <div className="text-xs text-gray-500">Avg Views</div>
                  </div>
                )}

                {creator.brandCollaborations && (
                  <div className="text-center">
                    <div className="flex items-center justify-center text-gray-600 mb-1">
                      <Award className="h-4 w-4 mr-1" />
                    </div>
                    <div className="font-bold text-lg">
                      {creator.brandCollaborations}
                    </div>
                    <div className="text-xs text-gray-500">Collaborations</div>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col space-y-2">
              {onContact && (
                <Button onClick={() => onContact(creator.id)} className="min-w-[120px]">
                  <Mail className="h-4 w-4 mr-2" />
                  Contact
                </Button>
              )}
              {onRequestQuote && (
                <Button variant="outline" onClick={() => onRequestQuote(creator.id)}>
                  <DollarSign className="h-4 w-4 mr-2" />
                  Get Quote
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="overview" className="mt-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
            <TabsTrigger value="packages">Packages</TabsTrigger>
            <TabsTrigger value="social">Social Media</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Bio */}
            {creator.bio && (
              <Card>
                <CardHeader>
                  <CardTitle>About</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 whitespace-pre-line">{creator.bio}</p>
                </CardContent>
              </Card>
            )}

            {/* Content Niches and Specializations */}
            <div className="grid md:grid-cols-2 gap-6">
              {creator.contentNiche && creator.contentNiche.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Content Niches</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {creator.contentNiche.map((niche, index) => (
                        <Badge key={index} variant="secondary">
                          {niche}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {creator.specializations && creator.specializations.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Specializations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {creator.specializations.map((spec, index) => (
                        <Badge key={index} variant="outline">
                          {spec}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Content Styles and Languages */}
            <div className="grid md:grid-cols-2 gap-6">
              {creator.contentStyles && creator.contentStyles.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Content Styles</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {creator.contentStyles.map((style, index) => (
                        <Badge key={index} variant="secondary">
                          {style}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {creator.languagesSpoken && creator.languagesSpoken.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Languages</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {creator.languagesSpoken.map((lang, index) => (
                        <Badge key={index} variant="outline">
                          {lang}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="portfolio" className="space-y-4">
            {creator.portfolioItems && creator.portfolioItems.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {creator.portfolioItems.map((item) => (
                  <Card key={item.id} className="group hover:shadow-md transition-shadow">
                    <CardHeader className="p-0">
                      {item.thumbnailUrl && (
                        <div className="relative aspect-video bg-gray-100 rounded-t-lg overflow-hidden">
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-200" />
                          {item.url && (
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                              <Button size="sm" variant="secondary" asChild>
                                <a href={item.url} target="_blank" rel="noopener noreferrer">
                                  <Play className="h-4 w-4" />
                                </a>
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </CardHeader>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-sm truncate">{item.title}</h4>
                        <Badge variant="outline" className="text-xs ml-2">
                          {item.platform}
                        </Badge>
                      </div>
                      {item.description && (
                        <p className="text-xs text-gray-600 line-clamp-2 mb-2">
                          {item.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>{item.contentType}</span>
                        {item.views && (
                          <div className="flex items-center">
                            <Eye className="h-3 w-3 mr-1" />
                            {item.views >= 1000000 
                              ? `${(item.views / 1000000).toFixed(1)}M`
                              : item.views >= 1000 
                              ? `${(item.views / 1000).toFixed(1)}K`
                              : item.views.toLocaleString()
                            }
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  No portfolio items available
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="packages" className="space-y-4">
            {creator.packages && creator.packages.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {creator.packages.map((pkg) => (
                  <Card key={pkg.id} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{pkg.name}</CardTitle>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-green-600">
                            {formatCurrency(pkg.price)}
                          </div>
                          <div className="text-sm text-gray-500">{pkg.type}</div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-600 mb-4">{pkg.description}</p>
                      <div>
                        <h5 className="font-medium mb-2">Deliverables:</h5>
                        <ul className="space-y-1">
                          {pkg.deliverables.map((deliverable, index) => (
                            <li key={index} className="text-sm text-gray-600 flex items-start">
                              <span className="text-green-500 mr-2">✓</span>
                              {deliverable}
                            </li>
                          ))}
                        </ul>
                      </div>
                      {onRequestQuote && (
                        <Button 
                          className="w-full mt-4"
                          onClick={() => onRequestQuote(creator.id, pkg.id)}
                        >
                          Request This Package
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  No packages available
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="social" className="space-y-4">
            {creator.socialAccounts && creator.socialAccounts.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {creator.socialAccounts.map((account, index) => (
                  <Card key={index}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                            <span className="font-medium text-sm">
                              {account.platform.slice(0, 2).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <h4 className="font-medium">{account.platform}</h4>
                              {account.verified && (
                                <Star className="h-4 w-4 text-blue-500 fill-current" />
                              )}
                            </div>
                            <p className="text-sm text-gray-600">@{account.username}</p>
                          </div>
                        </div>
                        {account.profileUrl && (
                          <Button size="sm" variant="outline" asChild>
                            <a href={account.profileUrl} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                        )}
                      </div>
                      <div className="flex items-center text-gray-600">
                        <Users className="h-4 w-4 mr-2" />
                        <span className="font-medium">
                          {account.followersCount >= 1000000 
                            ? `${(account.followersCount / 1000000).toFixed(1)}M`
                            : account.followersCount >= 1000 
                            ? `${(account.followersCount / 1000).toFixed(1)}K`
                            : account.followersCount.toLocaleString()
                          } followers
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6 text-center text-gray-500">
                  No social media accounts available
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}