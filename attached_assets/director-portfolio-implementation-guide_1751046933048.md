# Director Portfolio CSP Fix and Edit Functionality - Complete Implementation Guide

## Overview

This guide provides a complete implementation to fix Content Security Policy (CSP) issues preventing video playback in the private director portfolio section and adds comprehensive edit functionality.

## Table of Contents

1. [Server-Side CSP Configuration](#1-server-side-csp-configuration)
2. [Video Player Component](#2-video-player-component)
3. [Enhanced Director Portfolio Component](#3-enhanced-director-portfolio-component)
4. [Add Portfolio Item Modal](#4-add-portfolio-item-modal)
5. [Edit Portfolio Item Modal](#5-edit-portfolio-item-modal)
6. [Backend API Endpoints](#6-backend-api-endpoints)
7. [Database Schema](#7-database-schema)
8. [Installation Instructions](#8-installation-instructions)

---

## 1. Server-Side CSP Configuration

Create a new middleware file to handle security headers, including CSP configuration.

**File: `server/middleware/security.js`**

```javascript
export const securityHeaders = (req, res, next) => {
  // Content Security Policy
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://player.vimeo.com https://www.youtube.com https://s.ytimg.com https://player.vimeo.com/api/player.js",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https: http: blob:",
    "media-src 'self' https://player.vimeo.com https://www.youtube.com blob:",
    "frame-src 'self' https://player.vimeo.com https://www.youtube.com https://www.youtube-nocookie.com",
    "child-src 'self' https://player.vimeo.com https://www.youtube.com https://www.youtube-nocookie.com",
    "connect-src 'self' https://vimeo.com https://player.vimeo.com https://f.vimeocdn.com https://www.youtube.com https://s.ytimg.com wss: ws:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    "upgrade-insecure-requests"
  ];

  // Apply different CSP for authenticated routes
  if (req.path.startsWith('/director/portfolio') || req.path.startsWith('/api/')) {
    res.setHeader('Content-Security-Policy', cspDirectives.join('; '));
  }

  // Other security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  next();
};
```

**Update your main Express app file to use this middleware:**

```javascript
// server/index.js or server/app.js
import { securityHeaders } from './middleware/security.js';

// Apply security headers before other middleware
app.use(securityHeaders);
```

---

## 2. Video Player Component

Create a reusable video player component that handles different video sources and respects CSP.

**File: `client/src/components/portfolio/VideoPlayer.tsx`**

```typescript
import React from 'react';
import { cn } from '@/lib/utils';

interface VideoPlayerProps {
  url: string;
  title?: string;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
}

export function VideoPlayer({ 
  url, 
  title = "Portfolio video", 
  className,
  autoplay = false,
  muted = true,
  controls = true 
}: VideoPlayerProps) {
  const [embedUrl, setEmbedUrl] = React.useState<string>('');
  const [provider, setProvider] = React.useState<'vimeo' | 'youtube' | 'direct'>('direct');

  React.useEffect(() => {
    // Parse video URL and generate proper embed URL
    if (url.includes('vimeo.com')) {
      const vimeoId = url.match(/vimeo\.com\/(\d+)/)?.[1];
      if (vimeoId) {
        const params = new URLSearchParams({
          autoplay: autoplay ? '1' : '0',
          muted: muted ? '1' : '0',
          controls: controls ? '1' : '0',
          title: '0',
          byline: '0',
          portrait: '0'
        });
        setEmbedUrl(`https://player.vimeo.com/video/${vimeoId}?${params.toString()}`);
        setProvider('vimeo');
      }
    } else if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const youtubeId = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)?.[1];
      if (youtubeId) {
        const params = new URLSearchParams({
          autoplay: autoplay ? '1' : '0',
          mute: muted ? '1' : '0',
          controls: controls ? '1' : '0',
          rel: '0',
          modestbranding: '1'
        });
        setEmbedUrl(`https://www.youtube-nocookie.com/embed/${youtubeId}?${params.toString()}`);
        setProvider('youtube');
      }
    } else {
      // Direct video URL
      setEmbedUrl(url);
      setProvider('direct');
    }
  }, [url, autoplay, muted, controls]);

  if (provider === 'direct') {
    return (
      <video
        src={embedUrl}
        className={cn("w-full h-full object-cover", className)}
        autoPlay={autoplay}
        muted={muted}
        controls={controls}
        playsInline
      />
    );
  }

  return (
    <iframe
      src={embedUrl}
      title={title}
      className={cn("w-full h-full", className)}
      frameBorder="0"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      loading="lazy"
    />
  );
}
```

---

## 3. Enhanced Director Portfolio Component

Replace your existing Director Portfolio component with this enhanced version that includes edit functionality.

**File: `client/src/pages/director/Portfolio.tsx`**

```typescript
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Eye, 
  EyeOff, 
  GripVertical,
  Settings,
  Upload,
  Star
} from 'lucide-react';
import { VideoPlayer } from '@/components/portfolio/VideoPlayer';
import { useToast } from '@/components/ui/use-toast';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AddPortfolioItemModal } from '@/components/director/AddPortfolioItemModal';
import { EditPortfolioItemModal } from '@/components/director/EditPortfolioItemModal';

