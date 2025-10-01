import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import ClientLayout from "@/components/client/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { API_ROUTES } from "@/lib/constants";
import { useAuth } from "@/lib/auth";
import { User } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { getInitials } from "@/lib/utils";
import { Loader2, Save, Phone } from "lucide-react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { ProfileEditingHelper } from "@/components/help/profile-helpers";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { ChangeEmailForm } from "@/components/auth/change-email-form";

export default function ClientProfile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [bio, setBio] = useState("");
  const [cellPhone, setCellPhone] = useState("");
  const [businessPhone, setBusinessPhone] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  // Fetch client profile data
  const { data: profileData, isLoading: isLoadingProfile } = useQuery<any>({
    queryKey: ["/api/client-profile"],
    enabled: !!user,
  });

  // Set form data when profile data is loaded
  useEffect(() => {
    if (profileData) {
      setName(profileData.name || "");
      setEmail(profileData.email || "");
      setCompanyName(profileData.companyName || "");
      setCompanyWebsite(profileData.companyWebsite || "");
      setBio(profileData.bio || "");
      setCellPhone(profileData.cellPhone || "");
      setBusinessPhone(profileData.businessPhone || "");
    }
  }, [profileData]);

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (profileData: any) => {
      return await apiRequest(
        "PATCH",
        "/api/client-profile",
        profileData
      );
    },
    onSuccess: () => {
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/client-profile"] });
      setIsEditing(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    updateProfileMutation.mutate({
      name,
      companyName,
      website: companyWebsite, // Map to backend field name
      bio,
      cellPhone,
      businessPhone,
    });
  };

  if (!user) {
    return null;
  }

  return (
    <ClientLayout title="Profile">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Client Profile</CardTitle>
                <CardDescription>Manage your personal information and company details</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <ProfileEditingHelper 
                  profileData={{
                    name,
                    bio,
                    companyName,
                    website: companyWebsite,
                    cellPhone,
                    businessPhone
                  }}
                  variant="icon"
                />
                {!isEditing ? (
                  <Button onClick={() => setIsEditing(true)} className="ml-auto">
                    Edit Profile
                  </Button>
                ) : null}
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {isLoadingProfile ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-6">
                {!isEditing ? (
                  <>
                    <div className="flex items-center space-x-4">
                      <Avatar className="h-16 w-16">
                        <AvatarImage src={profileData?.profileImageUrl} alt={profileData?.name} />
                        <AvatarFallback>{getInitials(profileData?.name || "Client User")}</AvatarFallback>
                      </Avatar>
                      <div>
                        <h2 className="text-2xl font-bold">{profileData?.name}</h2>
                        <p className="text-muted-foreground">{profileData?.email}</p>
                      </div>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h3 className="text-lg font-medium mb-2">Company Information</h3>
                        {profileData?.companyName ? (
                          <>
                            <p><span className="font-medium">Company:</span> {profileData.companyName}</p>
                            {profileData.companyWebsite && (
                              <p className="mt-1">
                                <span className="font-medium">Website:</span>{" "}
                                <a 
                                  href={profileData.companyWebsite}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:underline"
                                >
                                  {profileData.companyWebsite}
                                </a>
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="text-muted-foreground">No company information provided</p>
                        )}
                      </div>

                      <div>
                        <h3 className="text-lg font-medium mb-2">Contact Information</h3>
                        {profileData?.cellPhone && (
                          <p className="mt-1">
                            <span className="font-medium">Cell Phone:</span> {profileData.cellPhone}
                          </p>
                        )}
                        {profileData?.businessPhone && (
                          <p className="mt-1">
                            <span className="font-medium">Business Phone:</span> {profileData.businessPhone}
                          </p>
                        )}
                        {!profileData?.cellPhone && !profileData?.businessPhone && (
                          <p className="text-muted-foreground">No phone numbers provided</p>
                        )}
                      </div>
                    </div>

                    <div className="mt-6">
                      <h3 className="text-lg font-medium mb-2">About</h3>
                      {profileData?.bio ? (
                        <p className="whitespace-pre-line">{profileData.bio}</p>
                      ) : (
                        <p className="text-muted-foreground">No bio provided</p>
                      )}
                    </div>
                  </>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="name">Name</Label>
                          <Input
                            id="name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor="email">Email</Label>
                          <Input
                            id="email"
                            type="email"
                            value={email}
                            disabled
                            className="bg-muted"
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Email cannot be changed. Contact support for assistance.
                          </p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="companyName">Company Name</Label>
                          <Input
                            id="companyName"
                            type="text"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor="companyWebsite">Company Website</Label>
                          <Input
                            id="companyWebsite"
                            type="url"
                            value={companyWebsite}
                            onChange={(e) => setCompanyWebsite(e.target.value)}
                            placeholder="https://example.com"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <Label htmlFor="cellPhone">Cell Phone</Label>
                        <div className="mt-1">
                          <PhoneInput
                            international
                            countryCallingCodeEditable={false}
                            defaultCountry="US"
                            value={cellPhone}
                            onChange={(value) => setCellPhone(value || "")}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            placeholder="Enter cell phone number"
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="businessPhone">Business Phone</Label>
                        <div className="mt-1">
                          <PhoneInput
                            international
                            countryCallingCodeEditable={false}
                            defaultCountry="US"
                            value={businessPhone}
                            onChange={(value) => setBusinessPhone(value || "")}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            placeholder="Enter business phone number"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="bio">Bio</Label>
                      <Textarea
                        id="bio"
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        rows={5}
                        placeholder="Tell us a bit about yourself and your company"
                      />
                    </div>

                    <div className="flex justify-end space-x-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsEditing(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={updateProfileMutation.isPending}
                      >
                        {updateProfileMutation.isPending ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="mr-2 h-4 w-4" />
                        )}
                        Save Changes
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Security Settings</CardTitle>
            <CardDescription>Manage your account security, email, and password</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <ChangeEmailForm />
              <ChangePasswordForm />
            </div>
          </CardContent>
        </Card>
      </div>
    </ClientLayout>
  );
}