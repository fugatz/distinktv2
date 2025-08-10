import React, { useState, useEffect } from 'react';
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
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/projects', {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
    })
      .then(response => {
        if (!response.ok) {
          throw new Error(`${response.status}: ${response.statusText}`);
        }
        return response.json();
      })
      .then(data => {
        console.log('Raw API response:', data);
        setProjects(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error('API Error:', err);
        setError(err.message);
        setIsLoading(false);
      });
  }, []);

  if (isLoading) {
    return <div className="p-8">Loading projects...</div>;
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="text-red-600 mb-4">Error loading projects: {error}</div>
        <div className="bg-gray-100 p-4 rounded">
          <h3 className="font-semibold mb-2">Manual Thumbnail Test</h3>
          <p className="text-sm mb-4">Direct thumbnail URLs from database:</p>
          {[
            'https://9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev/api/storage/files/1754858344949-50256368-Fiber%20Creative%206.10.25%20(6)_thumb_1754858345285.jpg',
            'https://9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev/api/storage/files/documents-134-1754858549937-221484_thumb_1754858550921.jpg',
            'https://9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev/api/storage/files/documents-136-1754859073169-888809_thumb_1754859074126.jpg'
          ].map((url, index) => (
            <div key={index} className="mb-4">
              <p className="text-xs mb-1">Project {133 + index}:</p>
              <img 
                src={url} 
                alt={`Thumbnail ${index + 1}`}
                className="w-32 h-32 object-cover border rounded mb-2"
                onLoad={() => console.log(`✅ Loaded: ${url}`)}
                onError={(e) => {
                  console.error(`❌ Failed: ${url}`);
                  e.currentTarget.style.display = 'none';
                }}
              />
              <p className="text-xs text-gray-600 break-all">{url}</p>
            </div>
          ))}
        </div>
      </div>
    );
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
                          src={`${thumbnailUrl}?t=${Date.now()}`} 
                          alt={`${project.title} thumbnail`}
                          className="w-full h-32 object-cover border rounded bg-gray-200"
                          style={{ 
                            minHeight: '128px',
                            backgroundColor: '#f3f4f6',
                            display: 'block'
                          }}
                          onError={(e) => {
                            console.error(`Failed to load thumbnail for project ${project.id}:`, thumbnailUrl);
                            e.currentTarget.style.backgroundColor = 'red';
                            e.currentTarget.style.color = 'white';
                            e.currentTarget.textContent = 'ERROR';
                          }}
                          onLoad={(e) => {
                            console.log(`Successfully loaded thumbnail for project ${project.id}:`, thumbnailUrl);
                            e.currentTarget.style.backgroundColor = 'transparent';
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
                          src={`${posterUrl}?t=${Date.now()}`}
                          alt={`${project.title} poster`}
                          className="w-full h-32 object-cover border rounded bg-gray-200"
                          style={{ 
                            minHeight: '128px',
                            backgroundColor: '#f3f4f6',
                            display: 'block'
                          }}
                          onError={(e) => {
                            console.error(`Failed to load poster for project ${project.id}:`, posterUrl);
                            e.currentTarget.style.backgroundColor = 'red';
                            e.currentTarget.style.color = 'white';
                            e.currentTarget.textContent = 'ERROR';
                          }}
                          onLoad={(e) => {
                            console.log(`Successfully loaded poster for project ${project.id}:`, posterUrl);
                            e.currentTarget.style.backgroundColor = 'transparent';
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