import React, { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { apiRequest } from '@/lib/queryClient';
import { Loader2, CheckCircle, XCircle, AlertCircle, Calendar, MapPin, DollarSign, User } from 'lucide-react';

const responseSchema = z.object({
  interestedStatus: z.enum(['interested', 'not_interested', 'maybe']),
  availabilityNotes: z.string().optional(),
  hasCalendarConflict: z.boolean().optional(),
  conflictDates: z.array(z.string()).optional(),
  locationAccepted: z.boolean().optional(),
  workLocationPreference: z.string().optional(),
  workLocationCountry: z.string().optional(),
  workLocationCity: z.string().optional(),
  locationNotes: z.string().optional(),
  legalEligibilityConfirmed: z.boolean().optional(),
  legalCountry: z.string().optional(),
  workPermitStatus: z.enum(['citizen', 'permanent_resident', 'work_visa', 'none']).optional(),
  taxStatus: z.enum(['freelancer', 'company', 'other']).optional(),
  legalNotes: z.string().optional(),
  rateAccepted: z.boolean().optional(),
  proposedDayRate: z.number().optional(),
  proposedTotalFee: z.number().optional(),
  rateNotes: z.string().optional(),
  declineReason: z.enum(['rate', 'location', 'schedule', 'project_type', 'other']).optional(),
  declineReasonDetails: z.string().optional(),
});

type ResponseFormData = z.infer<typeof responseSchema>;

interface AvailabilityData {
  project: {
    title: string;
    description: string;
    clientName: string;
    location: string;
    country: string;
    city: string;
    shootDate: string;
  };
  talent: {
    name: string;
    email: string;
    profileImageUrl?: string;
  };
  rates: {
    gross: number | null;
    net: number | null;
    commission: number;
  };
  deadline: string;
  workLocation: string;
  requiresWorkAuth: boolean;
  message: string;
}

export default function AvailabilityResponseForm() {
  const { token } = useParams();
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availabilityData, setAvailabilityData] = useState<AvailabilityData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const form = useForm<ResponseFormData>({
    resolver: zodResolver(responseSchema),
    defaultValues: {
      interestedStatus: 'interested',
      hasCalendarConflict: false,
      locationAccepted: true,
      legalEligibilityConfirmed: true,
      rateAccepted: true,
      workPermitStatus: 'citizen',
      taxStatus: 'freelancer',
    },
  });

  const watchedInterest = form.watch('interestedStatus');

  useEffect(() => {
    const fetchAvailabilityData = async () => {
      if (!token) {
        setError('Invalid or missing token');
        setIsLoading(false);
        return;
      }

      try {
        const response = await apiRequest(`/api/availability-response/${token}`, {
          method: 'GET',
        });

        if (response.ok) {
          const data = await response.json();
          setAvailabilityData(data);
        } else {
          const errorData = await response.json();
          setError(errorData.error || 'Failed to load availability check data');
        }
      } catch (err) {
        setError('Failed to load availability check. The link may be expired or invalid.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchAvailabilityData();
  }, [token]);

  const onSubmit = async (data: ResponseFormData) => {
    if (!token) return;

    setIsSubmitting(true);
    try {
      const response = await apiRequest(`/api/availability-response/${token}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        setSubmitted(true);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to submit response');
      }
    } catch (err) {
      setError('Failed to submit response. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading availability check...</span>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex items-center justify-center p-8 text-center">
            <div>
              <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Error</h3>
              <p className="text-gray-600">{error}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex items-center justify-center p-8 text-center">
            <div>
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Response Submitted</h3>
              <p className="text-gray-600">
                Thank you for your response. The client will be notified and will contact you directly if needed.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!availabilityData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex items-center justify-center p-8 text-center">
            <div>
              <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Data Available</h3>
              <p className="text-gray-600">Unable to load availability check details.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="h-5 w-5 mr-2" />
              Availability Check Response
            </CardTitle>
            <CardDescription>
              Please review the project details and respond to this availability check
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Project Details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Project Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-medium text-gray-900">{availabilityData.project.title}</h3>
              <p className="text-gray-600 mt-1">{availabilityData.project.description}</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center">
                <User className="h-4 w-4 mr-2 text-gray-500" />
                <span className="text-sm text-gray-600">Client: {availabilityData.project.clientName}</span>
              </div>
              
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                <span className="text-sm text-gray-600">
                  Shoot Date: {new Date(availabilityData.project.shootDate).toLocaleDateString()}
                </span>
              </div>
              
              <div className="flex items-center">
                <MapPin className="h-4 w-4 mr-2 text-gray-500" />
                <span className="text-sm text-gray-600">
                  Location: {availabilityData.project.city}, {availabilityData.project.country}
                </span>
              </div>
              
              {availabilityData.rates.gross && (
                <div className="flex items-center">
                  <DollarSign className="h-4 w-4 mr-2 text-gray-500" />
                  <span className="text-sm text-gray-600">
                    Day Rate: ${(availabilityData.rates.gross / 100).toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            {availabilityData.message && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-1">Message from Client</h4>
                <p className="text-blue-700 text-sm">{availabilityData.message}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Response Form */}
        <Card>
          <CardHeader>
            <CardTitle>Your Response</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Interest Level */}
                <FormField
                  control={form.control}
                  name="interestedStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Are you interested in this project?</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          className="flex flex-col space-y-2"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="interested" id="interested" />
                            <label htmlFor="interested" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                              Yes, I'm interested
                            </label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="maybe" id="maybe" />
                            <label htmlFor="maybe" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                              Maybe, I need more information
                            </label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="not_interested" id="not_interested" />
                            <label htmlFor="not_interested" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                              No, I'm not interested
                            </label>
                          </div>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Conditional sections based on interest */}
                {watchedInterest === 'not_interested' && (
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="declineReason"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reason for declining</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a reason" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="rate">Rate/Budget</SelectItem>
                              <SelectItem value="location">Location</SelectItem>
                              <SelectItem value="schedule">Schedule/Timing</SelectItem>
                              <SelectItem value="project_type">Project Type</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="declineReasonDetails"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Additional details (optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Please provide any additional details..."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {(watchedInterest === 'interested' || watchedInterest === 'maybe') && (
                  <div className="space-y-6">
                    {/* Availability Section */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Availability</h3>
                      
                      <FormField
                        control={form.control}
                        name="hasCalendarConflict"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>I have calendar conflicts for the proposed dates</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="availabilityNotes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Availability notes (optional)</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Any notes about your availability, alternative dates, etc..."
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Location Section */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Location</h3>
                      
                      <FormField
                        control={form.control}
                        name="locationAccepted"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>I can work at the proposed location</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="locationNotes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Location notes (optional)</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Any concerns about location, travel requirements, etc..."
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Legal/Work Authorization */}
                    {availabilityData.requiresWorkAuth && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-medium">Work Authorization</h3>
                        
                        <FormField
                          control={form.control}
                          name="legalEligibilityConfirmed"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel>I am legally eligible to work in this location</FormLabel>
                              </div>
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="workPermitStatus"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Work permit status</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select your status" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="citizen">Citizen</SelectItem>
                                  <SelectItem value="permanent_resident">Permanent Resident</SelectItem>
                                  <SelectItem value="work_visa">Work Visa</SelectItem>
                                  <SelectItem value="none">No Work Authorization</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    {/* Rate Section */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Rate</h3>
                      
                      <FormField
                        control={form.control}
                        name="rateAccepted"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>I accept the proposed rate</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="rateNotes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Rate notes (optional)</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Any notes about the rate, counter-proposals, etc..."
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-4">
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      'Submit Response'
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}