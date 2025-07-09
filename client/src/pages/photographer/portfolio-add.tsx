import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/lib/auth';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQuery } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { motion } from 'framer-motion';
import { ArrowLeft, Camera, Upload } from 'lucide-react';

const portfolioItemSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  category: z.enum(['commercial', 'editorial', 'portrait', 'event', 'product', 'landscape', 'other']),
  client: z.string().optional(),
  year: z.number().min(2000).max(new Date().getFullYear()),
  cameraUsed: z.string().optional(),
  lensUsed: z.string().optional(),
  imageUrl: z.string().url('Must be a valid URL').optional(),
  tags: z.string().optional(),
});

type PortfolioItemForm = z.infer<typeof portfolioItemSchema>;

const CATEGORIES = [
  { value: 'commercial', label: 'Commercial' },
  { value: 'editorial', label: 'Editorial' },
  { value: 'portrait', label: 'Portrait' },
  { value: 'event', label: 'Event' },
  { value: 'product', label: 'Product' },
  { value: 'landscape', label: 'Landscape' },
  { value: 'other', label: 'Other' },
];

const PhotographerPortfolioAdd: React.FC = () => {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  // Fetch photographer profile to get photographer ID
  const { data: photographerData, isLoading } = useQuery({
    queryKey: [`/api/photographers/user/${user?.id}`],
    enabled: !!user?.id,
  });

  const photographerId = photographerData?.profile?.id;

  const form = useForm<PortfolioItemForm>({
    resolver: zodResolver(portfolioItemSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'commercial',
      client: '',
      year: new Date().getFullYear(),
      cameraUsed: '',
      lensUsed: '',
      imageUrl: '',
      tags: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: PortfolioItemForm) => {
      const response = await apiRequest('POST', `/api/photographers/${photographerId}/portfolio`, {
        ...data,
        tags: data.tags ? data.tags.split(',').map(t => t.trim()) : [],
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Portfolio item added successfully',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/photographers/${photographerId}/portfolio`] });
      navigate('/photographer/dashboard');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add portfolio item',
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: PortfolioItemForm) => {
    if (!photographerId) {
      toast({
        title: 'Error',
        description: 'Photographer profile not found',
        variant: 'destructive',
      });
      return;
    }
    createMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#6A8D8D] mx-auto"></div>
          <p className="mt-4 text-[#6A8D8D] font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD]">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[#2C5530] mb-2">
                Add Portfolio Item
              </h1>
              <p className="text-[#6A8D8D] text-lg">
                Showcase your photography work
              </p>
            </div>
            <Button 
              variant="outline"
              onClick={() => navigate('/photographer/dashboard')}
              className="border-[#6A8D8D] text-[#6A8D8D] hover:bg-[#6A8D8D] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>
        </motion.div>

        {/* Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-[#2C5530]">
                <Camera className="w-5 h-5 mr-2" />
                Portfolio Details
              </CardTitle>
              <CardDescription>
                Add details about your photography work
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title *</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Project title" 
                              {...field}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="border-gray-300 focus:border-[#6A8D8D]">
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {CATEGORIES.map((cat) => (
                                <SelectItem key={cat.value} value={cat.value}>
                                  {cat.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description *</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Describe the project, your approach, and any notable aspects"
                            className="min-h-[120px] border-gray-300 focus:border-[#6A8D8D]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="client"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Client</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Client name (optional)" 
                              {...field}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="year"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Year *</FormLabel>
                          <FormControl>
                            <Input 
                              type="number"
                              placeholder="2024" 
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="cameraUsed"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Camera Used</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., Canon EOS R5" 
                              {...field}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="lensUsed"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Lens Used</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., 24-70mm f/2.8" 
                              {...field}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Image URL</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="https://example.com/image.jpg" 
                            {...field}
                            className="border-gray-300 focus:border-[#6A8D8D]"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="tags"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tags</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., nature, portrait, black-and-white (comma separated)" 
                            {...field}
                            className="border-gray-300 focus:border-[#6A8D8D]"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end space-x-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate('/photographer/dashboard')}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createMutation.isPending}
                      className="bg-[#6A8D8D] hover:bg-[#5A7D7D] text-white"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {createMutation.isPending ? 'Adding...' : 'Add to Portfolio'}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default PhotographerPortfolioAdd;