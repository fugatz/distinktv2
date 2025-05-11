import React, { useState } from 'react';
import { WizardStepProps } from './wizard-layout';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Plus, Trash2, Edit, MoveUp, MoveDown } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle
} from '@/components/ui/dialog';
import { PortfolioItem } from '@/types/director';

export const PortfolioStep: React.FC<WizardStepProps> = ({ 
  profile, 
  updateProfile 
}) => {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState<Partial<PortfolioItem> | null>(null);
  const [editIndex, setEditIndex] = useState<number | null>(null);

  const portfolioItems = profile.portfolio || [];

  const handleAddItem = () => {
    setCurrentItem({
      title: '',
      description: '',
      category: 'commercials',
      thumbnailUrl: '',
      videoUrl: '',
      clientName: '',
      year: new Date().getFullYear(),
      featured: false,
    });
    setIsAddDialogOpen(true);
  };

  const handleEditItem = (item: PortfolioItem, index: number) => {
    setCurrentItem(item);
    setEditIndex(index);
    setIsEditDialogOpen(true);
  };

  const handleSaveItem = () => {
    if (!currentItem?.title || !currentItem?.thumbnailUrl) {
      // Show error or prevent saving
      return;
    }

    const newPortfolio = [...portfolioItems];
    
    if (editIndex !== null) {
      // Edit existing item
      newPortfolio[editIndex] = {
        ...newPortfolio[editIndex],
        ...currentItem,
        id: newPortfolio[editIndex].id // Preserve the original ID
      } as PortfolioItem;
    } else {
      // Add new item
      newPortfolio.push({
        ...currentItem,
        id: Date.now(), // Temporary ID for new items
      } as PortfolioItem);
    }

    updateProfile({ portfolio: newPortfolio });
    setIsAddDialogOpen(false);
    setIsEditDialogOpen(false);
    setCurrentItem(null);
    setEditIndex(null);
  };

  const handleDeleteItem = (index: number) => {
    const newPortfolio = [...portfolioItems];
    newPortfolio.splice(index, 1);
    updateProfile({ portfolio: newPortfolio });
  };

  const handleMoveItem = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) || 
      (direction === 'down' && index === portfolioItems.length - 1)
    ) {
      return;
    }

    const newPortfolio = [...portfolioItems];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    // Swap items
    [newPortfolio[index], newPortfolio[targetIndex]] = 
      [newPortfolio[targetIndex], newPortfolio[index]];
      
    updateProfile({ portfolio: newPortfolio });
  };

  const handleInputChange = (field: string, value: string | number | boolean) => {
    if (currentItem) {
      setCurrentItem({
        ...currentItem,
        [field]: value
      });
    }
  };

  const categoryOptions = [
    { value: 'commercials', label: 'Commercials' },
    { value: 'music_videos', label: 'Music Videos' },
    { value: 'short_films', label: 'Short Films' },
    { value: 'features', label: 'Features' },
    { value: 'documentaries', label: 'Documentaries' },
    { value: 'press', label: 'Press' },
    { value: 'other', label: 'Other' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium">Portfolio Items</h3>
        <Button onClick={handleAddItem}>
          <Plus className="h-4 w-4 mr-2" />
          Add Item
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {portfolioItems.length > 0 ? (
          portfolioItems.map((item, index) => (
            <Card key={item.id || index}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{item.title}</CardTitle>
                <div className="text-sm text-muted-foreground">
                  {item.category.replace('_', ' ')} • {item.year}
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                {item.thumbnailUrl && (
                  <div className="aspect-video bg-muted rounded-md overflow-hidden mb-2">
                    <img 
                      src={item.thumbnailUrl} 
                      alt={item.title} 
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                {item.description && (
                  <p className="text-sm truncate">{item.description}</p>
                )}
              </CardContent>
              <CardFooter className="flex justify-end space-x-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => handleMoveItem(index, 'up')}
                  disabled={index === 0}
                >
                  <MoveUp className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => handleMoveItem(index, 'down')}
                  disabled={index === portfolioItems.length - 1}
                >
                  <MoveDown className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => handleEditItem(item, index)}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-destructive"
                  onClick={() => handleDeleteItem(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))
        ) : (
          <div className="col-span-2 bg-muted p-6 rounded-lg text-center">
            <p className="text-muted-foreground">
              No portfolio items yet. Add your best work to showcase your talent.
            </p>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <Separator />
        <div className="space-y-2">
          <Label htmlFor="reelUrl">Reel URL</Label>
          <Input
            id="reelUrl"
            placeholder="https://vimeo.com/yourreelurl"
            value={profile.reelUrl || ''}
            onChange={(e) => updateProfile({ reelUrl: e.target.value })}
          />
          <p className="text-sm text-muted-foreground">
            Set your main Hero reel that will be featured prominently on your profile
          </p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="reelThumbnail">Reel Thumbnail URL</Label>
          <Input
            id="reelThumbnail"
            placeholder="URL to your reel thumbnail image"
            value={profile.reelThumbnailUrl || ''}
            onChange={(e) => updateProfile({ reelThumbnailUrl: e.target.value })}
          />
        </div>
      </div>

      {/* Add Portfolio Item Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Portfolio Item</DialogTitle>
            <DialogDescription>
              Add details about your work to your portfolio
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={currentItem?.title || ''}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="Project title"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select 
                value={currentItem?.category as string} 
                onValueChange={(value) => handleInputChange('category', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categoryOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="thumbnailUrl">Thumbnail URL *</Label>
              <Input
                id="thumbnailUrl"
                value={currentItem?.thumbnailUrl || ''}
                onChange={(e) => handleInputChange('thumbnailUrl', e.target.value)}
                placeholder="https://example.com/thumbnail.jpg"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="videoUrl">Video URL</Label>
              <Input
                id="videoUrl"
                value={currentItem?.videoUrl || ''}
                onChange={(e) => handleInputChange('videoUrl', e.target.value)}
                placeholder="https://vimeo.com/your-video"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="clientName">Client</Label>
              <Input
                id="clientName"
                value={currentItem?.clientName || ''}
                onChange={(e) => handleInputChange('clientName', e.target.value)}
                placeholder="Client name"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="year">Year</Label>
              <Input
                id="year"
                type="number"
                value={currentItem?.year || new Date().getFullYear()}
                onChange={(e) => handleInputChange('year', parseInt(e.target.value))}
                placeholder="Year"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={currentItem?.description || ''}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Brief description of this work"
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveItem}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Portfolio Item Dialog - shares most of the same content with Add dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Portfolio Item</DialogTitle>
            <DialogDescription>
              Update details for your portfolio item
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title *</Label>
              <Input
                id="edit-title"
                value={currentItem?.title || ''}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="Project title"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-category">Category *</Label>
              <Select 
                value={currentItem?.category as string} 
                onValueChange={(value) => handleInputChange('category', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categoryOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-thumbnailUrl">Thumbnail URL *</Label>
              <Input
                id="edit-thumbnailUrl"
                value={currentItem?.thumbnailUrl || ''}
                onChange={(e) => handleInputChange('thumbnailUrl', e.target.value)}
                placeholder="https://example.com/thumbnail.jpg"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-videoUrl">Video URL</Label>
              <Input
                id="edit-videoUrl"
                value={currentItem?.videoUrl || ''}
                onChange={(e) => handleInputChange('videoUrl', e.target.value)}
                placeholder="https://vimeo.com/your-video"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-clientName">Client</Label>
              <Input
                id="edit-clientName"
                value={currentItem?.clientName || ''}
                onChange={(e) => handleInputChange('clientName', e.target.value)}
                placeholder="Client name"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-year">Year</Label>
              <Input
                id="edit-year"
                type="number"
                value={currentItem?.year || new Date().getFullYear()}
                onChange={(e) => handleInputChange('year', parseInt(e.target.value))}
                placeholder="Year"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={currentItem?.description || ''}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Brief description of this work"
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveItem}>
              Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};