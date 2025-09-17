import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Cookie, Settings, Shield, BarChart3, Megaphone } from "lucide-react";

interface CookiePreferences {
  essential: boolean;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
}

const defaultPreferences: CookiePreferences = {
  essential: true, // Always required
  functional: false,
  analytics: false,
  marketing: false,
};

const COOKIE_CONSENT_KEY = 'distinkt-cookie-consent';
const COOKIE_PREFERENCES_KEY = 'distinkt-cookie-preferences';

export function CookieConsentBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>(defaultPreferences);

  useEffect(() => {
    const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!consent) {
      setShowBanner(true);
    } else {
      // Load saved preferences
      const savedPrefs = localStorage.getItem(COOKIE_PREFERENCES_KEY);
      if (savedPrefs) {
        try {
          setPreferences(JSON.parse(savedPrefs));
        } catch (e) {
          console.warn('Failed to parse cookie preferences');
        }
      }
    }
  }, []);

  const savePreferences = (prefs: CookiePreferences) => {
    localStorage.setItem(COOKIE_CONSENT_KEY, 'true');
    localStorage.setItem(COOKIE_PREFERENCES_KEY, JSON.stringify(prefs));
    setPreferences(prefs);
    
    // Apply preferences to existing cookies/storage
    applyPreferences(prefs);
    
    setShowBanner(false);
    setShowSettings(false);
  };

  const applyPreferences = (prefs: CookiePreferences) => {
    // Clean up cookies/storage based on preferences
    if (!prefs.analytics) {
      // Remove OneSignal analytics if declined
      sessionStorage.removeItem('onesignal_session_id');
    }
    
    if (!prefs.functional) {
      // Keep essential functional cookies but remove optional ones
      // Note: Email preferences might be considered essential for UX
    }
    
    if (!prefs.marketing) {
      // Remove marketing-related storage
      // Add any marketing cookie cleanup here
    }
    
    // Dispatch event for other components to react to preference changes
    window.dispatchEvent(new CustomEvent('cookiePreferencesChanged', { 
      detail: prefs 
    }));
  };

  const acceptAll = () => {
    const allAccepted: CookiePreferences = {
      essential: true,
      functional: true,
      analytics: true,
      marketing: true,
    };
    savePreferences(allAccepted);
  };

  const rejectAll = () => {
    savePreferences(defaultPreferences);
  };

  const updatePreference = (key: keyof CookiePreferences, value: boolean) => {
    setPreferences(prev => ({
      ...prev,
      [key]: key === 'essential' ? true : value // Essential always stays true
    }));
  };

  if (!showBanner) return null;

  return (
    <>
      {/* Cookie Consent Banner */}
      <div 
        className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-white border-t shadow-lg"
        data-testid="cookie-consent-banner"
      >
        <Card className="max-w-4xl mx-auto">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
              <div className="flex items-start gap-3 flex-1">
                <Cookie className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-lg mb-2">We use cookies</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    We use cookies and similar technologies to enhance your experience, 
                    analyze site usage, and provide personalized content. Some cookies are 
                    essential for the site to function properly.
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowSettings(true)}
                  className="gap-2"
                  data-testid="cookie-settings-button"
                >
                  <Settings className="h-4 w-4" />
                  Customize
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={rejectAll}
                  data-testid="cookie-reject-button"
                >
                  Reject All
                </Button>
                <Button 
                  size="sm"
                  onClick={acceptAll}
                  data-testid="cookie-accept-button"
                >
                  Accept All
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cookie Settings Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="cookie-settings-dialog">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Cookie className="h-5 w-5" />
              Cookie Preferences
            </DialogTitle>
            <DialogDescription>
              Choose which cookies you'd like to accept. Essential cookies are required for the site to function properly.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Essential Cookies */}
            <div className="flex items-start justify-between space-x-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="h-4 w-4 text-green-600" />
                  <Label className="text-base font-medium">Essential Cookies</Label>
                  <Badge variant="secondary" className="text-xs">Required</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  These cookies are necessary for the website to function properly. They enable basic 
                  features like user authentication, security, and session management.
                </p>
                <div className="text-xs text-muted-foreground space-y-1">
                  <div>• User authentication and session management</div>
                  <div>• Security and fraud prevention</div>
                  <div>• Basic site functionality</div>
                </div>
              </div>
              <Switch 
                checked={preferences.essential} 
                disabled={true}
                data-testid="toggle-essential-cookies"
              />
            </div>

            {/* Functional Cookies */}
            <div className="flex items-start justify-between space-x-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Settings className="h-4 w-4 text-blue-600" />
                  <Label className="text-base font-medium">Functional Cookies</Label>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  These cookies enable enhanced functionality and personalization, such as 
                  remembering your preferences and providing personalized content.
                </p>
                <div className="text-xs text-muted-foreground space-y-1">
                  <div>• User preferences and settings</div>
                  <div>• Personalized content and recommendations</div>
                  <div>• Enhanced user experience features</div>
                </div>
              </div>
              <Switch 
                checked={preferences.functional}
                onCheckedChange={(checked) => updatePreference('functional', checked)}
                data-testid="toggle-functional-cookies"
              />
            </div>

            {/* Analytics Cookies */}
            <div className="flex items-start justify-between space-x-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 className="h-4 w-4 text-purple-600" />
                  <Label className="text-base font-medium">Analytics Cookies</Label>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  These cookies help us understand how visitors interact with our website 
                  by collecting and reporting information anonymously.
                </p>
                <div className="text-xs text-muted-foreground space-y-1">
                  <div>• Website usage analytics</div>
                  <div>• Performance monitoring</div>
                  <div>• User behavior insights (anonymized)</div>
                </div>
              </div>
              <Switch 
                checked={preferences.analytics}
                onCheckedChange={(checked) => updatePreference('analytics', checked)}
                data-testid="toggle-analytics-cookies"
              />
            </div>

            {/* Marketing Cookies */}
            <div className="flex items-start justify-between space-x-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Megaphone className="h-4 w-4 text-orange-600" />
                  <Label className="text-base font-medium">Marketing Cookies</Label>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  These cookies are used to deliver advertisements that are relevant to you 
                  and your interests, and to measure the effectiveness of advertising campaigns.
                </p>
                <div className="text-xs text-muted-foreground space-y-1">
                  <div>• Targeted advertising</div>
                  <div>• Social media integration</div>
                  <div>• Campaign effectiveness measurement</div>
                </div>
              </div>
              <Switch 
                checked={preferences.marketing}
                onCheckedChange={(checked) => updatePreference('marketing', checked)}
                data-testid="toggle-marketing-cookies"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={rejectAll}
              data-testid="cookie-reject-all-settings"
            >
              Reject All
            </Button>
            <Button 
              onClick={() => savePreferences(preferences)}
              data-testid="cookie-save-preferences"
            >
              Save Preferences
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Hook to check cookie preferences
export function useCookiePreferences() {
  const [preferences, setPreferences] = useState<CookiePreferences | null>(null);

  useEffect(() => {
    const loadPreferences = () => {
      const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (consent) {
        const savedPrefs = localStorage.getItem(COOKIE_PREFERENCES_KEY);
        if (savedPrefs) {
          try {
            setPreferences(JSON.parse(savedPrefs));
          } catch (e) {
            setPreferences(defaultPreferences);
          }
        } else {
          setPreferences(defaultPreferences);
        }
      }
    };

    loadPreferences();

    // Listen for preference changes
    const handlePreferenceChange = (event: CustomEvent<CookiePreferences>) => {
      setPreferences(event.detail);
    };

    window.addEventListener('cookiePreferencesChanged', handlePreferenceChange as EventListener);
    
    return () => {
      window.removeEventListener('cookiePreferencesChanged', handlePreferenceChange as EventListener);
    };
  }, []);

  return preferences;
}

// Utility to check if a specific cookie category is allowed
export function isCookieAllowed(category: keyof CookiePreferences): boolean {
  const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
  if (!consent) return false;

  const savedPrefs = localStorage.getItem(COOKIE_PREFERENCES_KEY);
  if (savedPrefs) {
    try {
      const preferences: CookiePreferences = JSON.parse(savedPrefs);
      return preferences[category];
    } catch (e) {
      return category === 'essential';
    }
  }
  
  return category === 'essential';
}