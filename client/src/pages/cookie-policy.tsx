import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Cookie, Shield, Settings, BarChart3, Megaphone, ExternalLink } from "lucide-react";
import { useState } from "react";
import { CookieConsentBanner, useCookiePreferences } from "@/components/CookieConsent";

export default function CookiePolicy() {
  const [showSettings, setShowSettings] = useState(false);
  const preferences = useCookiePreferences();

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Cookie Policy</h1>
          <p className="text-xl text-gray-600">
            Learn how Distinkt.co uses cookies and similar technologies to enhance your experience.
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Last updated: {new Date().toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>

        {/* Current Preferences */}
        {preferences && (
          <Card className="mb-8 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cookie className="h-5 w-5" />
                Your Current Cookie Preferences
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="text-center">
                  <Badge variant={preferences.essential ? "default" : "secondary"} className="mb-2">
                    Essential
                  </Badge>
                  <p className="text-sm text-gray-600">
                    {preferences.essential ? "Enabled" : "Disabled"}
                  </p>
                </div>
                <div className="text-center">
                  <Badge variant={preferences.functional ? "default" : "secondary"} className="mb-2">
                    Functional
                  </Badge>
                  <p className="text-sm text-gray-600">
                    {preferences.functional ? "Enabled" : "Disabled"}
                  </p>
                </div>
                <div className="text-center">
                  <Badge variant={preferences.analytics ? "default" : "secondary"} className="mb-2">
                    Analytics
                  </Badge>
                  <p className="text-sm text-gray-600">
                    {preferences.analytics ? "Enabled" : "Disabled"}
                  </p>
                </div>
                <div className="text-center">
                  <Badge variant={preferences.marketing ? "default" : "secondary"} className="mb-2">
                    Marketing
                  </Badge>
                  <p className="text-sm text-gray-600">
                    {preferences.marketing ? "Enabled" : "Disabled"}
                  </p>
                </div>
              </div>
              
              <Dialog open={showSettings} onOpenChange={setShowSettings}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <Settings className="h-4 w-4 mr-2" />
                    Update Cookie Preferences
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Update Cookie Preferences</DialogTitle>
                  </DialogHeader>
                  <div className="p-4">
                    <p className="text-sm text-gray-600 mb-4">
                      Changes will take effect immediately and may require a page refresh for some features.
                    </p>
                    <Button 
                      onClick={() => {
                        localStorage.removeItem('distinkt-cookie-consent');
                        localStorage.removeItem('distinkt-cookie-preferences');
                        window.location.reload();
                      }}
                      className="w-full"
                    >
                      Reset and Show Cookie Banner
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        )}

        {/* What Are Cookies */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cookie className="h-5 w-5" />
              What Are Cookies?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-gray-700">
              Cookies are small text files that are placed on your device when you visit our website. 
              They help us provide you with a better experience by remembering your preferences and 
              understanding how you interact with our platform.
            </p>
            <p className="text-gray-700">
              We also use similar technologies like local storage and session storage to enhance 
              functionality and improve your user experience.
            </p>
          </CardContent>
        </Card>

        {/* Cookie Categories */}
        <div className="space-y-6">
          {/* Essential Cookies */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-green-600" />
                Essential Cookies
                <Badge variant="destructive" className="ml-2">Required</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-700">
                These cookies are necessary for the website to function properly. They enable core functionality 
                such as security, network management, and accessibility. You cannot opt-out of these cookies.
              </p>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-3">Essential cookies we use:</h4>
                <div className="space-y-3">
                  <div>
                    <strong className="text-sm">Session Cookies</strong>
                    <p className="text-sm text-gray-600">
                      Keeps you logged in and maintains your session security. Expires when you close your browser.
                    </p>
                  </div>
                  <div>
                    <strong className="text-sm">Authentication Tokens</strong>
                    <p className="text-sm text-gray-600">
                      Secures your account and verifies your identity. Essential for account security.
                    </p>
                  </div>
                  <div>
                    <strong className="text-sm">Security Cookies</strong>
                    <p className="text-sm text-gray-600">
                      Protect against cross-site request forgery and other security threats.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Functional Cookies */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-blue-600" />
                Functional Cookies
                <Badge variant="secondary" className="ml-2">Optional</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-700">
                These cookies enable the website to provide enhanced functionality and personalization. 
                They may be set by us or by third party providers.
              </p>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-3">Functional cookies we use:</h4>
                <div className="space-y-3">
                  <div>
                    <strong className="text-sm">User Preferences</strong>
                    <p className="text-sm text-gray-600">
                      Remember your settings like language, timezone, and display preferences.
                    </p>
                  </div>
                  <div>
                    <strong className="text-sm">Email Subscription Preferences</strong>
                    <p className="text-sm text-gray-600">
                      Remember which email notifications you've subscribed to or unsubscribed from.
                    </p>
                  </div>
                  <div>
                    <strong className="text-sm">Form Data</strong>
                    <p className="text-sm text-gray-600">
                      Temporarily store form data to prevent loss during navigation.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Analytics Cookies */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-purple-600" />
                Analytics Cookies
                <Badge variant="secondary" className="ml-2">Optional</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-700">
                These cookies help us understand how visitors interact with our website by collecting 
                and reporting information anonymously. This helps us improve our services.
              </p>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-3">Analytics services we use:</h4>
                <div className="space-y-3">
                  <div>
                    <strong className="text-sm">Google Analytics</strong>
                    <p className="text-sm text-gray-600">
                      Tracks website usage, page views, and user behavior patterns (anonymized).
                    </p>
                  </div>
                  <div>
                    <strong className="text-sm">OneSignal Analytics</strong>
                    <p className="text-sm text-gray-600">
                      Measures notification engagement and delivery success rates.
                    </p>
                  </div>
                  <div>
                    <strong className="text-sm">Performance Monitoring</strong>
                    <p className="text-sm text-gray-600">
                      Monitors page load times and technical performance metrics.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Marketing Cookies */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-orange-600" />
                Marketing Cookies
                <Badge variant="secondary" className="ml-2">Optional</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-700">
                These cookies are used to deliver advertisements that are relevant to you and your interests. 
                They also help measure the effectiveness of advertising campaigns.
              </p>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-3">Marketing services we use:</h4>
                <div className="space-y-3">
                  <div>
                    <strong className="text-sm">OneSignal Push Notifications</strong>
                    <p className="text-sm text-gray-600">
                      Enables targeted notifications about projects and platform updates.
                    </p>
                  </div>
                  <div>
                    <strong className="text-sm">Retargeting Pixels</strong>
                    <p className="text-sm text-gray-600">
                      Show relevant ads on other websites based on your interests.
                    </p>
                  </div>
                  <div>
                    <strong className="text-sm">Social Media Integration</strong>
                    <p className="text-sm text-gray-600">
                      Enable sharing and integration with social media platforms.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Cookie Management */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Managing Your Cookie Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-gray-700">
              You can change your cookie preferences at any time. Here's how:
            </p>
            
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="bg-primary/10 rounded-full p-2 mt-1">
                  <Cookie className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">Using our Cookie Banner</h4>
                  <p className="text-sm text-gray-600">
                    Click "Customize" on our cookie banner to select which types of cookies you want to accept.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="bg-primary/10 rounded-full p-2 mt-1">
                  <Settings className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">Browser Settings</h4>
                  <p className="text-sm text-gray-600">
                    You can control cookies through your browser settings. Note that disabling essential 
                    cookies may affect website functionality.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="bg-primary/10 rounded-full p-2 mt-1">
                  <ExternalLink className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">Third-Party Opt-Outs</h4>
                  <p className="text-sm text-gray-600">
                    You can opt out of some third-party cookies through industry initiatives like the 
                    Digital Advertising Alliance's opt-out tools.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Data Retention */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Data Retention</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-gray-700">
                Different types of cookies are stored for different periods:
              </p>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">Session Cookies</h4>
                  <p className="text-sm text-gray-600">
                    Deleted when you close your browser
                  </p>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">Persistent Cookies</h4>
                  <p className="text-sm text-gray-600">
                    Stored for up to 2 years, depending on the specific cookie
                  </p>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">Analytics Data</h4>
                  <p className="text-sm text-gray-600">
                    Anonymized and aggregated, retained for up to 26 months
                  </p>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">Local Storage</h4>
                  <p className="text-sm text-gray-600">
                    Stored until manually cleared or you delete browser data
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Questions About Cookies?</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 mb-4">
              If you have any questions about our use of cookies or other tracking technologies, 
              please contact us:
            </p>
            
            <div className="space-y-2">
              <p className="text-sm">
                <strong>Email:</strong> privacy@distinkt.co
              </p>
              <p className="text-sm">
                <strong>Address:</strong> Distinkt.co Privacy Team<br />
                [Your Business Address]
              </p>
            </div>
            
            <p className="text-sm text-gray-600 mt-4">
              This cookie policy is part of our <a href="/privacy-policy" className="text-primary hover:underline">Privacy Policy</a> and 
              <a href="/terms" className="text-primary hover:underline ml-1">Terms of Service</a>.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}