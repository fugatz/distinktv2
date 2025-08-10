import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Project {
  id: number;
  title: string;
  thumbnailImageUrl?: string;
  thumbnail_image_url?: string;
  posterImageUrl?: string;
  poster_image_url?: string;
}

export default function ThumbnailTest() {
  const { data: projects = [], isLoading, error } = useQuery<Project[]>({
    queryKey: ['/api/projects'],
  });

  if (isLoading) {
    return <div className="p-8">Loading projects...</div>;
  }

  if (error) {
    return <div className="p-8 text-red-600">Error loading projects: {error.message}</div>;
  }

  // Filter projects that should have thumbnails (133, 134, 136, 138, 139)
  const projectsWithThumbnails = projects.filter(p => 
    p.id >= 133 && (p.thumbnailImageUrl || p.thumbnail_image_url)
  );

  return (
    <div className="container mx-auto p-8">
      <h1 className="text-3xl font-bold mb-8">PDF Thumbnail Test</h1>
      
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-4">Debug Info</h2>
        <div className="bg-gray-100 p-4 rounded text-sm">
          <p>Total projects: {projects.length}</p>
          <p>Projects with thumbnails: {projectsWithThumbnails.length}</p>
          <p>API Response format check:</p>
          <pre className="mt-2 text-xs overflow-x-auto">
            {JSON.stringify(projects.slice(0, 1), null, 2)}
          </pre>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projectsWithThumbnails.map(project => {
          const thumbnailUrl = project.thumbnailImageUrl || project.thumbnail_image_url;
          const posterUrl = project.posterImageUrl || project.poster_image_url;
          
          return (
            <Card key={project.id} className="overflow-hidden">
              <CardHeader>
                <CardTitle className="text-lg">
                  Project {project.id}: {project.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Thumbnail Image */}
                  <div>
                    <h4 className="font-medium mb-2">Thumbnail (thumbnailImageUrl):</h4>
                    {thumbnailUrl ? (
                      <div className="space-y-2">
                        <img 
                          src={thumbnailUrl} 
                          alt={`${project.title} thumbnail`}
                          className="w-full h-32 object-cover border rounded"
                          onError={(e) => {
                            console.error(`Failed to load thumbnail for project ${project.id}:`, thumbnailUrl);
                            e.currentTarget.style.display = 'none';
                          }}
                          onLoad={() => {
                            console.log(`Successfully loaded thumbnail for project ${project.id}:`, thumbnailUrl);
                          }}
                        />
                        <p className="text-xs text-gray-600 break-all">{thumbnailUrl}</p>
                      </div>
                    ) : (
                      <p className="text-gray-500">No thumbnail URL</p>
                    )}
                  </div>

                  {/* Poster Image */}
                  <div>
                    <h4 className="font-medium mb-2">Poster (posterImageUrl):</h4>
                    {posterUrl ? (
                      <div className="space-y-2">
                        <img 
                          src={posterUrl} 
                          alt={`${project.title} poster`}
                          className="w-full h-32 object-cover border rounded"
                          onError={(e) => {
                            console.error(`Failed to load poster for project ${project.id}:`, posterUrl);
                            e.currentTarget.style.display = 'none';
                          }}
                          onLoad={() => {
                            console.log(`Successfully loaded poster for project ${project.id}:`, posterUrl);
                          }}
                        />
                        <p className="text-xs text-gray-600 break-all">{posterUrl}</p>
                      </div>
                    ) : (
                      <p className="text-gray-500">No poster URL</p>
                    )}
                  </div>

                  {/* Debug raw data */}
                  <details className="text-xs">
                    <summary className="cursor-pointer font-medium">Raw Project Data</summary>
                    <pre className="mt-2 bg-gray-50 p-2 rounded overflow-x-auto">
                      {JSON.stringify({
                        id: project.id,
                        title: project.title,
                        thumbnailImageUrl: project.thumbnailImageUrl,
                        thumbnail_image_url: project.thumbnail_image_url,
                        posterImageUrl: project.posterImageUrl,
                        poster_image_url: project.poster_image_url
                      }, null, 2)}
                    </pre>
                  </details>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {projectsWithThumbnails.length === 0 && (
        <div className="text-center py-16">
          <h3 className="text-xl font-medium text-gray-600">
            No projects with thumbnails found
          </h3>
          <p className="text-gray-500 mt-2">
            Expected projects 133, 134, 136, 138, 139 with thumbnail URLs
          </p>
        </div>
      )}
    </div>
  );
}