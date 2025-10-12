import { CheckCircle, Shield, FileText, AlertTriangle, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";

interface CompactStatusBarProps {
  agreementStatus?: {
    hasAcceptedAgreement: boolean;
    hasCurrentVersion: boolean;
    currentVersion: string | null;
    needsToAcceptNewVersion: boolean;
  };
  personaStatus?: string | null;
  questionnaireCompleted: boolean;
  onSignAgreement?: () => void;
  isLoadingAgreement?: boolean;
}

export default function CompactStatusBar({
  agreementStatus,
  personaStatus,
  questionnaireCompleted,
  onSignAgreement,
  isLoadingAgreement = false
}: CompactStatusBarProps) {
  const [_, setLocation] = useLocation();

  const agreementComplete = agreementStatus?.hasAcceptedAgreement && agreementStatus?.hasCurrentVersion;
  const agreementNeedsUpdate = agreementStatus?.hasAcceptedAgreement && agreementStatus?.needsToAcceptNewVersion;
  const identityVerified = personaStatus === 'approved';

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Agreement Status */}
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-full ${agreementComplete ? 'bg-green-100' : agreementNeedsUpdate ? 'bg-amber-100' : 'bg-muted'}`}>
            {agreementComplete ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : agreementNeedsUpdate ? (
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            ) : (
              <FileText className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium truncate">Agreement</p>
              {agreementComplete && (
                <Badge variant="secondary" className="text-xs bg-green-100 text-green-700 border-green-200">
                  v{agreementStatus.currentVersion}
                </Badge>
              )}
            </div>
            {!agreementComplete && (
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs text-primary"
                onClick={onSignAgreement}
                disabled={isLoadingAgreement}
              >
                {agreementNeedsUpdate ? 'Sign New Version' : 'Sign Agreement'}
              </Button>
            )}
          </div>
        </div>

        {/* Identity Verification Status */}
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-full ${identityVerified ? 'bg-green-100' : 'bg-muted'}`}>
            <Shield className={`h-4 w-4 ${identityVerified ? 'text-green-600' : 'text-muted-foreground'}`} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">Identity</p>
            {identityVerified ? (
              <Badge variant="secondary" className="text-xs bg-green-100 text-green-700 border-green-200">
                Verified
              </Badge>
            ) : (
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs text-primary"
                onClick={() => setLocation("/verify-identity")}
              >
                Verify Now
              </Button>
            )}
          </div>
        </div>

        {/* Questionnaire Status */}
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-full ${questionnaireCompleted ? 'bg-green-100' : 'bg-muted'}`}>
            {questionnaireCompleted ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : (
              <FileText className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">AI Questionnaire</p>
            {questionnaireCompleted ? (
              <div className="flex gap-1">
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs text-muted-foreground hover:text-primary"
                  onClick={() => setLocation("/director-profile-edit")}
                >
                  <Edit className="h-3 w-3 mr-1" />
                  Profile
                </Button>
                <span className="text-xs text-muted-foreground">|</span>
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs text-muted-foreground hover:text-primary"
                  onClick={() => setLocation("/director-questionnaire")}
                >
                  <Edit className="h-3 w-3 mr-1" />
                  Questionnaire
                </Button>
              </div>
            ) : (
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs text-primary"
                onClick={() => setLocation("/director-questionnaire")}
              >
                Complete Now
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
