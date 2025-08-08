import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, DollarSign, Clock, AlertCircle, CheckCircle, XCircle } from 'lucide-react';

interface AvailabilityResponseFormProps {
  token: string;
}

interface ProjectData {
  title: string;
  description: string;
  location: string;
  country: string;
  city: string;
  shootDates: string;
  clientName: string;
}

interface RateData {
  gross: number;
  net: number;
  platformCommission: number;
}

interface RequirementData {
  requiresWorkAuthorization: boolean;
  workCountry: string;
  travelRequired: boolean;
}

interface TalentData {
  name: string;
  email: string;
}

interface AvailabilityData {
  availabilityCheck: {
    id: number;
    status: string;
    responseDeadline: string;
  };
  project: ProjectData;
  rates: RateData;
  requirements: RequirementData;
  talent: TalentData;
}

interface FormData {
  interestedStatus: string;
  locationAccepted: boolean;
  legalEligibilityConfirmed: boolean;
  rateAccepted: boolean;
  availableFrom: string;
  availableTo: string;
  partialAvailability: boolean;
  declineReason: string;
  declineReasonDetails: string;
  availabilityNotes: string;
}

const AvailabilityResponseForm: React.FC<AvailabilityResponseFormProps> = ({ token }) => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState<AvailabilityData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  
  const [formData, setFormData] = useState<FormData>({
    interestedStatus: '',
    locationAccepted: false,
    legalEligibilityConfirmed: false,
    rateAccepted: false,
    availableFrom: '',
    availableTo: '',
    partialAvailability: false,
    declineReason: '',
    declineReasonDetails: '',
    availabilityNotes: ''
  });

  useEffect(() => {
    fetchAvailabilityData();
  }, [token]);

  const fetchAvailabilityData = async () => {
    try {
      const response = await fetch(`/api/availability-response/${token}`);
      const result = await response.json();
      
      if (!response.ok) {
        setError(result.error || 'Failed to load availability check');
        if (result.expired) {
          setError('This opportunity has expired. The response deadline has passed.');
        }
        if (result.alreadyResponded) {
          setError(`You have already responded to this opportunity as "${result.status}".`);
        }
        return;
      }
      
      setData(result);
    } catch (err) {
      setError('Failed to load availability check. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (status: string) => {
    setSubmitting(true);
    
    try {
      const response = await fetch(`/api/availability-response/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          interestedStatus: status
        })
      });

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to submit response');
      }
      
      setSubmitted(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading opportunity details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
          <div className="text-center">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Unable to Load</h2>
            <p className="text-gray-600">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
          <div className="text-center">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Response Submitted!</h2>
            <p className="text-gray-600">
              {formData.interestedStatus === 'interested' 
                ? "Thank you for your interest! The client will review all responses and get back to you soon."
                : "Thank you for letting us know. We'll keep you in mind for future opportunities."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-8">
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-8">
            <h1 className="text-3xl font-bold mb-2">Project Opportunity</h1>
            <p className="text-lg opacity-90">{data.project.title}</p>
          </div>
          
          {/* Project Details */}
          <div className="p-8">
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              <div className="space-y-4">
                <div className="flex items-start">
                  <MapPin className="h-5 w-5 text-gray-400 mt-1 mr-3" />
                  <div>
                    <p className="font-semibold text-gray-900">Location</p>
                    <p className="text-gray-600">{data.project.location}</p>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <Calendar className="h-5 w-5 text-gray-400 mt-1 mr-3" />
                  <div>
                    <p className="font-semibold text-gray-900">Shoot Dates</p>
                    <p className="text-gray-600">{data.project.shootDates}</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-start">
                  <DollarSign className="h-5 w-5 text-gray-400 mt-1 mr-3" />
                  <div>
                    <p className="font-semibold text-gray-900">Your Rate</p>
                    <p className="text-gray-600">
                      ${(data.rates.net / 100).toFixed(0)}/day
                      <span className="text-sm text-gray-500 ml-2">
                        (after {data.rates.platformCommission / 100}% platform fee)
                      </span>
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <Clock className="h-5 w-5 text-gray-400 mt-1 mr-3" />
                  <div>
                    <p className="font-semibold text-gray-900">Response Deadline</p>
                    <p className="text-gray-600">
                      {new Date(data.availabilityCheck.responseDeadline).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-6 mb-8">
              <h3 className="font-semibold text-gray-900 mb-3">Project Description</h3>
              <p className="text-gray-600 whitespace-pre-wrap">{data.project.description}</p>
            </div>

            {/* Response Form */}
            <div className="space-y-6">
              <h3 className="text-xl font-semibold text-gray-900">Your Response</h3>
              
              {/* Interest Buttons */}
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={() => setFormData({ ...formData, interestedStatus: 'interested' })}
                  className={`flex-1 py-3 px-6 rounded-lg font-semibold transition-colors ${
                    formData.interestedStatus === 'interested'
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  I'm Interested
                </button>
                
                <button
                  onClick={() => setFormData({ ...formData, interestedStatus: 'not_interested' })}
                  className={`flex-1 py-3 px-6 rounded-lg font-semibold transition-colors ${
                    formData.interestedStatus === 'not_interested'
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Not Available
                </button>
              </div>

              {/* Interested Form Fields */}
              {formData.interestedStatus === 'interested' && (
                <div className="space-y-6 mt-6">
                  {/* Confirmations */}
                  <div className="space-y-4">
                    <label className="flex items-start">
                      <input
                        type="checkbox"
                        checked={formData.locationAccepted}
                        onChange={(e) => setFormData({ ...formData, locationAccepted: e.target.checked })}
                        className="mt-1 mr-3"
                      />
                      <span className="text-gray-700">
                        I can work in {data.project.location} for this project
                      </span>
                    </label>
                    
                    {data.requirements.requiresWorkAuthorization && (
                      <label className="flex items-start">
                        <input
                          type="checkbox"
                          checked={formData.legalEligibilityConfirmed}
                          onChange={(e) => setFormData({ ...formData, legalEligibilityConfirmed: e.target.checked })}
                          className="mt-1 mr-3"
                        />
                        <span className="text-gray-700">
                          I am legally authorized to work in {data.requirements.workCountry}
                        </span>
                      </label>
                    )}
                    
                    <label className="flex items-start">
                      <input
                        type="checkbox"
                        checked={formData.rateAccepted}
                        onChange={(e) => setFormData({ ...formData, rateAccepted: e.target.checked })}
                        className="mt-1 mr-3"
                      />
                      <span className="text-gray-700">
                        I accept the proposed rate of ${(data.rates.net / 100).toFixed(0)}/day
                      </span>
                    </label>
                  </div>

                  {/* Availability Dates */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Available From
                      </label>
                      <input
                        type="date"
                        value={formData.availableFrom}
                        onChange={(e) => setFormData({ ...formData, availableFrom: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Available To
                      </label>
                      <input
                        type="date"
                        value={formData.availableTo}
                        onChange={(e) => setFormData({ ...formData, availableTo: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Additional Notes (Optional)
                    </label>
                    <textarea
                      value={formData.availabilityNotes}
                      onChange={(e) => setFormData({ ...formData, availabilityNotes: e.target.value })}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Any additional information you'd like to share..."
                    />
                  </div>
                </div>
              )}

              {/* Not Interested Form Fields */}
              {formData.interestedStatus === 'not_interested' && (
                <div className="space-y-6 mt-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reason for Declining (Optional)
                    </label>
                    <select
                      value={formData.declineReason}
                      onChange={(e) => setFormData({ ...formData, declineReason: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">Select a reason...</option>
                      <option value="location">Location/Travel constraints</option>
                      <option value="rate">Rate/Budget concerns</option>
                      <option value="timing">Timing/Schedule conflict</option>
                      <option value="legal">Work authorization issues</option>
                      <option value="availability">Already booked</option>
                      <option value="project_fit">Project not a good fit</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  {formData.declineReason && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Additional Details (Optional)
                      </label>
                      <textarea
                        value={formData.declineReasonDetails}
                        onChange={(e) => setFormData({ ...formData, declineReasonDetails: e.target.value })}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Any additional context you'd like to share..."
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Submit Button */}
              {formData.interestedStatus && (
                <div className="pt-6">
                  <button
                    onClick={() => handleSubmit(formData.interestedStatus)}
                    disabled={submitting}
                    className={`w-full py-3 px-6 rounded-lg font-semibold text-white transition-colors ${
                      submitting
                        ? 'bg-gray-400 cursor-not-allowed'
                        : formData.interestedStatus === 'interested'
                        ? 'bg-green-600 hover:bg-green-700'
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    {submitting 
                      ? 'Submitting...' 
                      : formData.interestedStatus === 'interested'
                      ? 'Submit - I\'m Interested'
                      : 'Submit - Not Available'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="bg-blue-50 rounded-lg p-6 text-sm text-blue-800">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 mr-3 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-2">What happens next?</p>
              <ul className="list-disc list-inside space-y-1">
                <li>If interested, you'll be included in the client's shortlist</li>
                <li>The client will review all responses and make final selections</li>
                <li>Selected talent will be contacted for project details and agreements</li>
                <li>Payment and project management will be handled through Distinkt.co</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AvailabilityResponseForm;