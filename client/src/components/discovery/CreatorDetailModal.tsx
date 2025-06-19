import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Users, 
  TrendingUp, 
  MapPin,
  Globe,
  CheckCircle,
  Star,
  Eye,
  Heart,
  MessageCircle,
  ExternalLink,
  Calendar,
  DollarSign
} from 'lucide-react';
import { formatNumber, formatPrice } from '@/lib/utils';

interface CreatorDetailModalProps {
  creator: any;
  isOpen: boolean;
  onClose: () => void;
}

export function CreatorDetailModal({ creator, isOpen, onClose }: CreatorDetailModalProps) {
  const totalFollowers = creator.socialAccounts?.reduce((sum: number, account: any) => 
    sum + (account.followersCount || 0), 0) || 0;
  
  const avgEngagement = creator.socialAccounts?.length > 0 
    ? creator.socialAccounts.reduce((sum: number, account: any) => 
        sum + (account.engagementRate || 0), 0) / creator.socialAccounts.length
    : 0;

  const handleContactCreator = () => {
    // This would integrate with messaging system or project creation flow
    console.log('Contact creator:', creator.id);
  };

  const handleBookCreator = () => {
    // This would integrate with booking/project creation flow
    console.log('Book creator:', creator.id);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white text-lg font-bold">
              {creator.displayName?.charAt(0) || 'C'}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span>{creator.displayName}</span>
                {creator.verifiedStatus && (
                  <CheckCircle className="h-5 w-5 text-blue-500" />
                )}
              </div>
              <DialogDescription className="text-left">
                {creator.shortBio}
              </DialogDescription>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <Users className="h-6 w-6 mx-auto mb-2 text-blue-500" />
                <div className="text-2xl font-bold">{formatNumber(totalFollowers)}</div>
                <div className="text-sm text-gray-500">Total Followers</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <TrendingUp className="h-6 w-6 mx-auto mb-2 text-green-500" />
                <div className="text-2xl font-bold">{avgEngagement.toFixed(1)}%</div>
                <div className="text-sm text-gray-500">Avg Engagement</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <Star className="h-6 w-6 mx-auto mb-2 text-yellow-500" />
                <div className="text-2xl font-bold">{creator.portfolioItems?.length || 0}</div>
                <div className="text-sm text-gray-500">Portfolio Items</div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="platforms">Platforms</TabsTrigger>
              <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
              <TabsTrigger value="packages">Packages</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>About</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {creator.bio && (
                    <p className="text-gray-700">{creator.bio}</p>
                  )}
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    {creator.location && (
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span>{creator.location}</span>
                      </div>
                    )}
                    {creator.website && (
                      <div className="flex items-center space-x-2">
                        <Globe className="h-4 w-4 text-gray-400" />
                        <a href={creator.website} target="_blank" rel="noopener noreferrer" 
                           className="text-blue-600 hover:underline flex items-center space-x-1">
                          <span>Website</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                    {creator.experienceLevel && (
                      <div className="flex items-center space-x-2">
                        <Star className="h-4 w-4 text-gray-400" />
                        <span className="capitalize">{creator.experienceLevel.replace('_', ' ')}</span>
                      </div>
                    )}
                    {creator.responseTime && (
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <span>Responds in {creator.responseTime}</span>
                      </div>
                    )}
                  </div>

                  {/* Content Niches */}
                  {creator.contentNiche?.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Content Niches</h4>
                      <div className="flex flex-wrap gap-2">
                        {creator.contentNiche.map((niche: string, index: number) => (
                          <Badge key={index} variant="secondary">{niche}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Languages */}
                  {creator.languages?.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Languages</h4>
                      <div className="flex flex-wrap gap-2">
                        {creator.languages.map((language: string, index: number) => (
                          <Badge key={index} variant="outline">{language}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="platforms" className="space-y-4">
              <div className="grid gap-4">
                {creator.socialAccounts?.map((account: any, index: number) => (
                  <Card key={index}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 flex items-center justify-center text-white font-bold">
                            {account.platform.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h4 className="font-medium capitalize">{account.platform}</h4>
                            <p className="text-sm text-gray-500">@{account.username}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <div className="font-medium">{formatNumber(account.followersCount || 0)}</div>
                              <div className="text-gray-500">Followers</div>
                            </div>
                            <div>
                              <div className="font-medium">{(account.engagementRate || 0).toFixed(1)}%</div>
                              <div className="text-gray-500">Engagement</div>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {account.profileUrl && (
                        <div className="mt-3">
                          <a 
                            href={account.profileUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline text-sm flex items-center space-x-1"
                          >
                            <span>View Profile</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="portfolio" className="space-y-4">
              {creator.portfolioItems?.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {creator.portfolioItems.map((item: any, index: number) => (
                    <Card key={index} className="overflow-hidden">
                      <div className="aspect-square relative">
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                            <Eye className="h-8 w-8 text-gray-400" />
                          </div>
                        )}
                        {item.contentUrl && (
                          <a
                            href={item.contentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="absolute inset-0 bg-black/0 hover:bg-black/20 transition-colors flex items-center justify-center"
                          >
                            <ExternalLink className="h-6 w-6 text-white opacity-0 hover:opacity-100 transition-opacity" />
                          </a>
                        )}
                      </div>
                      <CardContent className="p-3">
                        <h4 className="font-medium text-sm truncate">{item.title}</h4>
                        {item.platform && (
                          <Badge variant="outline" className="text-xs mt-1">{item.platform}</Badge>
                        )}
                        {item.metrics && (
                          <div className="flex items-center space-x-3 text-xs text-gray-500 mt-2">
                            <div className="flex items-center space-x-1">
                              <Eye className="h-3 w-3" />
                              <span>{formatNumber(item.metrics.views || 0)}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Heart className="h-3 w-3" />
                              <span>{formatNumber(item.metrics.likes || 0)}</span>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center">
                    <Eye className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <h3 className="font-medium mb-2">No Portfolio Items</h3>
                    <p className="text-gray-500">This creator hasn't added any portfolio items yet.</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="packages" className="space-y-4">
              {creator.contentPackages?.length > 0 ? (
                <div className="grid gap-4">
                  {creator.contentPackages.map((pkg: any, index: number) => (
                    <Card key={index}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{pkg.title}</CardTitle>
                          <div className="text-right">
                            <div className="text-2xl font-bold">{formatPrice(pkg.price || 0)}</div>
                            <div className="text-sm text-gray-500">per {pkg.deliverableType}</div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        {pkg.description && (
                          <p className="text-gray-700 mb-4">{pkg.description}</p>
                        )}
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          {pkg.turnaroundTime && (
                            <div>
                              <span className="font-medium">Turnaround:</span> {pkg.turnaroundTime}
                            </div>
                          )}
                          {pkg.revisionsIncluded !== undefined && (
                            <div>
                              <span className="font-medium">Revisions:</span> {pkg.revisionsIncluded}
                            </div>
                          )}
                        </div>

                        {pkg.deliverables?.length > 0 && (
                          <div className="mt-4">
                            <h5 className="font-medium mb-2">Deliverables:</h5>
                            <ul className="text-sm space-y-1">
                              {pkg.deliverables.map((deliverable: string, idx: number) => (
                                <li key={idx} className="flex items-center space-x-2">
                                  <CheckCircle className="h-3 w-3 text-green-500" />
                                  <span>{deliverable}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center">
                    <DollarSign className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <h3 className="font-medium mb-2">No Packages Available</h3>
                    <p className="text-gray-500">This creator hasn't created any service packages yet.</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            <Button onClick={handleContactCreator} variant="outline" className="flex-1">
              <MessageCircle className="h-4 w-4 mr-2" />
              Contact Creator
            </Button>
            <Button onClick={handleBookCreator} className="flex-1">
              Book Now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}