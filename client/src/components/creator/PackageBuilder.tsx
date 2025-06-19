import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Plus, 
  Trash2, 
  Package, 
  DollarSign, 
  Clock, 
  Star, 
  Eye,
  Edit3,
  Copy,
  Settings,
  TrendingUp,
  Users
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

const deliverableSchema = z.object({
  platform: z.string().min(1, 'Platform is required'),
  contentType: z.enum(['video', 'story', 'post', 'reel', 'carousel', 'live']),
  quantity: z.number().min(1, 'Quantity must be at least 1'),
  duration: z.string().optional(),
  specifications: z.string().min(1, 'Specifications are required'),
  includedRevisions: z.number().min(0).default(1),
});

const packageSchema = z.object({
  packageName: z.string().min(3, 'Package name must be at least 3 characters'),
  description: z.string().optional(),
  deliverables: z.array(deliverableSchema).min(1, 'Add at least one deliverable'),
  basePrice: z.number().min(5000, 'Minimum price is $50'),
  turnaroundDays: z.number().min(1).max(30),
  usageRights: z.enum(['organic_only', 'paid_ads_30days', 'paid_ads_90days', 'paid_ads_unlimited', 'full_buyout']),
  rushDeliveryAvailable: z.boolean(),
  rushDeliveryPrice: z.number().optional(),
  maxRevisions: z.number().min(0).default(2),
  isActive: z.boolean().default(true),
  isPublic: z.boolean().default(true),
});

type PackageFormData = z.infer<typeof packageSchema>;

const USAGE_RIGHTS_LABELS = {
  organic_only: 'Organic Only',
  paid_ads_30days: 'Paid Ads (30 days)',
  paid_ads_90days: 'Paid Ads (90 days)', 
  paid_ads_unlimited: 'Paid Ads (Unlimited)',
  full_buyout: 'Full Buyout'
};

const STARTER_TEMPLATES = [
  {
    name: 'Social Media Starter',
    description: 'Perfect for brands new to creator partnerships',
    deliverables: [
      {
        platform: 'instagram',
        contentType: 'post' as const,
        quantity: 1,
        specifications: 'Feed post with caption and brand integration',
        includedRevisions: 1,
      },
      {
        platform: 'instagram',
        contentType: 'story' as const,
        quantity: 3,
        specifications: 'Story slides with brand mention and swipe-up',
        includedRevisions: 1,
      },
    ],
    basePrice: 25000, // $250
    turnaroundDays: 5,
    usageRights: 'organic_only' as const,
  },
  {
    name: 'TikTok Viral Bundle',
    description: 'Trending TikTok content package',
    deliverables: [
      {
        platform: 'tiktok',
        contentType: 'video' as const,
        quantity: 3,
        duration: '15-60 seconds',
        specifications: 'Trending audio, branded hashtags, native integration',
        includedRevisions: 2,
      },
    ],
    basePrice: 50000, // $500
    turnaroundDays: 7,
    usageRights: 'paid_ads_30days' as const,
  },
  {
    name: 'Premium Multi-Platform',
    description: 'Comprehensive content across platforms',
    deliverables: [
      {
        platform: 'instagram',
        contentType: 'reel' as const,
        quantity: 2,
        duration: '15-30 seconds',
        specifications: 'High-quality reels with trending music',
        includedRevisions: 2,
      },
      {
        platform: 'tiktok',
        contentType: 'video' as const,
        quantity: 2,
        duration: '15-60 seconds', 
        specifications: 'Native TikTok content with trending elements',
        includedRevisions: 2,
      },
      {
        platform: 'instagram',
        contentType: 'story' as const,
        quantity: 5,
        specifications: 'Story sequence with polls and engagement',
        includedRevisions: 1,
      },
    ],
    basePrice: 100000, // $1000
    turnaroundDays: 10,
    usageRights: 'paid_ads_90days' as const,
  }
];

interface Package {
  id: number;
  packageName: string;
  description?: string;
  deliverables: any[];
  basePrice: number;
  turnaroundDays: number;
  usageRights: string;
  isActive: boolean;
  isPublic: boolean;
  timesOrdered?: number;
  avgRating?: number;
  createdAt: string;
}

