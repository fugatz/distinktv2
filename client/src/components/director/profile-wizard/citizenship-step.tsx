import React, { useState } from 'react';
import { WizardStepProps } from './wizard-layout';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Plus } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { VisaDetail } from '@/types/director';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle
} from '@/components/ui/dialog';

export const CitizenshipStep: React.FC<WizardStepProps> = ({ 
  profile, 
  updateProfile 
}) => {
  const [selectedCountries, setSelectedCountries] = useState<string[]>(
    profile.passports?.length ? profile.passports : []
  );
  const [otherCountry, setOtherCountry] = useState('');
  const [selectedWorkRegions, setSelectedWorkRegions] = useState<string[]>(
    profile.territories?.split(',') || []
  );
  const [otherWorkRegion, setOtherWorkRegion] = useState('');
  const [isVisaDialogOpen, setIsVisaDialogOpen] = useState(false);
  const [newVisa, setNewVisa] = useState<VisaDetail>({ country: '', type: '', expiration: '' });
  
  const visaDetails = profile.visaDetails || [];

  // Available citizenship options
  const citizenshipOptions = [
    'United States', 
    'Canada', 
    'United Kingdom', 
    'European Union', 
    'Australia', 
    'China', 
    'Japan', 
    'South Korea', 
    'Other'
  ];

  // Work authorization regions
  const workRegionOptions = [
    'United States', 
    'Canada', 
    'United Kingdom', 
    'European Union', 
    'Australia', 
    'China', 
    'Japan', 
    'South Korea', 
    'Other'
  ];

  // Immigration status options
  const immigrationOptions = [
    { value: 'citizen', label: 'Citizen' },
    { value: 'permanent_resident', label: 'Permanent Resident' },
    { value: 'work_visa', label: 'Work Visa Holder' },
    { value: 'student_visa', label: 'Student Visa Holder' },
    { value: 'tourist_visa', label: 'Tourist Visa (Limited Work)' }
  ];

  // Handle checkbox changes for citizenship and work regions
  const handleCountryChange = (country: string) => {
    let newCountries: string[];
    
    if (selectedCountries.includes(country)) {
      newCountries = selectedCountries.filter(c => c !== country);
    } else {
      newCountries = [...selectedCountries, country];
    }
    
    setSelectedCountries(newCountries);
    updateProfile({ passports: newCountries });
  };

  const handleWorkRegionChange = (region: string) => {
    let newRegions: string[];
    
    if (selectedWorkRegions.includes(region)) {
      newRegions = selectedWorkRegions.filter(r => r !== region);
    } else {
      newRegions = [...selectedWorkRegions, region];
    }
    
    setSelectedWorkRegions(newRegions);
    updateProfile({ territories: newRegions.join(',') });
  };

  // Handle visa details
  const handleAddVisa = () => {
    if (!newVisa.country || !newVisa.type) return;
    
    const updatedVisaDetails = [...visaDetails, newVisa];
    updateProfile({ visaDetails: updatedVisaDetails });
    setNewVisa({ country: '', type: '', expiration: '' });
    setIsVisaDialogOpen(false);
  };

  const handleRemoveVisa = (index: number) => {
    const updatedVisaDetails = [...visaDetails];
    updatedVisaDetails.splice(index, 1);
    updateProfile({ visaDetails: updatedVisaDetails });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">Citizenship & Work Authorization</h2>
        <p className="text-sm text-muted-foreground">
          This information helps us identify projects you're legally eligible for and simplifies international work arrangements.
        </p>
      </div>

      {/* Nationality Section */}
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="nationality">Primary Nationality</Label>
          <Input
            id="nationality"
            placeholder="e.g. American, British, etc."
            value={profile.nationality || ''}
            onChange={(e) => updateProfile({ nationality: e.target.value })}
          />
          <p className="text-sm text-muted-foreground">
            Your primary citizenship or nationality
          </p>
        </div>

        <div className="space-y-2">
          <Label>Citizenship/Passport(s)</Label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 border rounded-md p-3">
            {citizenshipOptions.map(country => (
              <div key={country} className="flex items-center space-x-2">
                <Checkbox
                  id={`citizenship-${country}`}
                  checked={selectedCountries.includes(country)}
                  onCheckedChange={() => handleCountryChange(country)}
                />
                <label
                  htmlFor={`citizenship-${country}`}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  {country}
                </label>
              </div>
            ))}
          </div>
          
          {selectedCountries.includes('Other') && (
            <div className="mt-2">
              <Label htmlFor="otherCountry" className="text-sm">
                Please specify other citizenship countries
              </Label>
              <Input
                id="otherCountry"
                placeholder="e.g. Brazil, Mexico, India"
                value={otherCountry}
                onChange={(e) => {
                  setOtherCountry(e.target.value);
                  const filteredCountries = selectedCountries.filter(c => c !== 'Other (specified)');
                  if (e.target.value) {
                    updateProfile({ 
                      passports: [...filteredCountries, `Other (specified): ${e.target.value}`]
                    });
                  } else {
                    updateProfile({ passports: filteredCountries });
                  }
                }}
              />
            </div>
          )}
        </div>
      </div>

      <Separator className="my-6" />

      {/* Work Authorization Section */}
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="immigrationStatus">Country of Citizenship</Label>
          <Select
            value={profile.immigrationStatus || ''}
            onValueChange={(value) => updateProfile({ immigrationStatus: value })}
          >
            <SelectTrigger id="immigrationStatus">
              <SelectValue placeholder="Select country of citizenship" />
            </SelectTrigger>
            <SelectContent>
              {immigrationOptions.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">
            Select all countries where you are a citizen. This information helps match you with projects based on regional work eligibility.
          </p>
        </div>

        <div className="space-y-2">
          <Label>Territories You're Able to Work In</Label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 border rounded-md p-3">
            {workRegionOptions.map(region => (
              <div key={region} className="flex items-center space-x-2">
                <Checkbox
                  id={`work-${region}`}
                  checked={selectedWorkRegions.includes(region)}
                  onCheckedChange={() => handleWorkRegionChange(region)}
                />
                <label
                  htmlFor={`work-${region}`}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  {region}
                </label>
              </div>
            ))}
          </div>
          
          {selectedWorkRegions.includes('Other') && (
            <div className="mt-2">
              <Label htmlFor="otherWorkRegion" className="text-sm">
                Please specify other territories
              </Label>
              <Input
                id="otherWorkRegion"
                placeholder="e.g. Brazil, Mexico, India"
                value={otherWorkRegion}
                onChange={(e) => {
                  setOtherWorkRegion(e.target.value);
                  const filteredRegions = selectedWorkRegions.filter(r => r !== 'Other (specified)');
                  const newRegions = e.target.value 
                    ? [...filteredRegions, `Other (specified): ${e.target.value}`]
                    : filteredRegions;
                  setSelectedWorkRegions(newRegions);
                  updateProfile({ territories: newRegions.join(',') });
                }}
              />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <Label>Current Visa/Work Permit Details</Label>
            <Button size="sm" variant="outline" onClick={() => setIsVisaDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Visa/Permit
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mb-2">
            You don't need to provide visa numbers - just the basic information about what type of visa or work authorization you have.
          </p>
          
          {visaDetails.length > 0 ? (
            <div className="space-y-2">
              {visaDetails.map((visa: VisaDetail, index: number) => (
                <div key={index} className="flex items-center gap-2 p-3 border rounded-md bg-background">
                  <div className="flex-1 grid grid-cols-3 gap-2">
                    <div className="text-sm">
                      <span className="font-medium">Country:</span> {visa.country}
                    </div>
                    <div className="text-sm">
                      <span className="font-medium">Type:</span> {visa.type}
                    </div>
                    <div className="text-sm">
                      <span className="font-medium">Expires:</span> {visa.expiration}
                    </div>
                  </div>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    onClick={() => handleRemoveVisa(index)}
                    className="h-8 w-8 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="w-full py-3 px-4 bg-muted rounded text-sm text-muted-foreground">
              No visa details added yet. Add details about your work visas and permits.
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="workRestrictions">Work Restrictions or Limitations</Label>
          <Textarea
            id="workRestrictions"
            placeholder="Please note any restrictions on your ability to work in certain countries or time limitations (e.g., maximum stay durations)"
            rows={3}
            value={profile.workRestrictions || ''}
            onChange={(e) => updateProfile({ workRestrictions: e.target.value })}
          />
        </div>
      </div>

      {/* Visa Dialog */}
      <Dialog open={isVisaDialogOpen} onOpenChange={setIsVisaDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Visa/Work Permit</DialogTitle>
            <DialogDescription>
              Enter details about your visa or work permit
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="visaCountry">Country</Label>
              <Input
                id="visaCountry"
                value={newVisa.country}
                onChange={(e) => setNewVisa({ ...newVisa, country: e.target.value })}
                placeholder="e.g. United States"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="visaType">Visa/Permit Type</Label>
              <Input
                id="visaType"
                value={newVisa.type}
                onChange={(e) => setNewVisa({ ...newVisa, type: e.target.value })}
                placeholder="e.g. O-1 Visa, Work Permit"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="visaExpiration">Expiration Date</Label>
              <Input
                id="visaExpiration"
                type="date"
                value={newVisa.expiration}
                onChange={(e) => setNewVisa({ ...newVisa, expiration: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsVisaDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddVisa}>Add Visa</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};