import React, { useState } from 'react';
import { WizardStepProps } from './wizard-layout';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, X } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Award } from '@/types/director';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle
} from '@/components/ui/dialog';

export const ProfessionalStep: React.FC<WizardStepProps> = ({ 
  profile, 
  updateProfile 
}) => {
  const [isAwardDialogOpen, setIsAwardDialogOpen] = useState(false);
  const [newAward, setNewAward] = useState<Partial<Award>>({ name: '', year: new Date().getFullYear() });
  const [newClient, setNewClient] = useState('');

  const awards = profile.awards || [];
  const clients = profile.clients || [];

  const handleAddAward = () => {
    if (!newAward.name || !newAward.year) return;
    
    const updatedAwards = [...awards, newAward as Award];
    updateProfile({ awards: updatedAwards });
    setNewAward({ name: '', year: new Date().getFullYear() });
    setIsAwardDialogOpen(false);
  };

  const handleDeleteAward = (index: number) => {
    const updatedAwards = [...awards];
    updatedAwards.splice(index, 1);
    updateProfile({ awards: updatedAwards });
  };

  const handleAddClient = () => {
    if (!newClient.trim()) return;
    
    const updatedClients = [...clients, newClient];
    updateProfile({ clients: updatedClients });
    setNewClient('');
  };

  const handleDeleteClient = (index: number) => {
    const updatedClients = [...clients];
    updatedClients.splice(index, 1);
    updateProfile({ clients: updatedClients });
  };

  const experienceLevels = [
    { value: 'emerging', label: 'Emerging (1-3 years)' },
    { value: 'established', label: 'Established (4-7 years)' },
    { value: 'veteran', label: 'Veteran (8-15 years)' },
    { value: 'master', label: 'Master (15+ years)' }
  ];

  const travelOptions = [
    { value: 'local_only', label: 'Local projects only' },
    { value: 'domestic', label: 'Domestic travel' },
    { value: 'international', label: 'International travel' },
    { value: 'anywhere', label: 'Anywhere, anytime' }
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="extendedBio">Extended Bio</Label>
        <Textarea
          id="extendedBio"
          placeholder="Tell your full story and showcase your career journey..."
          rows={5}
          value={profile.extendedBio || ''}
          onChange={(e) => updateProfile({ extendedBio: e.target.value })}
        />
        <p className="text-sm text-muted-foreground">
          This extended bio can include more details about your background, influences, and approach to directing.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="pressContent">Press & Publications</Label>
        <Textarea
          id="pressContent"
          placeholder="Add notable press coverage, interviews, or publications about your work..."
          rows={3}
          value={profile.pressContent || ''}
          onChange={(e) => updateProfile({ pressContent: e.target.value })}
        />
      </div>

      <Separator className="my-6" />

      {/* Awards Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Label>Awards & Recognition</Label>
          <Button size="sm" variant="outline" onClick={() => setIsAwardDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Award
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {awards.length > 0 ? (
            awards.map((award, index) => (
              <Badge key={index} variant="secondary" className="flex items-center gap-1 pl-3 pr-1 py-1.5">
                {award.name} ({award.year})
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="h-5 w-5 p-0 hover:bg-transparent"
                  onClick={() => handleDeleteAward(index)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))
          ) : (
            <div className="w-full py-3 px-4 bg-muted rounded text-sm text-muted-foreground">
              No awards added yet. Add awards to showcase your achievements.
            </div>
          )}
        </div>
      </div>

      <Separator className="my-6" />

      {/* Clients Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Label>Notable Clients</Label>
          <div className="flex gap-2">
            <Input
              value={newClient}
              onChange={(e) => setNewClient(e.target.value)}
              placeholder="Add client name"
              className="w-48"
            />
            <Button size="sm" variant="outline" onClick={handleAddClient}>
              <Plus className="h-4 w-4 mr-2" />
              Add
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {clients.length > 0 ? (
            clients.map((client, index) => (
              <Badge key={index} variant="outline" className="flex items-center gap-1 pl-3 pr-1 py-1.5">
                {client}
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="h-5 w-5 p-0 hover:bg-transparent"
                  onClick={() => handleDeleteClient(index)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))
          ) : (
            <div className="w-full py-3 px-4 bg-muted rounded text-sm text-muted-foreground">
              No clients added yet. Add your notable clients to attract similar projects.
            </div>
          )}
        </div>
      </div>

      <Separator className="my-6" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="experienceLevel">Experience Level</Label>
          <Select 
            value={profile.experienceLevel || ''} 
            onValueChange={(value) => updateProfile({ experienceLevel: value })}
          >
            <SelectTrigger id="experienceLevel">
              <SelectValue placeholder="Select your experience level" />
            </SelectTrigger>
            <SelectContent>
              {experienceLevels.map(level => (
                <SelectItem key={level.value} value={level.value}>
                  {level.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="yearsExperience">Years of Experience</Label>
          <Input
            id="yearsExperience"
            type="number"
            min="0"
            max="50"
            placeholder="e.g. 8"
            value={profile.yearsExperience || ''}
            onChange={(e) => updateProfile({ yearsExperience: Number(e.target.value) })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="travelWillingness">Travel Willingness</Label>
          <Select 
            value={profile.travelWillingness || ''} 
            onValueChange={(value) => updateProfile({ travelWillingness: value })}
          >
            <SelectTrigger id="travelWillingness">
              <SelectValue placeholder="Select your travel preferences" />
            </SelectTrigger>
            <SelectContent>
              {travelOptions.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="contactInfo">Contact Information</Label>
          <Input
            id="contactInfo"
            placeholder="How clients can reach you (email, phone, etc.)"
            value={profile.contactInfo || ''}
            onChange={(e) => updateProfile({ contactInfo: e.target.value })}
          />
        </div>
      </div>

      {/* Add Award Dialog */}
      <Dialog open={isAwardDialogOpen} onOpenChange={setIsAwardDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Award</DialogTitle>
            <DialogDescription>
              Add details about awards, nominations, or recognition you've received
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="awardName">Award Name</Label>
              <Input
                id="awardName"
                value={newAward.name}
                onChange={(e) => setNewAward({ ...newAward, name: e.target.value })}
                placeholder="e.g. Cannes Lion Gold"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="awardYear">Year</Label>
              <Input
                id="awardYear"
                type="number"
                value={newAward.year}
                onChange={(e) => setNewAward({ ...newAward, year: Number(e.target.value) })}
                placeholder="e.g. 2023"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAwardDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddAward}>Add Award</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};