interface PortfolioItem {
  id: number;
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  category: string;
  displayOrder: number;
  isPublic: boolean;
  featured: boolean;
}

function SortablePortfolioItem({ 
  item, 
  onEdit, 
  onDelete, 
  onToggleVisibility,
  onToggleFeatured 
}: { 
  item: PortfolioItem;
  onEdit: (item: PortfolioItem) => void;
  onDelete: (id: number) => void;
  onToggleVisibility: (id: number) => void;
  onToggleFeatured: (id: number) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className="overflow-hidden"
    >
      <CardContent className="p-0">
        <div className="flex">
          {/* Drag Handle */}
          <div
            {...attributes}
            {...listeners}
            className="flex items-center justify-center w-12 bg-gray-50 cursor-move hover:bg-gray-100"
          >
            <GripVertical className="h-5 w-5 text-gray-400" />
          </div>

          {/* Video Preview */}
          <div className="relative w-48 h-27 bg-black flex-shrink-0">
            <VideoPlayer
              url={item.videoUrl}
              className="w-full h-full"
              muted
              controls={false}
            />
            {item.featured && (
              <div className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded">
                Featured
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 p-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-lg">{item.title}</h3>
                <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                    {item.category}
                  </span>
                  <span className="text-xs text-gray-500">
                    {item.isPublic ? 'Public' : 'Private'}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onToggleFeatured(item.id)}
                  title={item.featured ? "Remove from featured" : "Mark as featured"}
                >
                  <Star className={cn("h-4 w-4", item.featured && "fill-yellow-500 text-yellow-500")} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onToggleVisibility(item.id)}
                >
                  {item.isPublic ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(item)}
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(item.id)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function DirectorPortfolio() {
  const { toast } = useToast();
  const [portfolioItems, setPortfolioItems] = React.useState<PortfolioItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<PortfolioItem | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  React.useEffect(() => {
    fetchPortfolioItems();
  }, []);

  const fetchPortfolioItems = async () => {
    try {
      const response = await api.get('/directors/portfolio');
      setPortfolioItems(response.data.items);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load portfolio items",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDragEnd = async (event: any) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      const oldIndex = portfolioItems.findIndex((item) => item.id === active.id);
      const newIndex = portfolioItems.findIndex((item) => item.id === over.id);

      const newItems = arrayMove(portfolioItems, oldIndex, newIndex);
      setPortfolioItems(newItems);

      // Update order in backend
      try {
        await api.post('/directors/portfolio/reorder', {
          items: newItems.map((item, index) => ({
            id: item.id,
            displayOrder: index
          }))
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to update order",
          variant: "destructive",
        });
        // Revert on error
        fetchPortfolioItems();
      }
    }
  };

  const handleToggleVisibility = async (id: number) => {
    try {
      await api.patch(`/directors/portfolio/${id}/visibility`);
      setPortfolioItems(items =>
        items.map(item =>
          item.id === id ? { ...item, isPublic: !item.isPublic } : item
        )
      );
      toast({
        title: "Success",
        description: "Visibility updated",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update visibility",
        variant: "destructive",
      });
    }
  };

  const handleToggleFeatured = async (id: number) => {
    try {
      await api.patch(`/directors/portfolio/${id}/featured`);
      setPortfolioItems(items =>
        items.map(item =>
          item.id === id ? { ...item, featured: !item.featured } : item
        )
      );
      toast({
        title: "Success",
        description: "Featured status updated",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update featured status",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this portfolio item?')) return;

    try {
      await api.delete(`/directors/portfolio/${id}`);
      setPortfolioItems(items => items.filter(item => item.id !== id));
      toast({
        title: "Success",
        description: "Portfolio item deleted",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete item",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">My Portfolio</h1>
          <p className="text-gray-600 mt-2">
            Manage your portfolio content and control what appears on your public profile
          </p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add New Item
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{portfolioItems.length}</div>
            <div className="text-sm text-gray-600">Total Items</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">
              {portfolioItems.filter(item => item.isPublic).length}
            </div>
            <div className="text-sm text-gray-600">Public</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">
              {portfolioItems.filter(item => item.featured).length}
            </div>
            <div className="text-sm text-gray-600">Featured</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Button variant="outline" size="sm" className="w-full">
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Portfolio Items */}
      {isLoading ? (
        <div className="text-center py-12">Loading...</div>
      ) : portfolioItems.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No portfolio items yet</h3>
            <p className="text-gray-600 mb-4">
              Start building your portfolio by adding your best work
            </p>
            <Button onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Item
            </Button>
          </CardContent>
        </Card>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={portfolioItems.map(item => item.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-4">
              {portfolioItems.map((item) => (
                <SortablePortfolioItem
                  key={item.id}
                  item={item}
                  onEdit={setEditingItem}
                  onDelete={handleDelete}
                  onToggleVisibility={handleToggleVisibility}
                  onToggleFeatured={handleToggleFeatured}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Modals */}
      <AddPortfolioItemModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={() => {
          fetchPortfolioItems();
          setIsAddModalOpen(false);
        }}
      />

      {editingItem && (
        <EditPortfolioItemModal
          item={editingItem}
          isOpen={!!editingItem}
          onClose={() => setEditingItem(null)}
          onSuccess={() => {
            fetchPortfolioItems();
            setEditingItem(null);
          }}
        />
      )}
    </div>
  );
}
```

---

## 4. Add Portfolio Item Modal

Create a modal component for adding new portfolio items.

**File: `client/src/components/director/AddPortfolioItemModal.tsx`**

```typescript
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import { VideoPlayer } from '@/components/portfolio/VideoPlayer';

const portfolioItemSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(500).optional(),
  videoUrl: z.string().url('Please enter a valid video URL'),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
  category: z.string().min(1, 'Category is required'),
  isPublic: z.boolean(),
  featured: z.boolean(),
});

type PortfolioItemFormData = z.infer<typeof portfolioItemSchema>;

interface AddPortfolioItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddPortfolioItemModal({
  isOpen,
  onClose,
  onSuccess,
}: AddPortfolioItemModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [videoPreview, setVideoPreview] = React.useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<PortfolioItemFormData>({
    resolver: zodResolver(portfolioItemSchema),
    defaultValues: {
      isPublic: true,
      featured: false,
      category: 'commercial',
    },
  });

  const videoUrl = watch('videoUrl');

  React.useEffect(() => {
    if (videoUrl && (videoUrl.includes('vimeo.com') || videoUrl.includes('youtube.com'))) {
      setVideoPreview(videoUrl);
    }
  }, [videoUrl]);

  const onSubmit = async (data: PortfolioItemFormData) => {
    setIsLoading(true);
    try {
      await api.post('/directors/portfolio', data);
      toast({
        title: "Success",
        description: "Portfolio item added successfully",
      });
      reset();
      onSuccess();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add portfolio item",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Portfolio Item</DialogTitle>
          <DialogDescription>
            Add a new video to your portfolio
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              {...register('title')}
              placeholder="Enter project title"
            />
            {errors.title && (
              <p className="text-sm text-red-500 mt-1">{errors.title.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="videoUrl">Video URL *</Label>
            <Input
              id="videoUrl"
              {...register('videoUrl')}
              placeholder="https://vimeo.com/123456789 or https://youtube.com/watch?v=..."
            />
            {errors.videoUrl && (
              <p className="text-sm text-red-500 mt-1">{errors.videoUrl.message}</p>
            )}
          </div>

          {videoPreview && (
            <div>
              <Label>Preview</Label>
              <div className="aspect-video bg-black rounded-lg overflow-hidden">
                <VideoPlayer url={videoPreview} />
              </div>
            </div>
          )}

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Brief description of the project"
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="category">Category *</Label>
            <Select
              onValueChange={(value) => setValue('category', value)}
              defaultValue="commercial"
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="commercial">Commercial</SelectItem>
                <SelectItem value="music-video">Music Video</SelectItem>
                <SelectItem value="branded-content">Branded Content</SelectItem>
                <SelectItem value="documentary">Documentary</SelectItem>
                <SelectItem value="narrative">Narrative</SelectItem>
                <SelectItem value="experimental">Experimental</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="thumbnailUrl">Custom Thumbnail URL (optional)</Label>
            <Input
              id="thumbnailUrl"
              {...register('thumbnailUrl')}
              placeholder="Leave empty to use video thumbnail"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="isPublic">Make Public</Label>
              <Switch
                id="isPublic"
                checked={watch('isPublic')}
                onCheckedChange={(checked) => setValue('isPublic', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="featured">Mark as Featured</Label>
              <Switch
                id="featured"
                checked={watch('featured')}
                onCheckedChange={(checked) => setValue('featured', checked)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Adding...' : 'Add to Portfolio'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

---

## 5. Edit Portfolio Item Modal

Create a modal component for editing existing portfolio items.

**File: `client/src/components/director/EditPortfolioItemModal.tsx`**

```typescript
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import { VideoPlayer } from '@/components/portfolio/VideoPlayer';

const portfolioItemSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(500).optional(),
  videoUrl: z.string().url('Please enter a valid video URL'),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
  category: z.string().min(1, 'Category is required'),
  isPublic: z.boolean(),
  featured: z.boolean(),
});

type PortfolioItemFormData = z.infer<typeof portfolioItemSchema>;

interface EditPortfolioItemModalProps {
  item: PortfolioItem;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface PortfolioItem {
  id: number;
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  category: string;
  displayOrder: number;
  isPublic: boolean;
  featured: boolean;
}

export function EditPortfolioItemModal({
  item,
  isOpen,
  onClose,
  onSuccess,
}: EditPortfolioItemModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [videoPreview, setVideoPreview] = React.useState(item.videoUrl);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<PortfolioItemFormData>({
    resolver: zodResolver(portfolioItemSchema),
    defaultValues: {
      title: item.title,
      description: item.description || '',
      videoUrl: item.videoUrl,
      thumbnailUrl: item.thumbnailUrl || '',
      category: item.category,
      isPublic: item.isPublic,
      featured: item.featured,
    },
  });

  const videoUrl = watch('videoUrl');

  React.useEffect(() => {
    if (videoUrl && (videoUrl.includes('vimeo.com') || videoUrl.includes('youtube.com'))) {
      setVideoPreview(videoUrl);
    }
  }, [videoUrl]);

  React.useEffect(() => {
    // Reset form when item changes
    reset({
      title: item.title,
      description: item.description || '',
      videoUrl: item.videoUrl,
      thumbnailUrl: item.thumbnailUrl || '',
      category: item.category,
      isPublic: item.isPublic,
      featured: item.featured,
    });
    setVideoPreview(item.videoUrl);
  }, [item, reset]);

  const onSubmit = async (data: PortfolioItemFormData) => {
    setIsLoading(true);
    try {
      await api.patch(`/directors/portfolio/${item.id}`, data);
      toast({
        title: "Success",
        description: "Portfolio item updated successfully",
      });
      onSuccess();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update portfolio item",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Portfolio Item</DialogTitle>
          <DialogDescription>
            Update your portfolio item details
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              {...register('title')}
              placeholder="Enter project title"
            />
            {errors.title && (
              <p className="text-sm text-red-500 mt-1">{errors.title.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="videoUrl">Video URL *</Label>
            <Input
              id="videoUrl"
              {...register('videoUrl')}
              placeholder="https://vimeo.com/123456789 or https://youtube.com/watch?v=..."
            />
            {errors.videoUrl && (
              <p className="text-sm text-red-500 mt-1">{errors.videoUrl.message}</p>
            )}
          </div>

          {videoPreview && (
            <div>
              <Label>Preview</Label>
              <div className="aspect-video bg-black rounded-lg overflow-hidden">
                <VideoPlayer url={videoPreview} />
              </div>
            </div>
          )}

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Brief description of the project"
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="category">Category *</Label>
            <Select
              onValueChange={(value) => setValue('category', value)}
              defaultValue={item.category}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="commercial">Commercial</SelectItem>
                <SelectItem value="music-video">Music Video</SelectItem>
                <SelectItem value="branded-content">Branded Content</SelectItem>
                <SelectItem value="documentary">Documentary</SelectItem>
                <SelectItem value="narrative">Narrative</SelectItem>
                <SelectItem value="experimental">Experimental</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="thumbnailUrl">Custom Thumbnail URL (optional)</Label>
            <Input
              id="thumbnailUrl"
              {...register('thumbnailUrl')}
              placeholder="Leave empty to use video thumbnail"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="isPublic">Make Public</Label>
              <Switch
                id="isPublic"
                checked={watch('isPublic')}
                onCheckedChange={(checked) => setValue('isPublic', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="featured">Mark as Featured</Label>
              <Switch
                id="featured"
                checked={watch('featured')}
                onCheckedChange={(checked) => setValue('featured', checked)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

---

## 6. Backend API Endpoints

Add these endpoints to your Express router for directors.

**File: `server/routes/directors.js`**

```javascript
import { Router } from 'express';
import { requireAuth, requireDirector } from '../middleware/auth';
import { db } from '../db';
import { portfolioItems } from '../db/schema';
import { eq, and, asc, max, desc } from 'drizzle-orm';

const router = Router();

// Get director's portfolio items
router.get('/portfolio', requireAuth, requireDirector, async (req, res) => {
  try {
    const items = await db.query.portfolioItems.findMany({
      where: eq(portfolioItems.directorId, req.user.directorProfile.id),
      orderBy: [asc(portfolioItems.displayOrder)],
    });

    res.json({ items });
  } catch (error) {
    console.error('Error fetching portfolio:', error);
    res.status(500).json({ error: 'Failed to fetch portfolio' });
  }
});

// Add portfolio item
router.post('/portfolio', requireAuth, requireDirector, async (req, res) => {
  try {
    const { title, description, videoUrl, thumbnailUrl, category, isPublic, featured } = req.body;

    // Get the highest display order
    const [maxOrder] = await db.select({ max: max(portfolioItems.displayOrder) })
      .from(portfolioItems)
      .where(eq(portfolioItems.directorId, req.user.directorProfile.id));

    const [item] = await db.insert(portfolioItems).values({
      directorId: req.user.directorProfile.id,
      title,
      description,
      videoUrl,
      thumbnailUrl,
      category,
      isPublic,
      featured,
      displayOrder: (maxOrder?.max || 0) + 1,
    }).returning();

    res.status(201).json({ item });
  } catch (error) {
    console.error('Error creating portfolio item:', error);
    res.status(500).json({ error: 'Failed to create portfolio item' });
  }
});

// Update portfolio item
router.patch('/portfolio/:id', requireAuth, requireDirector, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const [updated] = await db.update(portfolioItems)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(
        eq(portfolioItems.id, parseInt(id)),
        eq(portfolioItems.directorId, req.user.directorProfile.id)
      ))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    res.json({ item: updated });
  } catch (error) {
    console.error('Error updating portfolio item:', error);
    res.status(500).json({ error: 'Failed to update portfolio item' });
  }
});

// Toggle visibility
router.patch('/portfolio/:id/visibility', requireAuth, requireDirector, async (req, res) => {
  try {
    const { id } = req.params;

    const [item] = await db.select().from(portfolioItems)
      .where(and(
        eq(portfolioItems.id, parseInt(id)),
        eq(portfolioItems.directorId, req.user.directorProfile.id)
      ));

    if (!item) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    const [updated] = await db.update(portfolioItems)
      .set({ isPublic: !item.isPublic })
      .where(eq(portfolioItems.id, parseInt(id)))
      .returning();

    res.json({ item: updated });
  } catch (error) {
    console.error('Error toggling visibility:', error);
    res.status(500).json({ error: 'Failed to toggle visibility' });
  }
});

// Toggle featured status
router.patch('/portfolio/:id/featured', requireAuth, requireDirector, async (req, res) => {
  try {
    const { id } = req.params;

    const [item] = await db.select().from(portfolioItems)
      .where(and(
        eq(portfolioItems.id, parseInt(id)),
        eq(portfolioItems.directorId, req.user.directorProfile.id)
      ));

    if (!item) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    const [updated] = await db.update(portfolioItems)
      .set({ featured: !item.featured })
      .where(eq(portfolioItems.id, parseInt(id)))
      .returning();

    res.json({ item: updated });
  } catch (error) {
    console.error('Error toggling featured status:', error);
    res.status(500).json({ error: 'Failed to toggle featured status' });
  }
});

// Delete portfolio item
router.delete('/portfolio/:id', requireAuth, requireDirector, async (req, res) => {
  try {
    const { id } = req.params;

    const [deleted] = await db.delete(portfolioItems)
      .where(and(
        eq(portfolioItems.id, parseInt(id)),
        eq(portfolioItems.directorId, req.user.directorProfile.id)
      ))
      .returning();

    if (!deleted) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    res.json({ message: 'Portfolio item deleted successfully' });
  } catch (error) {
    console.error('Error deleting portfolio item:', error);
    res.status(500).json({ error: 'Failed to delete portfolio item' });
  }
});

// Reorder portfolio items
router.post('/portfolio/reorder', requireAuth, requireDirector, async (req, res) => {
  try {
    const { items } = req.body;

    await db.transaction(async (tx) => {
      for (const item of items) {
        await tx.update(portfolioItems)
          .set({ displayOrder: item.displayOrder })
          .where(and(
            eq(portfolioItems.id, item.id),
            eq(portfolioItems.directorId, req.user.directorProfile.id)
          ));
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error reordering items:', error);
    res.status(500).json({ error: 'Failed to reorder items' });
  }
});

export default router;
```

---

## 7. Database Schema

Add this table to your database if it doesn't already exist.

**SQL Migration:**

```sql
CREATE TABLE IF NOT EXISTS portfolio_items (
  id SERIAL PRIMARY KEY,
  director_id INTEGER NOT NULL REFERENCES director_profiles(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  category VARCHAR(50) NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_public BOOLEAN DEFAULT true,
  featured BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_portfolio_director ON portfolio_items(director_id);
CREATE INDEX idx_portfolio_order ON portfolio_items(director_id, display_order);
```

**Drizzle Schema (TypeScript):**

```typescript
// db/schema.ts
export const portfolioItems = pgTable("portfolio_items", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  videoUrl: text("video_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  category: varchar("category", { length: 50 }).notNull(),
  displayOrder: integer("display_order").notNull().default(0),
  isPublic: boolean("is_public").default(true),
  featured: boolean("featured").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
```

---

## 8. Installation Instructions

### Step 1: Install Required Dependencies

```bash
# Frontend dependencies
cd client
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
npm install react-hook-form @hookform/resolvers zod

# Backend dependencies (if not already installed)
cd ../server
npm install drizzle-orm
```

### Step 2: Apply Database Migration

1. Create a new migration file:
   ```bash
   npx drizzle-kit generate:pg
   ```

2. Add the portfolio_items table schema to the migration

3. Run the migration:
   ```bash
   npx drizzle-kit push:pg
   ```

### Step 3: Update Server Configuration

1. Add the security middleware to your Express app:
   ```javascript
   // server/index.js
   import { securityHeaders } from './middleware/security.js';
   app.use(securityHeaders);
   ```

2. Add the directors routes:
   ```javascript
   // server/index.js
   import directorsRouter from './routes/directors.js';
   app.use('/api/directors', directorsRouter);
   ```

### Step 4: Create Component Files

1. Create the following file structure:
   ```
   client/src/
   ├── components/
   │   ├── portfolio/
   │   │   └── VideoPlayer.tsx
   │   └── director/
   │       ├── AddPortfolioItemModal.tsx
   │       └── EditPortfolioItemModal.tsx
   └── pages/
       └── director/
           └── Portfolio.tsx
   ```

2. Copy the component code into each file

### Step 5: Test the Implementation

1. Start your development server
2. Navigate to `/director/portfolio`
3. Verify that:
   - Videos play correctly (no CSP errors in console)
   - You can add new portfolio items
   - You can edit existing items
   - Drag-and-drop reordering works
   - Visibility and featured toggles work
   - Delete functionality works

### Troubleshooting

**If videos still don't play:**
1. Check browser console for CSP errors
2. Verify the security headers are being applied
3. Try different video URLs (Vimeo and YouTube)
4. Check that the server is restarted after adding middleware

**If drag-and-drop doesn't work:**
1. Ensure @dnd-kit packages are installed
2. Check for JavaScript errors in console
3. Verify the portfolio items have unique IDs

**If API calls fail:**
1. Check that authentication middleware is working
2. Verify the director profile exists for the user
3. Check server logs for detailed error messages

---

## Notes

- The CSP configuration allows video embeds from Vimeo and YouTube while maintaining security
- The video player component automatically handles different video sources
- Portfolio items can be public or private, controlling visibility on the public profile
- Featured items can be highlighted on the public profile
- The drag-and-drop functionality allows easy reordering of portfolio items
- All API endpoints include proper authentication and authorization checks