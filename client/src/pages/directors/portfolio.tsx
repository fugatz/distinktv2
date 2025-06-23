import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Globe, MapPin, Calendar, Play, ExternalLink } from "lucide-react";
import { Link } from "wouter";

interface DirectorProfile {
  id: number;
  user: {
    id: number;
    name: string;
    email: string;
    profileImageUrl?: string;
  };
  bio: string;
  location: string;
  website: string;
  portfolioWebsite: string;
  dayRate: number;
  availableForWork: boolean;
  experienceLevel: string;
  genres: string[];
  workTypes: string[];
  equipmentOwned: string[];
  travelWillingness: string;
  territories: string[];
}

interface PortfolioItem {
  id: number;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  clientName: string;
  projectType: string;
  year: number;
  tags: string[];
  isPublic: boolean;
}

export default function DirectorPortfolio() {
  const { id } = useParams();
  const directorId = parseInt(id || "0");

  const { data: director, isLoading: directorLoading } = useQuery({
    queryKey: ["/api/directors", directorId],
    enabled: !!directorId,
  });

  const { data: portfolioItems, isLoading: portfolioLoading } = useQuery({
    queryKey: ["/api/directors", directorId, "portfolio"],
    enabled: !!directorId,
  });

  if (directorLoading || portfolioLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/4 mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                <div className="h-96 bg-gray-300 rounded"></div>
              </div>
              <div className="lg:col-span-2">
                <div className="space-y-4">
                  <div className="h-6 bg-gray-300 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-300 rounded w-full"></div>
                  <div className="h-4 bg-gray-300 rounded w-5/6"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!director) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Director Not Found</h1>
          <p className="text-gray-600 mb-6">The director profile you're looking for doesn't exist.</p>
          <Link href="/directors">
            <Button>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Directors
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/admin/users">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Admin
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{director.user.name}</h1>
                <p className="text-gray-600">Director Portfolio</p>
              </div>
            </div>
            <Badge variant={director.availableForWork ? "default" : "secondary"}>
              {director.availableForWork ? "Available" : "Unavailable"}
            </Badge>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Director Info Sidebar */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <div className="flex items-center space-x-4">
                  {director.user.profileImageUrl ? (
                    <img
                      src={director.user.profileImageUrl}
                      alt={director.user.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center">
                      <span className="text-xl font-bold text-gray-600">
                        {director.user.name.charAt(0)}
                      </span>
                    </div>
                  )}
                  <div>
                    <CardTitle className="text-lg">{director.user.name}</CardTitle>
                    <p className="text-sm text-gray-600 capitalize">{director.experienceLevel}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {director.bio && (
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Bio</h3>
                    <p className="text-sm text-gray-600">{director.bio}</p>
                  </div>
                )}

                <div className="space-y-3">
                  {director.location && (
                    <div className="flex items-center text-sm text-gray-600">
                      <MapPin className="h-4 w-4 mr-2" />
                      {director.location}
                    </div>
                  )}

                  {director.dayRate && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="h-4 w-4 mr-2" />
                      ${director.dayRate.toLocaleString()}/day
                    </div>
                  )}

                  {director.website && (
                    <div className="flex items-center text-sm">
                      <Globe className="h-4 w-4 mr-2" />
                      <a
                        href={director.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800"
                      >
                        Website
                        <ExternalLink className="h-3 w-3 ml-1 inline" />
                      </a>
                    </div>
                  )}

                  {director.portfolioWebsite && (
                    <div className="flex items-center text-sm">
                      <Play className="h-4 w-4 mr-2" />
                      <a
                        href={director.portfolioWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800"
                      >
                        Portfolio Site
                        <ExternalLink className="h-3 w-3 ml-1 inline" />
                      </a>
                    </div>
                  )}
                </div>

                {director.genres && director.genres.length > 0 && (
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Genres</h3>
                    <div className="flex flex-wrap gap-1">
                      {director.genres.map((genre, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {genre}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {director.workTypes && director.workTypes.length > 0 && (
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Work Types</h3>
                    <div className="flex flex-wrap gap-1">
                      {director.workTypes.map((type, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {type}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {director.territories && director.territories.length > 0 && (
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Territories</h3>
                    <div className="flex flex-wrap gap-1">
                      {director.territories.map((territory, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {territory}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Portfolio Grid */}
          <div className="lg:col-span-2">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Portfolio</h2>
              <p className="text-gray-600">
                {portfolioItems?.length || 0} portfolio items
              </p>
            </div>

            {portfolioItems && portfolioItems.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {portfolioItems.map((item: PortfolioItem) => (
                  <Card key={item.id} className="overflow-hidden">
                    <div className="aspect-video bg-gray-200 relative">
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Play className="h-12 w-12 text-gray-400" />
                        </div>
                      )}
                      {item.videoUrl && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <a
                            href={item.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-black bg-opacity-50 text-white p-3 rounded-full hover:bg-opacity-70 transition-all"
                          >
                            <Play className="h-6 w-6" />
                          </a>
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-2">{item.title}</h3>
                      {item.description && (
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <span>{item.clientName}</span>
                        <span>{item.year}</span>
                      </div>
                      {item.tags && item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-3">
                          {item.tags.slice(0, 3).map((tag, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                          {item.tags.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{item.tags.length - 3}
                            </Badge>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <Play className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Portfolio Items</h3>
                  <p className="text-gray-600">
                    This director hasn't added any portfolio items yet.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}