export function PackageBuilder() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const { data: packages = [], isLoading } = useQuery({
    queryKey: ['/api/creators/packages'],
  });

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<PackageFormData>({
    resolver: zodResolver(packageSchema),
    defaultValues: {
      deliverables: [
        {
          platform: '',
          contentType: 'post',
          quantity: 1,
          specifications: '',
          includedRevisions: 1,
        },
      ],
      rushDeliveryAvailable: false,
      turnaroundDays: 5,
      usageRights: 'organic_only',
      maxRevisions: 2,
      isActive: true,
      isPublic: true,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'deliverables',
  });

  const createPackageMutation = useMutation({
    mutationFn: (data: PackageFormData) => apiRequest('/api/creators/packages', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/creators/packages'] });
      toast({
        title: 'Package created successfully',
        description: 'Your new package is now available for brands',
      });
      reset();
      setIsCreating(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to create package',
        description: error.message || 'Please try again',
        variant: 'destructive',
      });
    },
  });

  const updatePackageMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<PackageFormData> }) =>
      apiRequest(`/api/creators/packages/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/creators/packages'] });
      toast({
        title: 'Package updated successfully',
      });
      setSelectedPackage(null);
    },
  });

  const deletePackageMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/creators/packages/${id}`, {
      method: 'DELETE',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/creators/packages'] });
      toast({
        title: 'Package deleted successfully',
      });
    },
  });

  const onSubmit = async (data: PackageFormData) => {
    if (selectedPackage) {
      updatePackageMutation.mutate({ id: selectedPackage.id, data });
    } else {
      createPackageMutation.mutate(data);
    }
  };

  const loadTemplate = (template: typeof STARTER_TEMPLATES[0]) => {
    setValue('packageName', template.name);
    setValue('description', template.description);
    setValue('deliverables', template.deliverables);
    setValue('basePrice', template.basePrice);
    setValue('turnaroundDays', template.turnaroundDays);
    setValue('usageRights', template.usageRights);
  };

  const editPackage = (pkg: Package) => {
    setSelectedPackage(pkg);
    setValue('packageName', pkg.packageName);
    setValue('description', pkg.description || '');
    setValue('deliverables', pkg.deliverables);
    setValue('basePrice', pkg.basePrice);
    setValue('turnaroundDays', pkg.turnaroundDays);
    setValue('usageRights', pkg.usageRights as any);
    setValue('isActive', pkg.isActive);
    setValue('isPublic', pkg.isPublic);
    setIsCreating(true);
  };

  const duplicatePackage = (pkg: Package) => {
    setValue('packageName', `Copy of ${pkg.packageName}`);
    setValue('description', pkg.description || '');
    setValue('deliverables', pkg.deliverables);
    setValue('basePrice', pkg.basePrice);
    setValue('turnaroundDays', pkg.turnaroundDays);
    setValue('usageRights', pkg.usageRights as any);
    setValue('isActive', true);
    setValue('isPublic', true);
    setSelectedPackage(null);
    setIsCreating(true);
  };

  const formatPrice = (cents: number) => `$${(cents / 100).toFixed(0)}`;

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading packages...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Package Builder</h1>
          <p className="text-gray-600 mt-2">
            Create and manage your content packages for brands
          </p>
        </div>
        <Button onClick={() => setIsCreating(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          New Package
        </Button>
      </div>

      <Tabs defaultValue="packages" className="space-y-6">
        <TabsList>
          <TabsTrigger value="packages">My Packages ({packages.length})</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="packages" className="space-y-6">
          {/* Package Grid */}
          {packages.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {packages.map((pkg: Package) => (
                <Card key={pkg.id} className="relative group">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{pkg.packageName}</CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant={pkg.isActive ? 'default' : 'secondary'}>
                            {pkg.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                          {!pkg.isPublic && (
                            <Badge variant="outline">Private</Badge>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-blue-600">
                          {formatPrice(pkg.basePrice)}
                        </p>
                        <p className="text-sm text-gray-500">
                          {pkg.turnaroundDays} days
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="space-y-3">
                    {pkg.description && (
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {pkg.description}
                      </p>
                    )}
                    
                    {/* Deliverables Summary */}
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Deliverables:</p>
                      <div className="space-y-1">
                        {pkg.deliverables.slice(0, 2).map((deliverable: any, idx: number) => (
                          <div key={idx} className="text-xs text-gray-600 flex items-center gap-1">
                            <span className="capitalize">{deliverable.platform}</span>
                            <span>•</span>
                            <span>{deliverable.quantity}x {deliverable.contentType}</span>
                          </div>
                        ))}
                        {pkg.deliverables.length > 2 && (
                          <p className="text-xs text-gray-500">
                            +{pkg.deliverables.length - 2} more
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Usage Rights */}
                    <div className="flex items-center gap-1 text-sm">
                      <Settings className="h-3 w-3 text-gray-400" />
                      <span className="text-gray-600">
                        {USAGE_RIGHTS_LABELS[pkg.usageRights as keyof typeof USAGE_RIGHTS_LABELS]}
                      </span>
                    </div>

                    {/* Stats */}
                    {(pkg.timesOrdered || pkg.avgRating) && (
                      <div className="flex items-center justify-between text-sm pt-2 border-t">
                        {pkg.timesOrdered && (
                          <span className="flex items-center gap-1 text-gray-600">
                            <TrendingUp className="h-3 w-3" />
                            {pkg.timesOrdered} orders
                          </span>
                        )}
                        {pkg.avgRating && (
                          <span className="flex items-center gap-1 text-gray-600">
                            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                            {parseFloat(pkg.avgRating).toFixed(1)}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => editPackage(pkg)}
                        className="flex-1"
                      >
                        <Edit3 className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => duplicatePackage(pkg)}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deletePackageMutation.mutate(pkg.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="text-center py-12">
              <CardContent>
                <Package className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium mb-2">No packages yet</h3>
                <p className="text-gray-600 mb-4">
                  Create your first package to start offering services to brands
                </p>
                <Button onClick={() => setIsCreating(true)}>
                  Create Your First Package
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Package Performance</CardTitle>
              <CardDescription>
                Track how your packages are performing
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {packages.filter((p: Package) => p.isActive).length}
                  </div>
                  <div className="text-sm text-gray-600">Active Packages</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {packages.reduce((sum: number, p: Package) => sum + (p.timesOrdered || 0), 0)}
                  </div>
                  <div className="text-sm text-gray-600">Total Orders</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {formatPrice(packages.reduce((sum: number, p: Package) => 
                      sum + (p.basePrice * (p.timesOrdered || 0)), 0))}
                  </div>
                  <div className="text-sm text-gray-600">Total Revenue</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Package Settings</CardTitle>
              <CardDescription>
                Configure global settings for your packages
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Alert>
                <AlertDescription>
                  Global package settings will be available in a future update.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Package Creation/Edit Modal */}
      {isCreating && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <h2 className="text-2xl font-bold">
                {selectedPackage ? 'Edit Package' : 'Create New Package'}
              </h2>
            </div>
            
            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
              {/* Quick Templates */}
              {!selectedPackage && (
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Start Templates</CardTitle>
                    <CardDescription>
                      Use these templates as a starting point
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {STARTER_TEMPLATES.map((template, idx) => (
                        <div
                          key={idx}
                          className="border rounded-lg p-4 cursor-pointer hover:border-blue-500 transition-colors"
                          onClick={() => loadTemplate(template)}
                        >
                          <h4 className="font-medium mb-1">{template.name}</h4>
                          <p className="text-sm text-gray-600 mb-2">
                            {template.description}
                          </p>
                          <p className="text-lg font-bold text-blue-600">
                            {formatPrice(template.basePrice)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Package Details */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="packageName">Package Name</Label>
                  <Input
                    id="packageName"
                    {...register('packageName')}
                    placeholder="e.g., Social Media Starter"
                  />
                  {errors.packageName && (
                    <p className="text-sm text-red-500 mt-1">{errors.packageName.message}</p>
                  )}
                </div>
                
                <div>
                  <Label htmlFor="basePrice">Price (USD)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="basePrice"
                      type="number"
                      {...register('basePrice', { valueAsNumber: true })}
                      placeholder="250"
                      className="pl-10"
                      min="50"
                      step="10"
                    />
                  </div>
                  {errors.basePrice && (
                    <p className="text-sm text-red-500 mt-1">{errors.basePrice.message}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  {...register('description')}
                  placeholder="Describe what this package includes and what makes it special"
                  rows={3}
                />
              </div>

              {/* Deliverables */}
              <div>
                <Label>Deliverables</Label>
                <div className="space-y-4 mt-2">
                  {fields.map((field, index) => (
                    <Card key={field.id}>
                      <CardContent className="pt-4">
                        <div className="grid grid-cols-2 gap-4 mb-4">
                          <div>
                            <Label>Platform</Label>
                            <Select onValueChange={(value) => setValue(`deliverables.${index}.platform`, value)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select platform" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="instagram">Instagram</SelectItem>
                                <SelectItem value="tiktok">TikTok</SelectItem>
                                <SelectItem value="youtube">YouTube</SelectItem>
                                <SelectItem value="twitter">Twitter</SelectItem>
                                <SelectItem value="linkedin">LinkedIn</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div>
                            <Label>Content Type</Label>
                            <Select onValueChange={(value) => setValue(`deliverables.${index}.contentType`, value as any)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="post">Post</SelectItem>
                                <SelectItem value="story">Story</SelectItem>
                                <SelectItem value="reel">Reel</SelectItem>
                                <SelectItem value="video">Video</SelectItem>
                                <SelectItem value="carousel">Carousel</SelectItem>
                                <SelectItem value="live">Live</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-4">
                          <div>
                            <Label>Quantity</Label>
                            <Input
                              type="number"
                              {...register(`deliverables.${index}.quantity`, { valueAsNumber: true })}
                              min="1"
                            />
                          </div>
                          
                          <div>
                            <Label>Duration (Optional)</Label>
                            <Input
                              {...register(`deliverables.${index}.duration`)}
                              placeholder="e.g., 30 seconds"
                            />
                          </div>
                          
                          <div>
                            <Label>Revisions</Label>
                            <Input
                              type="number"
                              {...register(`deliverables.${index}.includedRevisions`, { valueAsNumber: true })}
                              min="0"
                              defaultValue="1"
                            />
                          </div>
                        </div>

                        <div>
                          <Label>Specifications</Label>
                          <Textarea
                            {...register(`deliverables.${index}.specifications`)}
                            placeholder="Describe what this deliverable includes"
                            rows={2}
                          />
                        </div>

                        {fields.length > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => remove(index)}
                            className="mt-3 text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Remove
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                  
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => append({
                      platform: '',
                      contentType: 'post',
                      quantity: 1,
                      specifications: '',
                      includedRevisions: 1,
                    })}
                    className="w-full"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Deliverable
                  </Button>
                </div>
              </div>

              {/* Package Settings */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="turnaroundDays">Turnaround Time (Days)</Label>
                  <Input
                    id="turnaroundDays"
                    type="number"
                    {...register('turnaroundDays', { valueAsNumber: true })}
                    min="1"
                    max="30"
                  />
                </div>
                
                <div>
                  <Label htmlFor="usageRights">Usage Rights</Label>
                  <Select onValueChange={(value) => setValue('usageRights', value as any)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select usage rights" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="organic_only">Organic Only</SelectItem>
                      <SelectItem value="paid_ads_30days">Paid Ads (30 days)</SelectItem>
                      <SelectItem value="paid_ads_90days">Paid Ads (90 days)</SelectItem>
                      <SelectItem value="paid_ads_unlimited">Paid Ads (Unlimited)</SelectItem>
                      <SelectItem value="full_buyout">Full Buyout</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Rush Delivery */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="rushDeliveryAvailable"
                    {...register('rushDeliveryAvailable')}
                  />
                  <Label htmlFor="rushDeliveryAvailable">
                    Offer rush delivery (additional fee)
                  </Label>
                </div>
                
                {watch('rushDeliveryAvailable') && (
                  <div>
                    <Label htmlFor="rushDeliveryPrice">Rush Delivery Fee (USD)</Label>
                    <Input
                      id="rushDeliveryPrice"
                      type="number"
                      {...register('rushDeliveryPrice', { valueAsNumber: true })}
                      placeholder="100"
                      min="0"
                    />
                  </div>
                )}
              </div>

              {/* Package Visibility */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isActive"
                    {...register('isActive')}
                  />
                  <Label htmlFor="isActive">Package is active</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isPublic"
                    {...register('isPublic')}
                  />
                  <Label htmlFor="isPublic">Visible to brands</Label>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCreating(false);
                    setSelectedPackage(null);
                    reset();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createPackageMutation.isPending || updatePackageMutation.isPending}
                >
                  {createPackageMutation.isPending || updatePackageMutation.isPending ? (
                    'Saving...'
                  ) : (
                    selectedPackage ? 'Update Package' : 'Create Package'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}